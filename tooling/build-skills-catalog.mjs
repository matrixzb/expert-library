#!/usr/bin/env node
// tooling/build-skills-catalog.mjs — 公共技能目录（轻量索引）生成器
// 主人 2026-12-25 拍板（v2 方案）：只建索引不搬本体——链接+描述+分类+触发词+风险标注，指向上游真源。
// 范围：DSH market served catalog 的 skill 分类全量 + tools/workflow/dev 精选（质量门槛见 SELECTION）；
//       另收录本地 home 存量（~/.hermes/skills、~/.agents/skills）与 Orca 自带技能。
// 用法：node tooling/build-skills-catalog.mjs          生成 library-data/skills-catalog.json
//       node tooling/build-skills-catalog.mjs --verify  对 dsh 条目做链接/物化核验（gh api，需已登录）
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'library-data', 'skills-catalog.json');
const HOME = os.homedir();
const VERIFY = process.argv.includes('--verify');

// ---------- 精选规则（写入产物供审计） ----------
const SELECTION = {
  skill_category: 'skill 分类全量收录（主人拍板：首批 600 条口径）',
  curated_categories: ['tools', 'workflow', 'dev'],
  curated_rule: 'stars >= 20 或 downloads >= 1000（质量信号门槛，统筹圈定）',
  local_homes: ['~/.hermes/skills', '~/.agents/skills'],
  orca_bundled: 'orca skills list --json 全量',
};

// ---------- 能力域关键词分类（auto，二期人工精修；priority 靠前者优先） ----------
const DOMAIN_RULES = [
  ['platform-integration', /(orca|dsh|hermes|claude|codex|gpt|gemini|插件|集成|mcp|agent\s*(框架|编排)|preset|预设)/i],
  ['devops', /(运维|部署|服务器|vps|代理|docker|k8s|容器|监控|日志|ssh|防火墙|集群|proxy|deploy|server|monitor|infra|devops|ci\/cd|nginx|dns)/i],
  ['media', /(视频|剪辑|字幕|配音|音频|音乐|图片|图像|海报|信息图|设计|渲染|插画|3d|video|image|audio|music|design|render|ffmpeg|canvas|照片|动画)/i],
  ['research', /(研究|论文|调研|搜索|学术|数据|分析|文献|research|paper|arxiv|search|academic|analysis|统计)/i],
  ['dev', /(代码|编程|开发|调试|测试|重构|代码审查|sdk|api|code|debug|test|refactor|review|programming|developer|git|数据库|sql)/i],
  ['office', /(写作|润色|文案|文档|笔记|邮件|日历|表格|简历|翻译|办公|pdf|office|writing|prose|document|notes|email|calendar|spreadsheet|resume|translate)/i],
  ['workflow', /(流程|自动化|任务管理|日程|项目|提醒|workflow|automation|task|project|schedule|reminder)/i],
];
function classifyDomain(text) {
  for (const [domain, re] of DOMAIN_RULES) if (re.test(text || '')) return domain;
  return 'other';
}

// ---------- DSH market served catalog ----------
function findServedCatalog() {
  const dir = path.join(HOME, '.dsh', 'dsh-market', 'catalog-served', 'v1');
  if (!fs.existsSync(dir)) throw new Error('找不到 dsh-market served catalog 目录：' + dir);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f));
  if (!files.length) throw new Error('catalog-served/v1 下没有 json');
  files.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return files[0];
}

function buildDshEntries(catFile) {
  const cat = JSON.parse(fs.readFileSync(catFile, 'utf8'));
  const d = cat.data;
  const seen = new Map();
  let skillN = 0, curatedN = 0;
  for (const p of d.plugins || []) {
    const cats = p.category || [];
    const isSkill = cats.includes('skill');
    const isCuratedCat = cats.some((c) => SELECTION.curated_categories.includes(c));
    const passesQuality = (p.stars || 0) >= 20 || (p.downloads || 0) >= 1000;
    if (!isSkill && !(isCuratedCat && passesQuality)) continue;
    const key = `${p.owner}/${p.name}`.toLowerCase();
    if (seen.has(key)) { // 同类目多条：合并类目，保留第一条主体
      const prev = seen.get(key);
      prev.category_dsh = [...new Set([...prev.category_dsh, ...cats])];
      continue;
    }
    isSkill ? skillN++ : curatedN++;
    const redLines = p.capabilityRedLines || [];
    const caps = p.capabilities || [];
    const descZh = p.description?.zh || '';
    const descEn = p.description?.en || '';
    const text = `${descZh} ${descEn} ${p.name}`;
    const lowAttention = (p.stars || 0) < 3 && (p.downloads || 0) < 100;
    seen.set(key, {
      id: `dsh:${p.owner}/${p.name}`,
      name: p.name,
      owner: p.owner,
      source: 'dsh-market',
      upstream: { url: p.url, page: p.page || null, skill_path: `skills/${p.name}` },
      local_path: null,
      description: { zh: descZh || null, en: descEn || null },
      triggers: [], // 二期精修（v2 方案第七节遗留）
      triggers_pending: true,
      domain: classifyDomain(text),
      classification: 'auto-keyword',
      category_dsh: cats,
      quality: { stars: p.stars ?? null, downloads: p.downloads ?? null, low_attention: lowAttention },
      risk: { capabilities: caps, red_lines: redLines, level: redLines.length ? 'caution' : 'ok' },
      recommended: redLines.length === 0 && !!(descZh || descEn),
      link_verified: 'pending',
      license: null,
      materializable: null, // --verify 后填：仓库有 skills/<name>/ → true
      version: p.version ?? null,
      added: p.added ?? null,
    });
  }
  return { entries: [...seen.values()], stats: { skill: skillN, curated: curatedN, catalogVersion: cat.version, catalogFile: catFile, totalPlugins: d.count } };
}

// ---------- 本地 home 存量 ----------
function parseFrontmatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const fm = m[1];
  const name = fm.match(/^name:\s*(.+)$/m)?.[1]?.trim();
  let description = null;
  const folded = fm.match(/^description:\s*>?\s*\n((?:[ \t]+.*\n?)+)/);
  if (folded) description = folded[1].split('\n').map((l) => l.trim()).filter(Boolean).join(' ');
  else description = fm.match(/^description:\s*(.+)$/m)?.[1]?.trim() || null;
  return { name, description };
}

function buildLocalEntries(dir, source) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  const walk = (d, depth) => {
    if (depth > 3) return;
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p, depth + 1);
      else if (ent.name === 'SKILL.md') {
        let name = null, description = null;
        try { const fm = parseFrontmatter(fs.readFileSync(p, 'utf8')); name = fm.name; description = fm.description; } catch { /* skip */ }
        if (!name) name = path.basename(d);
        out.push({
          id: `local:${source.replace('local:', '')}:${name}`,
          name,
          owner: null,
          source,
          upstream: null,
          local_path: p.replace(HOME, '~'),
          description: { zh: description, en: null },
          triggers: [],
          triggers_pending: true,
          domain: classifyDomain(`${description || ''} ${name}`),
          classification: 'auto-keyword',
          category_dsh: [],
          quality: { stars: null, downloads: null, low_attention: false },
          risk: { capabilities: [], red_lines: [], level: 'ok' },
          recommended: !!(description),
          link_verified: 'local',
          license: null,
          materializable: 'local',
          version: null,
          added: null,
        });
      }
    }
  };
  walk(dir, 0);
  return out;
}

// ---------- Orca 自带 ----------
function buildOrcaEntries() {
  try {
    const out = execSync('orca skills list --json', { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    const topics = JSON.parse(out).topics || [];
    return topics.map((t) => ({
      id: `orca:${t.name}`,
      name: t.name,
      owner: null,
      source: 'orca-bundled',
      upstream: null,
      local_path: null,
      description: { zh: null, en: t.description || null },
      triggers: [],
      triggers_pending: true,
      domain: classifyDomain(`${t.description || ''} ${t.name}`),
      classification: 'auto-keyword',
      category_dsh: [],
      quality: { stars: null, downloads: null, low_attention: false },
      risk: { capabilities: [], red_lines: [], level: 'ok' },
      recommended: true,
      link_verified: 'bundled',
      license: null,
      materializable: 'bundled',
      version: null,
      added: null,
    }));
  } catch (e) {
    console.error('orca skills list 失败（跳过）：' + e.message);
    return [];
  }
}

// ---------- 核验（--verify） ----------
function ghApi(p) {
  const r = spawnSync('gh', ['api', p], { encoding: 'utf8', timeout: 20000 });
  if (r.status !== 0) return null;
  try { return JSON.parse(r.stdout); } catch { return null; }
}

async function verify(entries) {
  const CONC = 8;
  const todo = entries.filter((e) => e.source === 'dsh-market' && e.link_verified === 'pending');
  let i = 0;
  const worker = async () => {
    while (i < todo.length) {
      const e = todo[i++];
      const [o, n] = e.id.slice(4).split('/');
      const repo = ghApi(`repos/${o}/${n}`);
      if (!repo) { e.link_verified = false; continue; }
      e.link_verified = !repo.archived;
      e.license = repo.license?.spdx_id || null;
      // 仅 skill 分类查 tree（省 API 配额）：仓库内存在 skills/<x>/SKILL.md 即可物化
      if (e.link_verified && e.category_dsh.includes('skill')) {
        const tree = ghApi(`repos/${o}/${n}/git/trees/HEAD?recursive=1`);
        if (tree) {
          e.materializable = (tree.tree || []).some((t) => t.path.startsWith('skills/') && t.path.endsWith('/SKILL.md'));
        }
      }
      process.stdout.write(`\r核验 ${i}/${todo.length}`);
    }
  };
  await Promise.all(Array.from({ length: CONC }, worker));
  process.stdout.write('\n');
}

// ---------- 主流程 ----------
const catFile = findServedCatalog();
console.log('served catalog:', catFile);
const { entries: dshEntries, stats } = buildDshEntries(catFile);
const localEntries = [
  ...buildLocalEntries(path.join(HOME, '.hermes', 'skills'), 'local:hermes'),
  ...buildLocalEntries(path.join(HOME, '.agents', 'skills'), 'local:agents'),
];
const orcaEntries = buildOrcaEntries();
let entries = [...dshEntries, ...localEntries, ...orcaEntries];

// 去重规则：
// - dsh 条目按 owner/name 唯一（buildDshEntries 已保证），同名不同 owner 不合并，全部保留；
// - 非 dsh 条目：与 dsh 同名 → 让位（dsh 有上游溯源）；非 dsh 之间同名 → 按优先级
//   orca-bundled > local:agents > local:hermes 保留（hermes 内多为指向 agents 的软链，同一技能）。
const PRIO = { 'orca-bundled': 0, 'local:agents': 1, 'local:hermes': 2 };
const dshNames = new Set(dshEntries.map((e) => e.name));
const kept = [];
const seenNonDsh = new Set();
for (const e of [...localEntries, ...orcaEntries].sort((a, b) => PRIO[a.source] - PRIO[b.source])) {
  if (dshNames.has(e.name)) continue;
  if (seenNonDsh.has(e.name)) continue;
  seenNonDsh.add(e.name);
  kept.push(e);
}
entries = [...dshEntries, ...kept].sort((a, b) => a.id.localeCompare(b.id));

const catalog = {
  schema: 'skills-catalog/v1',
  generated_at: new Date().toISOString().slice(0, 10),
  generated_by: 'tooling/build-skills-catalog.mjs',
  decision: '主人 2026-12-25 拍板 v2：轻量索引不搬本体；索引入 expert-library；物化落点 ~/.agents/skills；升级报候选不自动；',
  selection: SELECTION,
  upstreams: {
    'dsh-market': { file: catFile.replace(HOME, '~'), name: 'awesome-dsh-plugin', version: stats.catalogVersion, source: 'https://github.com/awesome-dsh-plugin/awesome-dsh-plugin', total_plugins: stats.totalPlugins },
    'local-homes': ['~/.hermes/skills', '~/.agents/skills'],
    'orca-bundled': 'orca skills list --json',
  },
  stats: {
    total: entries.length,
    dsh_skill: stats.skill,
    dsh_curated: stats.curated,
    local: localEntries.length,
    orca_bundled: orcaEntries.length,
    recommended: entries.filter((e) => e.recommended).length,
    caution: entries.filter((e) => e.risk.level === 'caution').length,
    materializable_true: entries.filter((e) => e.materializable === true).length,
    link_unverified: entries.filter((e) => e.link_verified === 'pending' || e.link_verified === false).length,
  },
  entries,
};

fs.writeFileSync(OUT, JSON.stringify(catalog, null, 1) + '\n');
console.log(`写出 ${OUT}`);
console.log(JSON.stringify(catalog.stats, null, 2));

if (VERIFY) {
  console.log('开始链接/物化核验（gh api，并发 8）…');
  await verify(catalog.entries);
  // 重算统计
  catalog.stats.recommended = catalog.entries.filter((e) => e.recommended).length;
  catalog.stats.materializable_true = catalog.entries.filter((e) => e.materializable === true).length;
  catalog.stats.link_unverified = catalog.entries.filter((e) => e.link_verified === 'pending' || e.link_verified === false).length;
  fs.writeFileSync(OUT, JSON.stringify(catalog, null, 1) + '\n');
  console.log('核验后统计：' + JSON.stringify(catalog.stats));
}
