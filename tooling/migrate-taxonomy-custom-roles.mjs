#!/usr/bin/env node
// migrate-taxonomy-custom-roles.mjs — issue #7（decisions/D4）一次性迁移：
// 把 8 个 custom 网文 role 插入 config/taxonomy.yml 对应 occupation 的 roles 列表首位。
// 幂等：已存在的 role key 跳过。纯文本插入，不重排其余 YAML。
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TAX_PATH = join(ROOT, 'config', 'taxonomy.yml');

const ADD = {
  'project-management': [
    { key: 'chief-editor', zh: '网文总编', en: 'Web-Novel Chief Editor', aliases: ['网文总编', 'chief editor', 'editor-in-chief', '内容总编'] },
  ],
  'documentation-writing': [
    { key: 'lead-writer', zh: '网文主笔', en: 'Web-Novel Lead Writer', aliases: ['网文主笔', 'lead writer', '主笔', '章节写作'] },
    { key: 'canon-keeper', zh: '设定圣经管理员', en: 'Story-Bible Keeper', aliases: ['设定圣经', 'canon keeper', 'story bible', '世界观设定', '设定管理'] },
    { key: 'flavor-remover', zh: '网文去味', en: 'Web-Novel AI-Flavor Remover', aliases: ['去味', 'flavor remover', '去机器味', '文风改写'] },
  ],
  'qa-testing': [
    { key: 'continuity-checker', zh: '连续性校对', en: 'Web-Novel Continuity Checker', aliases: ['连续性', 'continuity', '连贯性校对', '设定一致性'] },
    { key: 'manuscript-reviewer', zh: '网文审稿', en: 'Web-Novel Manuscript Reviewer', aliases: ['审稿', 'manuscript review', '稿件评审', '退稿判定'] },
  ],
  'research-analysis': [
    { key: 'ai-reader', zh: 'AI 读者模拟', en: 'Simulated Web-Novel Reader', aliases: ['读者模拟', 'reader simulation', '读者画像', '爽点反馈'] },
  ],
  'operations-growth': [
    { key: 'novel-operations', zh: '网文运营', en: 'Web-Novel Operations', aliases: ['网文运营', 'novel operations', '追读回灌', '推荐位'] },
  ],
};

let text = readFileSync(TAX_PATH, 'utf8');
let inserted = 0, skipped = 0;

for (const [occ, roles] of Object.entries(ADD)) {
  // 幂等：任一 role key 已存在则整个 occupation 跳过
  const already = roles.filter((r) => text.includes(`      - key: ${r.key}\n`));
  if (already.length === roles.length) { console.log(`SKIP（已全部存在）: ${occ}`); skipped += roles.length; continue; }

  // 找 occupation 的 `- key: <occ>` 行，再找其后第一个 `    roles:` 行
  const occIdx = text.indexOf(`  - key: ${occ}\n`);
  if (occIdx < 0) throw new Error(`找不到 occupation: ${occ}`);
  const rolesIdx = text.indexOf('\n    roles:\n', occIdx);
  if (rolesIdx < 0) throw new Error(`${occ} 没有 roles 块`);
  const insertAt = rolesIdx + '\n    roles:\n'.length;

  // 只插入尚不存在的 role
  const fresh = roles.filter((r) => !text.includes(`      - key: ${r.key}\n`));
  const block = fresh.map((r) =>
    `      - key: ${r.key}\n        zh: ${r.zh}\n        en: ${r.en}\n        aliases: [${r.aliases.join(', ')}]\n`
  ).join('');

  text = text.slice(0, insertAt) + block + text.slice(insertAt);
  inserted += fresh.length;
  console.log(`+ ${occ}: 插入 ${fresh.map((r) => r.key).join(', ')}`);
}

writeFileSync(TAX_PATH, text);
console.log(`\n完成：插入 ${inserted}，跳过 ${skipped}`);