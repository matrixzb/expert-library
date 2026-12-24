#!/usr/bin/env node
// sync-occupation-views.mjs — 把 roster 中 source=custom 的 live 条目同步进 by-occupation 视图
// （issue #1 配套；by-role 视图不在本次范围——custom 角色未入 taxonomy 受控词表，见 decisions/D1.md）
// 用法：node tooling/sync-occupation-views.mjs [--dry-run]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROSTER_PATH = join(ROOT, 'library-data', 'roster.json');
const VIEW_DIR = join(ROOT, 'library-data', 'views', 'by-occupation');
const DRY = process.argv.includes('--dry-run');

const roster = JSON.parse(readFileSync(ROSTER_PATH, 'utf8'));
const custom = roster.entries.filter((e) => e.source === 'custom' && e.shadowed !== true);

const byOcc = {};
for (const e of custom) (byOcc[e.occupation] ??= []).push(e);

let changed = 0;
for (const [occ, entries] of Object.entries(byOcc)) {
  const path = join(VIEW_DIR, `${occ}.md`);
  const lines = readFileSync(path, 'utf8').split('\n');
  const sepIdx = lines.findIndex((l) => l.startsWith('| --- |'));
  if (sepIdx < 0) throw new Error(`${occ}.md: 找不到表头`);

  // 表体 = 分隔行之后所有以 | 开头的行
  let endIdx = sepIdx + 1;
  while (endIdx < lines.length && lines[endIdx].startsWith('|')) endIdx++;
  const bodyLines = lines.slice(sepIdx + 1, endIdx);

  // id → 行文本（旧行原样保留；新行按统一格式生成）
  const rowMap = new Map();
  for (const l of bodyLines) rowMap.set(l.split('|')[1].trim(), l);

  const toAdd = entries.filter((e) => !rowMap.has(e.id));
  if (toAdd.length === 0) { console.log(`SKIP（已同步）: ${occ}`); continue; }
  for (const e of toAdd) {
    rowMap.set(e.id, `| ${e.id} | ${e.title_zh} | ${e.title_en} | ${e.role_zh} | custom |${e.needs_review ? ' ⚠' : ''} |`);
  }

  // 整表按 id 升序重建
  const sortedIds = [...rowMap.keys()].sort();
  const newBody = sortedIds.map((id) => rowMap.get(id));

  // 头部计数：条目数 N → N + 新增
  const m = lines[2]?.match(/条目数\s*(\d+)/);
  if (!m) throw new Error(`${occ}.md: 头部计数解析失败`);
  const oldCount = Number(m[1]);
  const newCount = oldCount + toAdd.length;
  lines[2] = lines[2].replace(/条目数\s*\d+（zh 摘要\s*\d+\s*\/\s*en 摘要\s*\d+）/,
    `条目数 ${newCount}（zh 摘要 ${newCount} / en 摘要 ${newCount}）`);

  const out = [...lines.slice(0, sepIdx + 1), ...newBody, ...lines.slice(endIdx)].join('\n');
  if (!DRY) writeFileSync(path, out);
  changed++;
  console.log(`${DRY ? '[dry-run] ' : ''}${occ}: +${toAdd.length}（${toAdd.map((e) => e.id).join(', ')}），条目数 ${oldCount} → ${newCount}`);
}
console.log(changed === 0 ? '无需变更' : `共更新 ${changed} 个视图`);