// 分类决策树：overrides -> path segment map -> 中英关键词命中>=2 -> other(needsReview)
import fs from "node:fs";
import path from "node:path";

// 键允许 "/"：pathmaps 的键是路径段（如 categories/01-core-development）；同时允许键中的空格。
// 旧版 KEY_RE 不含 "/" ⇒ test 失败 → continue ⇒ awesome 的 pathmap 键全部被静默丢弃（实测键数 0）。
// 其余非法字符（: { } # , [ ] | * & % @ 以及非 ASCII）仍然被拒绝。
const KEY_RE = /^[A-Za-z0-9_.\-/ ]+$/;

// 极简 YAML 解析（受限子集：嵌套 map、- list、[a, b] inline list）
export function parseYaml(text) {
  const lines = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim() || line.trim().startsWith("#")) continue;
    lines.push({ indent: line.match(/^ */)[0].length, text: line.trim() });
  }
  let i = 0;
  function parseBlock(indent) {
    if (i >= lines.length || lines[i].indent < indent) return null;
    if (lines[i].text.startsWith("- ")) return parseList(indent);
    const map = {};
    while (i < lines.length && lines[i].indent === indent && !lines[i].text.startsWith("- ")) {
      const { text } = lines[i++];
      const ci = text.indexOf(":");
      if (ci < 0) continue;
      const key = text.slice(0, ci).trim();
      if (!KEY_RE.test(key)) continue;
      const rest = text.slice(ci + 1).trim();
      map[key] = rest ? parseValue(rest) : parseBlock(innerIndent(indent));
      if (map[key] === null || map[key] === undefined) map[key] = rest ? map[key] : {};
    }
    return map;
  }
  function innerIndent(parent) {
    return i < lines.length && lines[i].indent > parent ? lines[i].indent : parent + 2;
  }
  function parseList(indent) {
    const out = [];
    while (i < lines.length && lines[i].indent === indent && lines[i].text.startsWith("- ")) {
      const first = { indent: indent + 2, text: lines[i].text.slice(2).trim() };
      lines[i] = first;
      out.push(first.text.includes(":") ? parseBlock(indent + 2) : parseValue(first.text));
    }
    return out;
  }
  function parseValue(v) {
    // YAML flow-empty：`{}` → 空对象。旧版落到下面的兜底，返回字符串 "{}"，
    // 于是 loadTaxonomy 里 Object.keys("{}") 读出下标 "0","1"（bundled-core / wshobson-agents 即此情形）。
    if (v === "{}") return {};
    // inline list：`[]` → 空数组；`[a, b]` → ["a","b"]（引号被剥掉）
    if (v.startsWith("[")) {
      const body = v.replace(/^\[/, "").replace(/\]$/, "").trim();
      return body ? body.split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")) : [];
    }
    return v.replace(/^["']|["']$/g, "");
  }
  return parseBlock(lines[0] ? lines[0].indent : 0) ?? {};
}

export function loadTaxonomy(root) {
  const txt = fs.readFileSync(path.join(root, "config/taxonomy.yml"), "utf8");
  const t = parseYaml(txt);
  const occs = Array.isArray(t.occupations) ? t.occupations : [];
  for (const o of occs) if (!Array.isArray(o.roles)) o.roles = [];
  return {
    version: Number(t.version) || 1,
    occupations: occs,
    byKey: new Map(occs.map((o) => [o.key, o])),
    pathmaps: t.pathmaps && typeof t.pathmaps === "object" ? t.pathmaps : {},
  };
}

export function loadOverrides(root) {
  const p = path.join(root, "library-data/curated/overrides.json");
  if (!fs.existsSync(p)) return { byId: new Map(), byFile: new Map() };
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(p, "utf8"));
  } catch (e) {
    console.error(`overrides.json 解析失败：${e.message}`);
    return { byId: new Map(), byFile: new Map() };
  }
  const items = Array.isArray(raw) ? raw : Array.isArray(raw.overrides) ? raw.overrides : [];
  const byId = new Map(), byFile = new Map();
  for (const it of items) {
    if (!it || typeof it !== "object") continue;
    if (it.id) byId.set(String(it.id), it);
    if (it.file) byFile.set(String(it.file), it);
  }
  return { byId, byFile };
}

function norm(s) {
  return String(s ?? "").toLowerCase().replace(/[_/]+/g, " ").replace(/-+/g, " ");
}

function hits(kws, hay) {
  if (!Array.isArray(kws)) return 0;
  let n = 0;
  for (const k of new Set(kws.map(norm).filter(Boolean))) {
    if (/[一-鿿]/.test(k)) {
      if (hay.includes(k)) n++;
    } else if (hay.includes(k)) n++;
  }
  return n;
}

// corpus: {name,title,file,desc}
export function classify(tax, ov, entry, corpus) {
  const text = norm([corpus.name, corpus.title, corpus.file.replace(/\.md$/, "").replace(/[^\w\u4e00-\u9fff]+/g, " "), corpus.desc].join(" "));
  // 1. overrides
  const o = ov.byId.get(entry.id) || ov.byFile.get(entry.file);
  if (o && tax.byKey.has(o.occupation)) {
    const occ = tax.byKey.get(o.occupation);
    const role = o.role && occ.roles.some((r) => r.key === o.role) ? o.role : pickRole(occ, text);
    return { occupation: occ.key, role, needsReview: false, via: "override", score: 99 };
  }
  // 2. source path segment
  const pm = tax.pathmaps[entry.source_ns] || tax.pathmaps[entry.source] || {};
  const segs = entry.file.split("/");
  for (let d = segs.length - 2; d >= 0; d--) {
    const seg = segs.slice(0, d + 1).join("/");
    const key = pm[seg] || pm[segs[d]];
    if (key && tax.byKey.has(key)) {
      const occ = tax.byKey.get(key);
      return { occupation: occ.key, role: pickRole(occ, text), needsReview: false, via: "path", score: 3 };
    }
  }
  // 3. keyword >=2
  let best = null;
  for (const occ of tax.occupations) {
    if (occ.key === "other") continue;
    const s = hits(occ.keywords, text);
    if (s >= 2 && (!best || s > best.score)) best = { occupation: occ.key, role: pickRole(occ, text), needsReview: false, via: "keyword", score: s };
  }
  if (best) return best;
  // 4. fallback
  const other = tax.byKey.get("other") || { key: "other", roles: [] };
  return { occupation: "other", role: pickRole(other, text), needsReview: true, via: "fallback", score: hits(other.keywords, text) };
}

function pickRole(occ, text) {
  let best = null;
  for (const r of occ.roles) {
    const s = hits([r.key, r.zh, ...(r.aliases || [])], text);
    if (s > 0 && (!best || s > best.s)) best = { key: r.key, s };
  }
  return best ? best.key : null;
}

export function slugify(s) {
  const s2 = String(s ?? "").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  return s2 || "unnamed";
}
