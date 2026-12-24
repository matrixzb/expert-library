// tooling/lib/i18n.mjs — 双语补全输入：library-data/curated/i18n/out-*.json
// 只读产物 out-*.json；分片输入 in-*.json 明确不参与合并。
// 风格对齐 lib/taxonomy.mjs:67 loadOverrides：缺路径→空 map（行为与未接入时一致）；解析失败→报错并跳过该文件。
import fs from "node:fs";
import path from "node:path";

const OUT_RE = /^out-[^/\\]+\.json$/;
const IN_RE = /^in-[^/\\]+\.json$/;

export function i18nDir(root) {
  return path.join(root, "library-data", "curated", "i18n");
}

/** 读全部 out-*.json，按 id 建 map。重复 id：保留先读到的，冲突 id 打印出来，绝不静默覆盖。 */
export function loadI18n(root) {
  const dir = i18nDir(root);
  const stat = { dir, exists: false, files: [], inputsIgnored: [], items: 0, withZh: 0, withEn: 0, conflicts: [] };
  const byId = new Map();
  if (!fs.existsSync(dir)) return { byId, stat };
  stat.exists = true;
  for (const name of fs.readdirSync(dir).sort()) {
    if (IN_RE.test(name)) { stat.inputsIgnored.push(name); continue; } // 输入不是产物
    if (!OUT_RE.test(name)) continue;
    let raw;
    try {
      raw = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    } catch (e) {
      console.error(`i18n/${name} 解析失败，已跳过：${e.message}`);
      continue;
    }
    const arr = Array.isArray(raw) ? raw : Array.isArray(raw.items) ? raw.items : [];
    stat.files.push({ name, items: arr.length });
    for (const it of arr) {
      if (!it || typeof it.id !== "string" || !it.id) continue;
      const zh = typeof it.zh === "string" ? it.zh.trim() : "";
      const en = typeof it.en === "string" ? it.en.trim() : "";
      if (!zh && !en) continue;
      stat.items++;
      if (zh) stat.withZh++;
      if (en) stat.withEn++;
      const prev = byId.get(it.id);
      if (prev) {
        stat.conflicts.push({ id: it.id, kept: prev.file, dropped: name }); // 先到先得，不覆盖
        continue;
      }
      byId.set(it.id, { zh, en, file: name });
    }
  }
  if (stat.conflicts.length) {
    console.error(`i18n 重复 id 冲突 ${stat.conflicts.length} 个：` +
      stat.conflicts.map((c) => `${c.id} (${c.kept} 保留 / ${c.dropped} 丢弃)`).join(" | "));
  }
  return { byId, stat };
}

/** 只填空字段：已有文本一律不覆盖。 */
export function fillI18n(item, hit) {
  const filled = { zh: false, en: false };
  if (!hit) return filled;
  if (!String(item.summary_zh || "").trim() && hit.zh) { item.summary_zh = hit.zh; filled.zh = true; }
  if (!String(item.summary_en || "").trim() && hit.en) { item.summary_en = hit.en; filled.en = true; }
  return filled;
}

/** 合并到条目上并写溯源：summary_source / summary_zh_source / summary_en_source ∈ generated|upstream|null。 */
export function applyI18n(item, map, stat) {
  const hit = map.get(item.id);
  if (!hit) return;
  if (stat) stat.matched++;
  const f = fillI18n(item, hit);
  if (stat) { if (f.zh) stat.zh++; if (f.en) stat.en++; }
  item.summary_zh_source = item.summary_zh ? (f.zh ? "generated" : "upstream") : null;
  item.summary_en_source = item.summary_en ? (f.en ? "generated" : "upstream") : null;
  item.summary_source = item.summary_zh_source || item.summary_en_source
    ? (f.zh || f.en ? "generated" : "upstream")
    : null;
}
