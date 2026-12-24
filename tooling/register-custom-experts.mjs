#!/usr/bin/env node
// register-custom-experts.mjs — issue #1：把 curated/custom/ 的自建专家登记进 roster.json
// 排除 expert-selftest.md（它是 add.mjs 的验证夹具，不是专家——见 decisions/D1.md）
// 用法：node tooling/register-custom-experts.mjs [--dry-run]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROSTER_PATH = join(ROOT, 'library-data', 'roster.json');
const CUSTOM_DIR = join(ROOT, 'library-data', 'curated', 'custom');
const DRY = process.argv.includes('--dry-run');

// taxonomy occupation 展示名（zh/en）——只列本次用到的
const OCC = {
  'project-management': { zh: '项目管理', en: 'Project Management' },
  'documentation-writing': { zh: '文档与写作', en: 'Documentation & Writing' },
  'qa-testing': { zh: '质量与测试', en: 'QA & Testing' },
  'research-analysis': { zh: '研究与分析', en: 'Research & Analysis' },
  'operations-growth': { zh: '运营与增长', en: 'Operations & Growth' },
  'backend': { zh: '后端开发', en: 'Backend' },
};

function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) throw new Error('no frontmatter');
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    fm[kv[1]] = v;
  }
  return fm;
}

const roster = JSON.parse(readFileSync(ROSTER_PATH, 'utf8'));
const files = readdirSync(CUSTOM_DIR).filter((f) => f.endsWith('.md') && f !== 'expert-selftest.md').sort();

const added = [];
for (const f of files) {
  const text = readFileSync(join(CUSTOM_DIR, f), 'utf8');
  const fm = parseFrontmatter(text);
  if (!fm.id || !fm.occupation || !OCC[fm.occupation]) throw new Error(`${f}: 缺 id/occupation 或 occupation 不在词表（${fm.occupation}）`);
  const id = `custom__${fm.id}`;
  if (roster.entries.some((e) => e.id === id)) { console.log(`SKIP（已存在）: ${id}`); continue; }
  added.push({
    id,
    source: 'custom',
    ns: 'custom',
    file: f,
    sha256: createHash('sha256').update(text).digest('hex'),
    name: fm.title_zh,
    title_zh: fm.title_zh,
    title_en: fm.title_en,
    occupation: fm.occupation,
    occupation_zh: OCC[fm.occupation].zh,
    occupation_en: OCC[fm.occupation].en,
    role: fm.role,
    role_zh: fm.role,
    role_en: fm.role,
    via: 'custom',
    needs_review: false,
    shadowed: false,
    persona_source: 'custom',
    enriched: `curated/custom/${f}`,
    has_summary_zh: Boolean(fm.summary_zh),
    has_summary_en: Boolean(fm.summary_en),
    summary_source: 'custom',
    summary_zh_source: 'custom',
    summary_en_source: 'custom',
  });
}

if (added.length === 0) { console.log('无可新增条目'); process.exit(0); }

// 按 id 有序插入（roster entries 全表按 id 排序）
roster.entries.push(...added);
roster.entries.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

roster.entries_total = roster.entries.length;
roster.entries_live = roster.entries.filter((e) => e.shadowed !== true).length;
roster.entries_shadowed = roster.entries_total - roster.entries_live;
roster.generated = new Date().toISOString();
if (!roster.generated_by.includes('manual custom-sync')) {
  roster.generated_by += '; manual custom-sync (issue #1, decisions/D1)';
}

if (DRY) {
  console.log(`[dry-run] 将新增 ${added.length} 条：`);
  for (const e of added) console.log(`  ${e.id} | ${e.title_zh} | ${e.occupation}`);
  console.log(`计数：total=${roster.entries_total} live=${roster.entries_live} shadowed=${roster.entries_shadowed}`);
} else {
  writeFileSync(ROSTER_PATH, JSON.stringify(roster, null, 2) + '\n');
  console.log(`已写入 ${added.length} 条：total=${roster.entries_total} live=${roster.entries_live}`);
  for (const e of added) console.log(`  + ${e.id}`);
}