#!/usr/bin/env node
// check-library.mjs — 库质量门禁统一入口（issue #4 / SOP §4）
// 用法：node tooling/check-library.mjs   （任一 FAIL 则 exit 1）
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const ok = (msg) => console.log(`  ✓ ${msg}`);
const fail = (msg) => { console.log(`  ✗ FAIL: ${msg}`); fails++; };

console.log('[1] roster 计数一致性');
const roster = JSON.parse(readFileSync(join(ROOT, 'library-data', 'roster.json'), 'utf8'));
const total = roster.entries.length;
const liveN = roster.entries.filter((e) => e.shadowed !== true).length;
const shadowN = total - liveN;
roster.entries_total === total ? ok(`entries_total=${total}`) : fail(`entries_total=${roster.entries_total} 实际=${total}`);
roster.entries_live === liveN ? ok(`entries_live=${liveN}`) : fail(`entries_live=${roster.entries_live} 实际=${liveN}`);
roster.entries_shadowed === shadowN ? ok(`entries_shadowed=${shadowN}`) : fail(`entries_shadowed=${roster.entries_shadowed} 实际=${shadowN}`);

console.log('[2] live 条目 enriched 文件存在');
let missing = 0;
for (const e of roster.entries) {
  if (e.shadowed !== true && e.enriched && !existsSync(join(ROOT, 'library-data', e.enriched))) {
    fail(`${e.id}: 缺 ${e.enriched}`); missing++;
  }
}
if (!missing) ok('全部存在');

console.log('[3] live 条目摘要齐全');
const noZh = roster.entries.filter((e) => e.shadowed !== true && e.has_summary_zh !== true).length;
const noEn = roster.entries.filter((e) => e.shadowed !== true && e.has_summary_en !== true).length;
noZh === 0 ? ok('zh 摘要齐全') : fail(`${noZh} 条 live 缺 zh 摘要`);
noEn === 0 ? ok('en 摘要齐全') : fail(`${noEn} 条 live 缺 en 摘要`);

console.log('[4] shadowed 溯源');
const shadowNoTarget = roster.entries.filter((e) => e.shadowed === true && !e.merged_into && !e.dedup_phase).length;
const shadowWithTarget = shadowN - shadowNoTarget;
ok(`带 merged_into/dedup_phase 溯源：${shadowWithTarget}；基线自带（0.1.2 导入，去重在原库）：${shadowNoTarget}`);
// 有 merged_into 的必须指向 live 条目
const liveIds = new Set(roster.entries.filter((e) => e.shadowed !== true).map((e) => e.id));
let dangling = 0;
for (const e of roster.entries) {
  if (e.shadowed === true && e.merged_into && !liveIds.has(e.merged_into)) { fail(`${e.id}: merged_into=${e.merged_into} 不是 live`); dangling++; }
}
if (!dangling) ok('merged_into 全部指向 live');

console.log('[5] taxonomy occupation 覆盖');
const taxText = readFileSync(join(ROOT, 'config', 'taxonomy.yml'), 'utf8');
const taxKeys = new Set([...taxText.matchAll(/^  - key: (\S+)$/gm)].map((m) => m[1]));
const occUsed = new Set(roster.entries.filter((e) => e.shadowed !== true).map((e) => e.occupation));
let occMissing = 0;
for (const o of occUsed) if (!taxKeys.has(o)) { fail(`roster occupation「${o}」不在 taxonomy`); occMissing++; }
if (!occMissing) ok(`${occUsed.size} 个在用职业全部在受控词表`);

console.log('[6] 视图与 roster 一致（regenerate-views check）');
try {
  execSync('node tooling/regenerate-views.mjs', { cwd: ROOT, stdio: 'pipe' });
  ok('118 视图全部与 roster 派生一致');
} catch {
  fail('视图与 roster 不一致——跑 node tooling/regenerate-views.mjs --write');
}

console.log(fails === 0 ? '\n全部通过 ✅' : `\n${fails} 项 FAIL ❌`);
process.exit(fails === 0 ? 0 : 1);