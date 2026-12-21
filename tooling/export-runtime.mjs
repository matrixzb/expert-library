#!/usr/bin/env node
// export-runtime.mjs —— 单语运行时导出引擎（v2：两遍切分 + 括注剥离）
// 从双语交织源（library-data/curated/enriched/<id>.md）切出单语运行时版：
//   frontmatter 逐字节透传 + 单语正文
// 用法：node tooling/export-runtime.mjs [--lang zh|en|all] [--out <dir>] [--only <id1,id2>]
// 抽取规则（数据驱动设计，见 analysis/line-type-census.mjs 统计）：
//   1. 围栏（^`{3,}）内内容两版原样保留
//   2. 加粗术语 **中 / en** 先在 bold 内切分，再行级处理
//   3. 切分「两遍法」：pass1 正序（左含 CJK、右无 CJK → zh=左 en=右）；
//      pass2 逆序（左无 CJK、右含 CJK → en=左 zh=右）；行内代码段豁免
//   4. 含 CJK 行无切点时：en 版先剥 CJK 括注（（…）/(…) 含中文 → 空格），
//      剥后仍含 CJK → 整行删（zh 内容）；zh 版整行保留
//   5. 零 CJK 行：缩进续行或英文散文（≥4 词）→ zh 版删除；其余两版保留
//   6. 表格行按 | 拆格逐格处理；en 版剥完括注仍含 CJK 的格 → 置空（保列结构）
//   7. 标题行：两遍切分；无切点整行保留
//   8. 切分留边时重挂列表/引用标记（- 、1. 、> ）；en 版被删 zh 行的标记转挂给后续续行
//   9. 围栏外空行折叠（删行后不留连续空段）；拿不准一律保守保留
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CJK = /[\u4e00-\u9fff]/;

// ---- CLI 参数 ----
const args = process.argv.slice(2);
const getOpt = (name) => { const i = args.indexOf(name); return i > -1 ? args[i + 1] : null; };
const LANG = (getOpt('--lang') || 'all').toLowerCase();
if (!['zh', 'en', 'all'].includes(LANG)) { console.error(`--lang 须为 zh|en|all，收到「${LANG}」`); process.exit(2); }
const OUT = path.resolve(ROOT, getOpt('--out') || 'library-data/curated');
const ONLY = (getOpt('--only') || '').split(',').map((s) => s.trim()).filter(Boolean);

// ---- 围栏状态机（CommonMark 语义）----
// 开栏：≤3 空格缩进 + 3 反引号/波浪线（可带 infostring）
// 闭栏：同字符且长度 ≥ 开栏，且行内只有栏符（可带空白）
// 栏内更短/带 infostring 的栏符行 = 内容（```` 块里的 ``` 不闭块）
function fenceStep(line, fence) {
  // 缩进放宽到任意空格：语料库模板存在深缩进围栏（列表内嵌套），按 CommonMark 4+ 空格
  // 会判成缩进代码块而被引擎当普通行删除、破坏奇偶——这里一律认作围栏行（只推不改）
  const m = /^\s*(`{3,}|~{3,})/.exec(line);
  if (!m) return { isFenceLine: false, next: fence };
  const tok = m[1], ch = tok[0], len = tok.length;
  if (!fence.open) return { isFenceLine: true, next: { open: true, ch, len } };
  if (ch === fence.ch && len >= fence.len && /^\s*(`{3,}|~{3,})\s*$/.test(line)) {
    return { isFenceLine: true, next: { open: false, ch: '', len: 0 } };
  }
  return { isFenceLine: true, next: fence }; // 栏内像围栏的内容行
}

// ---- 行内代码段（切分/剥离豁免区）----
function codeSpans(text) {
  const spans = [];
  const re = /`[^`]*`/g;
  let m;
  while ((m = re.exec(text))) spans.push([m.index, m.index + m[0].length]);
  return spans;
}
const inSpans = (spans, i) => spans.some(([a, b]) => i >= a && i < b);

// ---- 括号深度（分隔符豁免区）：() （） [] 【】 「」 『』 内的「 / 」不是中英分隔符。
// 案例：`### 3. Metro 设计 (MahApps.Metro / Elysium)` 曾被括号内斜杠误切，
// zh 截断为 `### 3. Metro 设计 (MahApps.Metro`、en 变垃圾 `Elysium)`。
// 行内代码段内的括号不计深度（`foo(` 之类不污染状态）。
const BRACKET_OPEN = new Map([['(', ')'], ['（', '）'], ['[', ']'], ['【', '】'], ['「', '」'], ['『', '』']]);
const BRACKET_CLOSE = new Set([')', '）', ']', '】', '」', '』']);
function bracketDepths(text, spans) {
  const depths = new Array(text.length).fill(0);
  let d = 0;
  for (let i = 0; i < text.length; i++) {
    if (spans && inSpans(spans, i)) { depths[i] = d; continue; }
    const ch = text[i];
    if (BRACKET_OPEN.has(ch)) { depths[i] = d; d++; }
    else if (BRACKET_CLOSE.has(ch)) { if (d > 0) d--; depths[i] = d; }
    else depths[i] = d;
  }
  return depths;
}

// ---- 两遍切分：返回 {zh, en} 或 null ----
function splitDelimited(text, spans) {
  const depths = bracketDepths(text, spans);
  const cands = [];
  for (let i = 0; i + 2 < text.length; i++) {
    if (text[i] === ' ' && text[i + 1] === '/' && text[i + 2] === ' '
      && !(spans && inSpans(spans, i)) && depths[i + 1] === 0) cands.push(i);
  }
  // pass 1 正序：左含 CJK、右无 CJK
  for (const i of cands) {
    const left = text.slice(0, i), right = text.slice(i + 3);
    if (CJK.test(left) && !CJK.test(right)) return { zh: left.trimEnd(), en: right.trimStart() };
  }
  // pass 2 逆序：左无 CJK、右含 CJK
  for (const i of cands) {
    const left = text.slice(0, i), right = text.slice(i + 3);
    if (!CJK.test(left) && CJK.test(right)) return { zh: right.trim(), en: left.trimEnd() };
  }
  return null;
}

// ---- CJK 括注剥离（en 版兜底）：含中文的（…）/(…) → 单空格，再收多空格 ----
function stripCjkParens(text, spans) {
  const tryStrip = (re) => text.replace(re, (m, ...rest) => {
    const offset = rest[rest.length - 1];
    if (typeof offset === 'number' && spans.some(([a, b]) => offset < b && offset + m.length > a)) return m;
    if (!CJK.test(m)) return m;
    return ' ';
  });
  let out = tryStrip(/（[^（）]*）/g);
  out = tryStrip(/\([^()]*\)/g);
  return out.replace(/ {2,}/g, ' ');
}

// ---- 加粗术语内切分 ----
function processBold(text, target) {
  return text.replace(/\*\*([^*]+?)\*\*/g, (whole, inner) => {
    if (!inner.includes(' / ') || !CJK.test(inner)) return whole;
    const parts = splitDelimited(inner, codeSpans(inner));
    if (!parts) return whole;
    return `**${target === 'zh' ? parts.zh : parts.en}**`;
  });
}

// ---- 标记重挂 ----
function reattachMarker(sideText, origLine) {
  const m = origLine.match(/^(\s*(?:[-*+]|\d+[.)]|>)\s+)/);
  if (m && !new RegExp('^\\s*(?:[-*+]|\\d+[.)]|>)\\s').test(sideText)) return m[1] + sideText;
  return sideText;
}

// ---- 普通行 ----
function processLine(line, target) {
  line = processBold(line, target);
  if (CJK.test(line)) {
    const parts = splitDelimited(line, codeSpans(line));
    if (parts) return reattachMarker(parts[target], line);
    if (target === 'en') {
      const stripped = stripCjkParens(line, codeSpans(line));
      return CJK.test(stripped) ? null : stripped; // 剥后仍中文 → 删（zh 内容）
    }
    return line; // zh 版整行保留
  }
  // 零 CJK 行
  if (/^\s{2,}\S/.test(line)) return target === 'zh' ? null : line; // 缩进续行
  const words = (line.match(/[a-z]+/gi) || []).length;
  if (words >= 4 && /[a-zA-Z]+ [a-zA-Z]+ [a-zA-Z]+/.test(line)) return target === 'zh' ? null : line; // 英文散文
  return line; // 短行/术语/结构行：两版保留
}

// ---- 标题行 ----
// 结构前缀分离：`### ` 标记与 `3. ` 编号属结构信息、不属任一语言侧。
// 切分内容（去标记去编号）后把标记重挂两侧、编号补给缺失一侧——
// 源 en 侧常省略编号（`### 1. 中文 / English` → en 需补回 `1. `）。
function processHeading(line, target) {
  line = processBold(line, target);
  const m = /^(\s*#{1,6}\s+)([\s\S]*)$/.exec(line);
  if (!m) return line; // 无标记（dispatch 已保证有，防御性保留）
  const marker = m[1];
  const content = m[2];
  if (!CJK.test(content)) return line; // 纯外语标题原样
  const numM = /^(\d+[.)]\s+)(.*)$/.exec(content);
  const body = numM ? numM[2] : content;
  const num = numM ? numM[1] : '';
  const parts = splitDelimited(body, codeSpans(body));
  if (parts) {
    let side = parts[target];
    if (num && !/^\d+[.)]/.test(side.trimStart())) side = num + side;
    return marker + side;
  }
  if (target === 'en') {
    const stripped = stripCjkParens(body, codeSpans(body));
    if (!CJK.test(stripped)) {
      let side = stripped;
      if (num && !/^\d/.test(side.trimStart())) side = num + side;
      return marker + side.trimEnd();
    }
  }
  return line;
}

// ---- 表格行：逐格处理 ----
function processTableRow(line, target) {
  return line.split('|').map((cell) => {
    if (!cell.trim()) return cell;
    if (!CJK.test(cell)) return cell;
    const t = processBold(cell, target);
    const parts = splitDelimited(t, codeSpans(t));
    if (parts) {
      const pad = /^\s/.test(cell) ? ' ' : '', padEnd = /\s$/.test(cell) ? ' ' : '';
      return `${pad}${parts[target]}${padEnd}`;
    }
    if (target === 'en') {
      const stripped = stripCjkParens(t, codeSpans(t));
      if (!CJK.test(stripped)) {
        const pad = /^\s/.test(cell) ? ' ' : '', padEnd = /\s$/.test(cell) ? ' ' : '';
        return `${pad}${stripped.trim()}${padEnd}`;
      }
      return ' '; // zh-only 格 → 置空保列结构
    }
    return cell; // zh 版整格保留
  }).join('|');
}

// ---- 正文抽取主函数 ----
function extractBody(body, target) {
  const out = [];
  let fence = { open: false, ch: '', len: 0 };
  let pendingMarker = null; // en 模式：被删 zh 行的列表标记，转挂给后续 en 续行
  for (const line of body.split('\n')) {
    const fs1 = fenceStep(line, fence);
    if (fs1.isFenceLine) { fence = fs1.next; pendingMarker = null; out.push(line); continue; }
    if (fence.open) { out.push(line); continue; }
    if (!line.trim()) {
      if (out.length && !out[out.length - 1].trim()) continue; // 围栏外空行折叠
      pendingMarker = null; out.push(line); continue;
    }
    let r;
    if (/^#{1,6} /.test(line)) r = processHeading(line, target);
    else if (/^\s*\|.*\|/.test(line)) r = processTableRow(line, target);
    else r = processLine(line, target);
    if (r === null) {
      if (target === 'en') {
        const mm = line.match(/^(\s*(?:\d+[.)]|[-*+]))\s+/);
        pendingMarker = mm ? mm[1].trim() : null;
      }
      continue;
    }
    // en 模式：被保留的缩进续行 + 有待转挂标记 → 提升为「标记 + 内容」
    if (target === 'en' && pendingMarker && /^\s{2,}\S/.test(line) && !/^\s*(?:\d+[.)]|[-*+])\s/.test(line)) {
      out.push(`${pendingMarker} ${line.trimStart()}`);
      pendingMarker = null;
      continue;
    }
    pendingMarker = null;
    out.push(r);
  }
  return out.join('\n');
}

// ---- 主流程 ----
const roster = JSON.parse(fs.readFileSync(path.join(ROOT, 'library-data/roster.json'), 'utf8'));
let live = roster.entries.filter((e) => !e.shadowed).map((e) => e.id);
if (ONLY.length) live = live.filter((id) => ONLY.includes(id));
if (!live.length) { console.error('无匹配条目（--only 全不在 live 清单？）'); process.exit(2); }

const langs = LANG === 'all' ? ['zh', 'en'] : [LANG];
const stats = [];
let errors = 0;

for (const lang of langs) {
  const dir = path.join(OUT, `runtime-${lang}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const id of live) {
    try {
      const p = path.join(ROOT, 'library-data/curated/enriched', `${id}.md`);
      const c = fs.readFileSync(p, 'utf8');
      const fmEnd = c.indexOf('\n---\n', 4);
      if (fmEnd < 0) throw new Error('frontmatter 未闭合');
      const head = c.slice(0, fmEnd + 5); // frontmatter 逐字节透传
      const body = c.slice(fmEnd + 5);
      const newBody = extractBody(body, lang);
      fs.writeFileSync(path.join(dir, `${id}.md`), head + newBody);
      const srcLen = body.replace(/\s/g, '').length;
      const outLen = newBody.replace(/\s/g, '').length;
      stats.push({ id, lang, srcLen, outLen, ratio: srcLen ? +(outLen / srcLen).toFixed(3) : 0 });
    } catch (e) {
      errors++;
      console.error(`✗ ${id} [${lang}]: ${e.message}`);
    }
  }
}

// ---- 汇总 ----
for (const lang of langs) {
  const ls = stats.filter((s) => s.lang === lang);
  const ratios = ls.map((s) => s.ratio).sort((a, b) => a - b);
  const n = ratios.length;
  console.log(`runtime-${lang}: ${ls.length} 份 | 字符比 min=${ratios[0]} 中位=${ratios[Math.floor(n / 2)]} max=${ratios[n - 1]} | 均值=${(ratios.reduce((a, b) => a + b, 0) / n).toFixed(3)}`);
}
console.log(errors ? `完成，但有 ${errors} 个错误` : `完成：${langs.length} 语言 × ${live.length} 份，零错误`);
process.exit(errors ? 1 : 0);
