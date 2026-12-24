#!/usr/bin/env node
// regenerate-views.mjs — 从 roster.json 全量重生成 by-occupation / by-role 视图（issue #4）
// 视图是派生产物，roster 是唯一事实源。用法：
//   node tooling/regenerate-views.mjs           # check：对比现有视图，报告差异（不写）
//   node tooling/regenerate-views.mjs --write   # 全量重写视图文件
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROSTER_PATH = join(ROOT, 'library-data', 'roster.json');
const VIEW_DIR = join(ROOT, 'library-data', 'views');
const WRITE = process.argv.includes('--write');

const SRC_SHORT = {
  'agency-agents': 'agency',
  'agency-agents-zh': 'agency-zh',
  'awesome-claude-code-subagents': 'awesome',
  'bundled-core': 'core',
  'wshobson-agents': 'wshobson',
  'custom': 'custom',
};

const roster = JSON.parse(readFileSync(ROSTER_PATH, 'utf8'));
const live = roster.entries.filter((e) => e.shadowed !== true);

function renderView(title, entries) {
  const zhN = entries.filter((e) => e.has_summary_zh === true).length;
  const enN = entries.filter((e) => e.has_summary_en === true).length;
  const sorted = [...entries].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const rows = sorted.map((e) => {
    const roleCell = `${e.role} ${e.role_zh} / ${e.role_en}`;
    const src = SRC_SHORT[e.source] ?? e.source;
    const review = e.needs_review === true ? '⚠' : '';
    return `| ${e.id} | ${e.title_zh} | ${e.title_en} | ${roleCell} | ${src} | ${review} |`;
  });
  return [`# ${title}`, '', `条目数 ${sorted.length}（zh 摘要 ${zhN} / en 摘要 ${enN}）`, '',
    '| id | 中文名 | English | 岗位 role | 来源 | 待复核 |', '| --- | --- | --- | --- | --- | --- |',
    ...rows, ''].join('\n');
}

// 期望的全部视图文件
const expected = new Map(); // relPath → content
// by-occupation
const byOcc = new Map();
for (const e of live) {
  if (!byOcc.has(e.occupation)) byOcc.set(e.occupation, []);
  byOcc.get(e.occupation).push(e);
}
for (const [occ, entries] of byOcc) {
  const { occupation_zh, occupation_en } = entries[0];
  expected.set(`by-occupation/${occ}.md`, renderView(`${occ} ${occupation_zh} / ${occupation_en}`, entries));
}
// by-role（custom 角色未入 taxonomy 受控词表，暂不生成 by-role 视图——issue #7）
const byRole = new Map();
for (const e of live) {
  if (e.source === 'custom') continue;
  const key = `${e.occupation}__${e.role}`;
  if (!byRole.has(key)) byRole.set(key, []);
  byRole.get(key).push(e);
}
for (const [key, entries] of byRole) {
  expected.set(`by-role/${key}.md`, renderView(key, entries));
}

// 对比
const actualDir = VIEW_DIR;
const actual = new Map();
for (const sub of ['by-occupation', 'by-role']) {
  const d = join(actualDir, sub);
  let files = [];
  try { files = readdirSync(d); } catch { /* 目录不存在 */ }
  for (const f of files.filter((f) => f.endsWith('.md'))) actual.set(`${sub}/${f}`, readFileSync(join(d, f), 'utf8'));
}

let same = 0; const diffs = []; const missing = []; const extra = [];
for (const [path, want] of expected) {
  if (!actual.has(path)) { missing.push(path); continue; }
  if (actual.get(path) === want) { same++; continue; }
  diffs.push(path);
}
for (const path of actual.keys()) if (!expected.has(path)) extra.push(path);

console.log(`期望视图 ${expected.size}（by-occupation ${byOcc.size} + by-role ${byRole.size}）· 现有 ${actual.size}`);
console.log(`一致 ${same} · 内容差异 ${diffs.length} · 缺失 ${missing.length} · 多余 ${extra.length}`);
if (diffs.length) console.log('差异文件：\n  ' + diffs.slice(0, 20).join('\n  ') + (diffs.length > 20 ? '\n  …' : ''));
if (missing.length) console.log('缺失：\n  ' + missing.slice(0, 20).join('\n  '));
if (extra.length) console.log('多余（roster 无对应 live 条目）：\n  ' + extra.slice(0, 20).join('\n  '));

if (WRITE) {
  rmSync(join(actualDir, 'by-occupation'), { recursive: true, force: true });
  rmSync(join(actualDir, 'by-role'), { recursive: true, force: true });
  mkdirSync(join(actualDir, 'by-occupation'), { recursive: true });
  mkdirSync(join(actualDir, 'by-role'), { recursive: true });
  for (const [path, content] of expected) writeFileSync(join(actualDir, path), content);
  console.log(`已全量重写 ${expected.size} 个视图`);
} else if (diffs.length || missing.length || extra.length) {
  console.log('（check 模式：未写入。--write 全量重写）');
  process.exitCode = 1;
}