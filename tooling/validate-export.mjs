#!/usr/bin/env node
// validate-export.mjs —— 单语运行时导出质量验证套件
// 审计 tooling/export-runtime.mjs 的产物（runtime-zh / runtime-en）：
//   ① 泄漏扫描：en 版围栏外 CJK → FAIL；zh 版围栏外英文散文行 → WARN
//   ② 围栏配平：输出围栏行数 == 源文件围栏行数 → 违者 FAIL
//   ③ frontmatter：22 顶层键齐全；origin 段与源逐字节一致 → 违者 FAIL；标题行为目标侧名字
//   ④ 完整性：roster 全部 live id 有输出；无多余文件 → 缺/多 FAIL
//   ⑤ 字符比：逐文件 + 分布统计；按语言分带 WARN（zh: <0.18 或 >0.85；en: <0.45 或 >0.95）
//   ⑥ 抽样清单：--sample N 随机抽 N 份生成人读核对表 analysis/validate-samples.md
// 用法：node tooling/validate-export.mjs [--lang zh|en] [--runtime-dir <dir>] [--source-dir <dir>] [--sample N] [--json] [--out-report <file>]
// 退出码：0 = 无 FAIL（WARN 允许）；1 = 存在 FAIL
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CJK = /[\u4e00-\u9fff]/;
const KEYS = ['schema', 'generated_by', 'id', 'title_zh', 'title_en', 'occupation', 'role', 'tags', 'summary_zh', 'summary_en', 'description_zh', 'description_en', 'summary_source', 'summary_zh_source', 'summary_en_source', 'persona_source', 'triggers', 'tools', 'model', 'method', 'enabled', 'origin'];

// ---- CLI ----
const args = process.argv.slice(2);
const getOpt = (n) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : null; };
const LANG = (getOpt('--lang') || 'all').toLowerCase();
const BASE = path.resolve(ROOT, getOpt('--runtime-dir') || 'library-data/curated');
const SRC = path.resolve(ROOT, getOpt('--source-dir') || 'library-data/curated/enriched');
const SAMPLE = Number(getOpt('--sample') || 0);
const JSONOUT = args.includes('--json');
const REPORT = getOpt('--out-report');
const BANDS = { zh: [0.18, 0.85], en: [0.45, 0.95] };

// ---- 工具 ----
function splitFile(c) {
  const fmEnd = c.indexOf('\n---\n', 4);
  if (fmEnd < 0) return null;
  return { fm: c.slice(4, fmEnd), body: c.slice(fmEnd + 5) };
}
function originOf(fm) { const i = fm.indexOf('\norigin:'); return i < 0 ? '(无origin)' : fm.slice(i); }
function fenceStep(line, fence) {
  const m = /^\s*(`{3,}|~{3,})/.exec(line);
  if (!m) return { isFenceLine: false, next: fence };
  const tok = m[1], ch = tok[0], len = tok.length;
  if (!fence.open) return { isFenceLine: true, next: { open: true, ch, len } };
  if (ch === fence.ch && len >= fence.len && /^\s*(`{3,}|~{3,})\s*$/.test(line)) {
    return { isFenceLine: true, next: { open: false, ch: '', len: 0 } };
  }
  return { isFenceLine: true, next: fence };
}
function nonFenceLines(body) {
  let fence = { open: false, ch: '', len: 0 };
  const out = [];
  for (const l of body.split('\n')) {
    const st = fenceStep(l, fence);
    if (st.isFenceLine) {
      let role;
      if (!fence.open) role = 'open';
      else if (!st.next.open) role = 'close';
      else role = 'inside-like'; // 块内像围栏的内容行（如 ```` 块里的 ```）
      fence = st.next;
      out.push({ skip: true, role, line: l });
      continue;
    }
    out.push({ skip: fence.open, role: 'normal', line: l });
  }
  return out;
}

// ---- 主流程 ----
const roster = JSON.parse(fs.readFileSync(path.join(ROOT, 'library-data/roster.json'), 'utf8'));
const live = roster.entries.filter((e) => !e.shadowed).map((e) => e.id);
const langs = ['zh', 'en', 'all'].includes(LANG) ? (LANG === 'all' ? ['zh', 'en'] : [LANG]) : [LANG];

const report = { fails: [], warns: [], stats: {} };
const fail = (s) => report.fails.push(s);
const warn = (s) => report.warns.push(s);

for (const lang of langs) {
  const dir = path.join(BASE, `runtime-${lang}`);
  if (!fs.existsSync(dir)) { fail(`runtime-${lang}: 目录不存在（先跑 export-runtime.mjs）`); continue; }
  const outFiles = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
  const outIds = new Set(outFiles.map((f) => f.replace(/\.md$/, '')));

  // ④ 完整性
  for (const id of live) if (!outIds.has(id)) fail(`${lang}: 缺输出 ${id}`);
  const liveSet = new Set(live);
  for (const id of outIds) if (!liveSet.has(id)) fail(`${lang}: 多余输出 ${id}（不在 live 清单）`);

  const ratios = [];
  for (const id of live) {
    const op = path.join(dir, `${id}.md`);
    const sp = path.join(SRC, `${id}.md`);
    if (!fs.existsSync(op) || !fs.existsSync(sp)) continue;
    const oc = fs.readFileSync(op, 'utf8'), sc = fs.readFileSync(sp, 'utf8');
    const of = splitFile(oc), sf = splitFile(sc);
    if (!of || !sf) { fail(`${lang}/${id}: frontmatter 解析失败`); continue; }

    // ③ frontmatter
    const missing = KEYS.filter((k) => !new RegExp('^' + k + ':', 'm').test(of.fm));
    if (missing.length) fail(`${lang}/${id}: 缺键 ${missing.join(',')}`);
    if (originOf(of.fm) !== originOf(sf.fm)) fail(`${lang}/${id}: origin 段与源不一致`);
    // 标题行 = 目标侧名字（无 CJK 的名字允许「X / X」同形整行保留）
    const titleLine = (of.body.split('\n').find((l) => l.trim()) || '').trim();
    const wantName = lang === 'zh'
      ? (of.fm.match(/^title_zh: (.*)$/m) || [])[1]?.trim().replace(/^"|"$/g, '')
      : (of.fm.match(/^title_en: (.*)$/m) || [])[1]?.trim().replace(/^"|"$/g, '');
    if (wantName && titleLine !== wantName && titleLine !== `${wantName} / ${wantName}` && !CJK.test(wantName)) warn(`${lang}/${id}: 标题行「${titleLine.slice(0, 40)}」≠ 期望「${wantName}」`);

    // ①② 正文
    const oLines = nonFenceLines(of.body), sLines = nonFenceLines(sf.body);
    const oFences = oLines.filter((x) => x.role === 'open' || x.role === 'close').length;
    const sFences = sLines.filter((x) => x.role === 'open' || x.role === 'close').length;
    if (oFences !== sFences) fail(`${lang}/${id}: 围栏行数 ${oFences} ≠ 源 ${sFences}`);

    // ③ 标题结构守恒：围栏外标题 1:1 产出，丢标记 = 结构损坏
    // （教训：en 侧曾整体丢失 `## ` 前缀——切分后右侧不含标记而未重挂）
    const sHeads = sLines.filter((x) => !x.skip && /^#{1,6} /.test(x.line)).length;
    const oHeads = oLines.filter((x) => !x.skip && /^#{1,6} /.test(x.line)).length;
    if (oHeads !== sHeads) fail(`${lang}/${id}: 标题数 ${oHeads} ≠ 源 ${sHeads}（标题标记丢失）`);

    let leakHits = 0;
    for (const x of oLines) {
      if (x.skip) continue;
      const line = x.line;
      if (lang === 'en' && CJK.test(line)) {
        leakHits++;
        if (leakHits <= 3) fail(`${lang}/${id}: 围栏外泄漏 CJK →「${line.trim().slice(0, 50)}」`);
      }
      if (lang === 'zh' && !CJK.test(line) && /^#{0,6}\s*[A-Za-z]/.test(line.trim()) && (line.match(/[a-zA-Z]+/g) || []).length >= 6 && /[a-zA-Z]+ [a-zA-Z]+ [a-zA-Z]+ [a-zA-Z]+/.test(line)) {
        leakHits++;
        if (leakHits <= 3) warn(`${lang}/${id}: 围栏外英文散文残留 →「${line.trim().slice(0, 50)}」`);
      }
    }
    if (leakHits > 3) (lang === 'en' ? fail : warn)(`${lang}/${id}: …另 ${leakHits - 3} 处泄漏`);

    // ⑤ 字符比
    const srcLen = sf.body.replace(/\s/g, '').length;
    const outLen = of.body.replace(/\s/g, '').length;
    const ratio = srcLen ? outLen / srcLen : 0;
    ratios.push({ id, ratio: +ratio.toFixed(3), srcLen, outLen });
    const [lo, hi] = BANDS[lang];
    if (ratio < lo) warn(`${lang}/${id}: 字符比 ${ratio.toFixed(3)} < ${lo}（可能过度剥离）`);
    if (ratio > hi) warn(`${lang}/${id}: 字符比 ${ratio.toFixed(3)} > ${hi}（可能剥离不足）`);
  }

  ratios.sort((a, b) => a.ratio - b.ratio);
  const n = ratios.length;
  report.stats[lang] = {
    count: n,
    min: ratios[0]?.ratio, max: ratios[n - 1]?.ratio,
    median: ratios[Math.floor(n / 2)]?.ratio,
    mean: +(ratios.reduce((s, r) => s + r.ratio, 0) / n).toFixed(3),
    lowest5: ratios.slice(0, 5), highest5: ratios.slice(-5).reverse(),
  };
}

// ⑥ 抽样清单
if (SAMPLE > 0) {
  const pool = [...live].sort(() => Math.random() - 0.5).slice(0, SAMPLE);
  const L = ['# 导出抽样人读核对表', '', `随机 ${pool.length} 份；每份并排：源（双语交织节选）vs 输出（单语节选）。`, ''];
  for (const id of pool) {
    L.push(`## ${id}`, '');
    for (const lang of langs) {
      const sp = path.join(SRC, `${id}.md`), op = path.join(BASE, `runtime-${lang}`, `${id}.md`);
      if (!fs.existsSync(sp) || !fs.existsSync(op)) continue;
      const sb = splitFile(fs.readFileSync(sp, 'utf8'))?.body || '';
      const ob = splitFile(fs.readFileSync(op, 'utf8'))?.body || '';
      const sEx = sb.split('\n').filter((l) => l.trim()).slice(2, 10).join('\n');
      const oEx = ob.split('\n').filter((l) => l.trim()).slice(0, 8).join('\n');
      L.push(`### 源（双语，节选）`, '', '```', sEx, '```', '', `### runtime-${lang}（节选）`, '', '```', oEx, '```', '');
    }
  }
  const outPath = path.join(ROOT, 'analysis/validate-samples.md');
  fs.writeFileSync(outPath, L.join('\n'));
  report.samplesFile = outPath;
}

// ---- 输出 ----
const nFail = report.fails.length, nWarn = report.warns.length;
if (JSONOUT) {
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const lang of langs) {
    const s = report.stats[lang];
    if (!s) continue;
    console.log(`runtime-${lang}: ${s.count} 份 | 字符比 min=${s.min} 中位=${s.median} max=${s.max} 均值=${s.mean}`);
    console.log(`  最低5: ${s.lowest5.map((r) => `${r.id}(${r.ratio})`).join(', ')}`);
    console.log(`  最高5: ${s.highest5.map((r) => `${r.id}(${r.ratio})`).join(', ')}`);
  }
  console.log(`\nFAIL: ${nFail} | WARN: ${nWarn}${report.samplesFile ? ` | 抽样表: ${report.samplesFile}` : ''}`);
  report.fails.slice(0, 30).forEach((x) => console.log('  ✗ FAIL ' + x));
  if (nFail > 30) console.log(`  …另 ${nFail - 30} 条 FAIL`);
  report.warns.slice(0, 20).forEach((x) => console.log('  ⚠ WARN ' + x));
  if (nWarn > 20) console.log(`  …另 ${nWarn - 20} 条 WARN`);
}
if (REPORT) fs.writeFileSync(path.resolve(ROOT, REPORT), JSON.stringify(report, null, 2));
process.exit(nFail ? 1 : 0);
