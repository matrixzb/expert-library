#!/usr/bin/env node
// T2 采集与模板化引擎：roster.json -> library-data/{curated/enriched,roster.json,views,report}
import fs from "node:fs";
import path from "node:path";
import { loadTaxonomy, loadOverrides, classify, slugify } from "./lib/taxonomy.mjs";
import { loadI18n, applyI18n } from "./lib/i18n.mjs";

const ROOT = path.resolve(process.cwd());
const UPSTREAM = "/Users/wingzb/.dsh/.agent-presets/expert-orchestrator/expert-sources";
const ROSTER = path.join(UPSTREAM, "merged/roster.json");
const OUT = path.join(ROOT, "library-data");
const NS = {
  "bundled-core": "core",
  "awesome-claude-code-subagents": "awesome",
  "wshobson-agents": "wshobson",
  "agency-agents": "agency",
  "agency-agents-zh": "agency-zh",
};

const argv = process.argv.slice(2);
const DRY = argv.includes("--dry-run");
const VERBOSE = argv.includes("--verbose");

const CJK = /[\u4e00-\u9fff]/;
const isCJK = (s) => CJK.test(String(s || ""));

// T33: 中文包条目没有英文显示名（上游 front-matter 只有中文 name），title_en 回退到 file 的 slug：
//      `<dir>/<leaf>` 剥掉与目录同名的首词后逐词 Title Case，缩写词按表还原大小写。不新增字段、不碰 summary_en。
const EN_ABBREV = {
  ai: "AI", api: "API", ui: "UI", ux: "UX", qa: "QA", qc: "QC", ml: "ML", llm: "LLM", nlp: "NLP",
  iot: "IoT", fpga: "FPGA", asic: "ASIC", gis: "GIS", bim: "BIM", seo: "SEO", geo: "GEO", aeo: "AEO",
  sem: "SEM", ppc: "PPC", pr: "PR", hr: "HR", esg: "ESG", sre: "SRE", kpi: "KPI", roi: "ROI",
  ceo: "CEO", cto: "CTO", cfo: "CFO", coo: "COO", devops: "DevOps", mlops: "MLOps", saas: "SaaS",
  sql: "SQL", ci: "CI", cd: "CD", tdd: "TDD", ddd: "DDD", soc: "SOC", appsec: "AppSec", secops: "SecOps",
  aws: "AWS", gcp: "GCP", azure: "Azure", k8s: "K8s", b2b: "B2B", b2c: "B2C", ugc: "UGC",
  xr: "XR", ar: "AR", vr: "VR", mr: "MR", "3d": "3D", tiktok: "TikTok", wechat: "WeChat", oem: "OEM",
};
const EN_LOWER = new Set(["of", "for", "and", "the", "to", "in", "on", "a", "an", "with", "at", "by", "or", "as"]);
function deriveTitleEn(file) {
  const parts = String(file || "").replace(/\.md$/, "").split("/").filter(Boolean);
  const leaf = parts.pop() || "";
  const dir = parts.pop() || "";
  let toks = leaf.split(/[-_]+/).filter(Boolean);
  // marketing/marketing-xhs-operator 这类目录名重复的剥掉首词，否则显示名会重复一层。
  if (dir && toks.length > 2 && toks[0].toLowerCase() === dir.toLowerCase()) toks = toks.slice(1);
  const s = toks
    .map((w, i) => {
      const k = w.toLowerCase();
      if (EN_ABBREV[k]) return EN_ABBREV[k];
      if (i > 0 && EN_LOWER.has(k)) return k;
      return k.replace(/^./, (c) => c.toUpperCase());
    })
    .join(" ")
    .trim();
  return s.length >= 3 && !isCJK(s) && /[a-z]/i.test(s) ? s : "";
}

function readFrontmatter(txt) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(txt);
  const fm = {};
  if (!m) return { fm, body: txt };
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || /^\s/.test(line) || line.trim().startsWith("#")) continue;
    const ci = line.indexOf(":");
    if (ci < 0) continue;
    const key = line.slice(0, ci).trim();
    let rest = line.slice(ci + 1).trim();
    if (rest === "" || /^[|>][-+]?$/.test(rest)) {
      const buf = [];
      while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || !lines[i + 1].trim())) { buf.push(lines[++i].trim()); }
      rest = buf.join(" ").replace(/\s+/g, " ");
    } else if (rest.startsWith("[")) {
      rest = rest.replace(/^\[/, "").replace(/\]$/, "");
      fm[key] = rest ? rest.split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean) : [];
      continue;
    } else rest = rest.replace(/^["']|["']$/g, "");
    if (rest) fm[key] = rest;
  }
  return { fm, body: txt.slice(m[0].length) };
}

function upstreamFile(sourceId, file) {
  const cands = [
    path.join(UPSTREAM, sourceId, file),
    path.join(UPSTREAM, "merged", sourceId, file),
    path.join(UPSTREAM, "merged", file),
    path.join(UPSTREAM, file),
  ];
  for (const c of cands) if (fs.existsSync(c)) return c;
  return null;
}

function yamlStr(v) {
  const s = String(v ?? "");
  if (s === "") return '""';
  if (/^[A-Za-z0-9_\-. /\u4e00-\u9fff]+$/.test(s) && !/^(true|false|null|~)$/i.test(s)) return s;
  return JSON.stringify(s);
}
const yamlList = (a) => `[${(a || []).map((x) => String(x).replace(/[[\]]/g, "")).join(", ")}]`;

function enrichedDoc(e) {
  const L = [];
  L.push("---");
  L.push("schema: expert/v1");
  L.push("generated_by: tooling/collect.mjs");
  L.push(`id: ${e.id}`);
  L.push(`title_zh: ${yamlStr(e.title_zh)}`);
  L.push(`title_en: ${yamlStr(e.title_en)}`);
  L.push(`occupation: ${e.occupation}`);
  L.push(`role: ${e.role || "unclassified"}`);
  L.push(`tags: ${yamlList(e.tags)}`);
  L.push(`summary_zh: ${yamlStr(e.summary_zh)}`);
  L.push(`summary_en: ${yamlStr(e.summary_en)}`);
  L.push(`description_zh: ${yamlStr(e.description_zh)}`);
  L.push(`description_en: ${yamlStr(e.description_en)}`);
  if (e.summary_source) L.push(`summary_source: ${e.summary_source}`);
  if (e.summary_zh_source) L.push(`summary_zh_source: ${e.summary_zh_source}`);
  if (e.summary_en_source) L.push(`summary_en_source: ${e.summary_en_source}`);
  L.push(`persona_source: ${e.persona_source}`);
  L.push(`triggers: ${yamlList(e.triggers)}`);
  L.push(`tools: ${yamlList(e.tools)}`);
  L.push(`model: ${yamlStr(e.model)}`);
  L.push(`method: ${yamlStr(e.method)}`);
  L.push("enabled: true");
  L.push("origin:");
  L.push(`  source: ${e.source}`);
  L.push(`  file: ${e.file}`);
  L.push(`  sha256: ${e.sha256 || ""}`);
  L.push(`  imported_from_ref: ""`);
  L.push(`  collected_at: ${e.collected_at}`);
  L.push(`  upstream_changed_at: ${e.collected_at}`);
  if (e.needsReview) L.push("needs_review: true");
  L.push("---");
  L.push("");
  L.push(e.title_en || e.title_zh || e.id);
  L.push("");
  L.push(e.persona);
  L.push("");
  return L.join("\n");
}

function ensureDir(d) {
  if (!DRY) fs.mkdirSync(d, { recursive: true });
}

export function main() {
  const stat = fs.statSync(ROSTER);
  const raw = JSON.parse(fs.readFileSync(ROSTER, "utf8"));
  const tax = loadTaxonomy(ROOT);
  const ov = loadOverrides(ROOT);
  const i18n = loadI18n(ROOT);
  const i18nApplied = { matched: 0, zh: 0, en: 0 };
  const collectedAt = raw.generatedAt || "unknown";

  // 1) flatten
  const all = [];
  for (const it of raw.core || []) all.push({ ...it, source: "bundled-core" });
  for (const s of raw.sources || []) for (const it of s.files || []) all.push({ ...it, source: s.id });

  // 2) dirty filter -> skipLog
  const skipLog = [];
  const items = [];
  for (const it of all) {
    const base = String(it.file || "").split("/").pop() || "";
    if (!it.name || !String(it.name).trim()) {
      skipLog.push({ reason: "null-name", source: it.source, file: it.file });
      continue;
    }
    if (/^readme\.md$/i.test(base) && /^(readme|README)$/.test(String(it.name).trim())) {
      skipLog.push({ reason: "readme-pseudo", source: it.source, file: it.file });
      continue;
    }
    if (!/\.md$/i.test(String(it.file || ""))) {
      skipLog.push({ reason: "not-markdown", source: it.source, file: it.file });
      continue;
    }
    items.push(it);
  }

  // 3) ids (deterministic, collision-safe)
  const used = new Set();
  for (const it of items) {
    const ns = NS[it.source] || "custom";
    let id = `${ns}__${slugify(it.name)}`;
    if (used.has(id)) {
      const base = `${ns}__${slugify(path.basename(it.file, ".md"))}`;
      id = base === id ? `${id}-${slugify(it.source)}` : base;
      let n = 2;
      while (used.has(id)) id = `${id}-${n++}`;
    }
    used.add(id);
    it.id = id;
    it.ns = ns;
  }

  // 4) upstream body (only non-shadowed) + frontmatter
  let bodyMissing = 0;
  for (const it of items) {
    it.shadowed = it.shadowed === true;
    it.fm = {};
    it.bodyText = "";
    it.upstreamPath = null;
    if (it.shadowed) continue;
    const p = upstreamFile(it.source, it.file);
    if (!p) { bodyMissing++; continue; }
    it.upstreamPath = p;
    const parsed = readFrontmatter(fs.readFileSync(p, "utf8"));
    it.fm = parsed.fm;
    it.bodyText = parsed.body;
  }

  // 5) bilingual + classify
  const occCount = new Map(), viaCount = new Map();
  for (const it of items) {
    const fmDesc = it.fm.description || it.fm.summary || "";
    const upTitle = it.fm.title || it.fm.name || "";
    const name = String(it.name || "").trim();
    const zh = isCJK(name) || isCJK(upTitle) || isCJK(fmDesc);
    const text = [fmDesc, it.bodyText].join(" ").trim();
    it.title_zh = (isCJK(name) ? name : upTitle && isCJK(upTitle) ? upTitle : "") || name;
    it.title_en = (!isCJK(name) ? name : upTitle && !isCJK(upTitle) ? upTitle : "") || (!isCJK(name) ? name : "");
    if (zh) {
      it.description_zh = fmDesc || (isCJK(text) ? text.slice(0, 400) : "");
      it.description_en = !isCJK(fmDesc) ? fmDesc : (!isCJK(text) ? text.slice(0, 400) : "");
    } else {
      it.description_en = fmDesc || (!isCJK(text) ? text.slice(0, 400) : "");
      it.description_zh = isCJK(fmDesc) ? fmDesc : (isCJK(text) ? text.slice(0, 400) : "");
    }
    it.summary_zh = it.description_zh;
    it.summary_en = it.description_en;
    applyI18n(it, i18n.byId, i18nApplied); // 双语补全：只填空字段，已有文本不覆盖
    const c = classify(tax, ov, it, { name, title: upTitle, file: it.file, desc: fmDesc });
    it.occupation = c.occupation;
    it.role = c.role;
    it.via = c.via;
    it.needsReview = c.needsReview;
    it.occupation_zh = tax.byKey.get(c.occupation)?.zh || c.occupation;
    it.occupation_en = tax.byKey.get(c.occupation)?.en || c.occupation;
    // T15: 两处回退——(1) 未分类行 c.role 为空，出口处才写成 "unclassified"，查表时必须用同一个生效值；
    //       (2) role 键是全局的（unclassified 定义在 other 职业下），按全局表回退，role_zh 不再落空。
    // T21: 兜底口径修正——c.role 缺失、或只命中 unclassified 兜底键时，标签改从 occupation 桶派生（中英双语），
    //      展示层不再出现「未分类 / Uncategorized」；role 机器键仍写 unclassified，便于后续补真实岗位。
    const effRole = c.role || "unclassified";
    const roleDef =
      tax.byKey.get(c.occupation)?.roles.find((r) => r.key === effRole) ||
      tax.occupations.flatMap((o) => o.roles || []).find((r) => r.key === effRole) ||
      null;
    const roleDerived = !roleDef || roleDef.key === "unclassified";
    it.role_zh = roleDerived ? it.occupation_zh : roleDef.zh || roleDef.key;
    it.role_en = roleDerived ? it.occupation_en : (roleDef.en || "");
    it.tags = [c.occupation, c.role || "unclassified", it.ns];
    it.triggers = [name, upTitle].filter(Boolean);
    it.tools = Array.isArray(it.fm.tools) ? it.fm.tools : it.fm.tools ? [it.fm.tools] : [];
    it.model = it.fm.model || "";
    it.method = it.fm.method || "";
    // 修复截断缺陷：不再 slice(0,1200)，也不再用 replace(/^#+ .*$/gm,"") 删除小节标题。
    // 上游人设正文是完整的（可达数千字符），保留全量内容与标题结构。仅做首尾空白规整。
    const body = (it.bodyText || "").trim();
    it.persona = body ? body : `你是「${it.title_zh || it.title_en || it.name}」，一名${it.occupation_zh}领域的${it.role_zh || "专业"}执行者。你基于已登记的上下文与记忆工作，不臆造事实；输出前自检边界条件与失败路径；产出以可复核的证据与明确结论为准。`;
    it.persona_source = it.shadowed ? "none" : body ? "source" : "generated";
    it.collected_at = collectedAt;
    occCount.set(it.occupation, (occCount.get(it.occupation) || 0) + 1);
    viaCount.set(it.via, (viaCount.get(it.via) || 0) + 1);
  }
  // T33: 补齐 title_en 缺口（中文包 262 条只有中文名）——只填空值，已有英文标题一律不动。
  let titleEnFilled = 0;
  for (const it of items) {
    if (it.shadowed || it.title_en) continue;
    const t = deriveTitleEn(it.file);
    if (!t) continue;
    it.title_en = t;
    titleEnFilled++;
  }
  items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  // 6) enriched files (never overwrite manual/newer)
  const enrDir = path.join(OUT, "curated/enriched");
  ensureDir(enrDir);
  let written = 0, unchanged = 0, keptManual = 0, keptNewer = 0, shadowedNoFile = 0;
  for (const it of items) {
    if (it.shadowed) { shadowedNoFile++; continue; }
    const p = path.join(enrDir, `${it.id}.md`);
    const doc = enrichedDoc(it);
    if (fs.existsSync(p)) {
      const st = fs.statSync(p);
      const cur = fs.readFileSync(p, "utf8");
      const head = cur.slice(0, 2000);
      if (/^manual:\s*true$/m.test(head)) { keptManual++; it.enriched_kept = "manual"; continue; }
      const ours = /^generated_by:\s*tooling\/collect\.mjs$/m.test(head);
      if (st.mtimeMs > stat.mtimeMs && !ours) { keptNewer++; it.enriched_kept = "foreign-newer"; continue; }
      if (cur === doc) { unchanged++; it.enriched_kept = "unchanged"; continue; }
    }
    if (!DRY) fs.writeFileSync(p, doc);
    written++;
  }

  // 7) index
  const index = {
    schema: "library/v1",
    source_roster: ROSTER,
    source_generated_at: collectedAt,
    taxonomy_version: tax.version,
    counts: {
      roster_total: all.length, skipped: skipLog.length, entries: items.length,
      shadowed: shadowedNoFile, enriched_expected: items.length - shadowedNoFile,
      enriched_protected_manual: keptManual, enriched_protected_foreign_newer: keptNewer, body_missing: bodyMissing,
      needs_review: items.filter((i) => i.needsReview).length,
      missing_summary_en: items.filter((i) => !i.summary_en).length,
      missing_summary_zh: items.filter((i) => !i.summary_zh).length,
      occupations: Object.fromEntries([...occCount].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))),
      via: Object.fromEntries([...viaCount].sort((a, b) => b[1] - a[1])),
    },
    entries: items.map((it) => ({
      id: it.id, source: it.source, ns: it.ns, file: it.file, sha256: it.sha256 || null,
      name: it.name, title_zh: it.title_zh || "", title_en: it.title_en || "",
      occupation: it.occupation, occupation_zh: it.occupation_zh, occupation_en: it.occupation_en,
      role: it.role || "unclassified", role_zh: it.role_zh || "", role_en: it.role_en || "",
      via: it.via, needs_review: it.needsReview, shadowed: it.shadowed,
      persona_source: it.persona_source, enriched: it.shadowed ? null : `curated/enriched/${it.id}.md`,
      has_summary_zh: !!it.summary_zh, has_summary_en: !!it.summary_en,
      summary_source: it.summary_source || null, summary_zh_source: it.summary_zh_source || null, summary_en_source: it.summary_en_source || null,
    })),
  };

  // 8) projections
  const byOcc = new Map(), byRole = new Map();
  for (const it of items) {
    (byOcc.get(it.occupation) || byOcc.set(it.occupation, []).get(it.occupation)).push(it);
    const rk = `${it.occupation}__${it.role || "unclassified"}`;
    (byRole.get(rk) || byRole.set(rk, []).get(rk)).push(it);
  }
  const viewDoc = (title, rows, extra) => {
    const L = [`# ${title}`, "", `条目数 ${rows.length}（zh 摘要 ${rows.filter((r) => r.summary_zh).length} / en 摘要 ${rows.filter((r) => r.summary_en).length}）`, "", "| id | 中文名 | English | 岗位 role | 来源 | 待复核 |", "| --- | --- | --- | --- | --- | --- |"];
    // T21: 岗位列补英文标签——role_en 非空才追加（旧 role 未声明 en 时为空串，行内容不变），
    //      兜底行的标签来自 occupation 桶，因此中英齐全且不再出现「未分类」。
    for (const r of rows) {
      const rl = [r.role_zh, r.role_en].filter(Boolean).join(" / ");
      L.push(`| ${r.id} | ${r.title_zh || "-"} | ${r.title_en || "-"} | ${(r.role || "unclassified")}${rl ? ` ${rl}` : ""} | ${r.ns} | ${r.needsReview ? "yes" : ""} |`);
    }
    if (extra) L.push("", extra);
    return L.join("\n") + "\n";
  };
  const viewsOcc = new Map(), viewsRole = new Map();
  for (const [k, rows] of byOcc) {
    const occ = tax.byKey.get(k);
    viewsOcc.set(`${k}.md`, viewDoc(`${k} ${occ?.zh || ""} / ${occ?.en || k}`, rows));
  }
  for (const [k, rows] of byRole) viewsRole.set(`${k}.md`, viewDoc(k, rows));

  // 9) report
  const rep = [];
  rep.push("# 待补与待复核清单", "", `来源 roster generatedAt：${collectedAt}`, "");
  rep.push(`## 剔除（skipLog）共 ${skipLog.length}`);
  const sk = new Map();
  for (const s of skipLog) sk.set(s.reason, (sk.get(s.reason) || 0) + 1);
  for (const [r, n] of [...sk].sort((a, b) => b[1] - a[1])) rep.push(`- ${r}: ${n}`);
  rep.push("", "## 上游正文缺失（未 shadowed 但找不到 .md）共 " + bodyMissing);
  for (const it of items.filter((i) => !i.shadowed && !i.upstreamPath).slice(0, 60)) rep.push(`- ${it.id} <- ${it.source}/${it.file}`);
  rep.push("", "## 分类兜底（needs_review）共 " + items.filter((i) => i.needsReview).length);
  for (const it of items.filter((i) => i.needsReview)) rep.push(`- ${it.id} | ${it.title_zh || it.title_en} | ${it.file}`);
  rep.push("", "## 缺中文摘要（待补）共 " + items.filter((i) => !i.summary_zh).length);
  for (const it of items.filter((i) => !i.summary_zh)) rep.push(`- ${it.id} | ${it.title_en || it.name}`);
  rep.push("", "## 缺英文摘要（待补）共 " + items.filter((i) => !i.summary_en).length);
  for (const it of items.filter((i) => !i.summary_en)) rep.push(`- ${it.id} | ${it.title_zh || it.name}`);
  rep.push("", "## 保护跳过", `- manual: true 保留 ${keptManual}`, `- mtime 比 roster 新，保留 ${keptNewer}`, "");

  // T33: 视图剪枝——删掉本次生成集合之外的旧 .md（role/occupation 消失后不留过期残留）。
  //      只碰 views/by-occupation、views/by-role 里的 .md 文件：不删目录，不动 library-data 其它文件。
  const pruneStaleViews = (dir, keep) => {
    if (!fs.existsSync(dir)) return 0;
    let n = 0;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(".md") || keep.has(f)) continue;
      if (!fs.statSync(path.join(dir, f)).isFile()) continue;
      fs.unlinkSync(path.join(dir, f)); n++;
    }
    return n;
  };

  // 10) write
  let prunedOcc = 0, prunedRole = 0;
  if (!DRY) {
    ensureDir(path.join(OUT, "views/by-occupation"));
    ensureDir(path.join(OUT, "views/by-role"));
    ensureDir(path.join(OUT, "report"));
    ensureDir(path.join(OUT, "curated"));
    fs.writeFileSync(path.join(OUT, "roster.json"), JSON.stringify(index, null, 2) + "\n");
    for (const [n, c] of viewsOcc) fs.writeFileSync(path.join(OUT, "views/by-occupation", n), c);
    for (const [n, c] of viewsRole) fs.writeFileSync(path.join(OUT, "views/by-role", n), c);
    prunedOcc = pruneStaleViews(path.join(OUT, "views/by-occupation"), new Set(viewsOcc.keys()));
    prunedRole = pruneStaleViews(path.join(OUT, "views/by-role"), new Set(viewsRole.keys()));
    fs.writeFileSync(path.join(OUT, "report/review-needed.md"), rep.join("\n"));
    if (!fs.existsSync(path.join(OUT, "curated/overrides.json"))) {
      fs.writeFileSync(path.join(OUT, "curated/overrides.json"), JSON.stringify({ version: 1, overrides: [] }, null, 2) + "\n");
    }
  }

  const top = [...occCount].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5);
  console.log(`dryRun=${DRY} total=${all.length} kept=${items.length} skipped=${skipLog.length} shadowed=${shadowedNoFile}`);
  console.log(`enriched written=${written} unchanged=${unchanged} keptManual=${keptManual} keptForeignNewer=${keptNewer} bodyMissing=${bodyMissing}`);
  console.log(`via=${JSON.stringify(Object.fromEntries(viaCount))}`);
  console.log(`titleEn filled=${titleEnFilled} liveMissing=${items.filter((i) => !i.shadowed && !i.title_en).length}`);
  console.log(`occTop5=${top.map(([k, n]) => `${k}:${n}`).join(" ")} occTotal=${occCount.size}`);
  console.log(`views: by-occupation=${viewsOcc.size} by-role=${viewsRole.size} needsReview=${items.filter((i) => i.needsReview).length}`);
  console.log(`views pruned: by-occupation=${prunedOcc} by-role=${prunedRole}`);
  if (VERBOSE) for (const s of skipLog.slice(0, 40)) console.log(`skip ${s.reason} ${s.source}/${s.file}`);
  return { ok: true, written, kept: keptManual + keptNewer, skipped: skipLog.length };
}

if (import.meta.url === `file://${process.argv[1]}`) main();
