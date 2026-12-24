#!/usr/bin/env node
// tooling/check-updates.mjs — 上游来源漂移检测（只提醒，绝不自动更新）
// 骨架版：先跑通「读来源 → 取指纹 → 比对 → 打印」，后续 edit 增量补全缓存/回退/JSON/新增对比。
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// DSH_HOME 已是 ~/.dsh 的绝对路径时不要再拼一次 .dsh
const DSH = process.env.DSH_HOME || path.join(process.env.HOME || "", ".dsh");
const SOURCES_DIR = path.join(DSH, ".agent-presets/expert-orchestrator/expert-sources");
const ROSTER = path.join(SOURCES_DIR, "merged/roster.json"); // 只 fs 读，禁止 read 大 JSON
const SOURCES_JSON = path.join(SOURCES_DIR, "sources.json");

function loadSources() {
  const r = JSON.parse(fs.readFileSync(ROSTER, "utf8"));
  const up = fs.existsSync(SOURCES_JSON)
    ? Object.fromEntries(JSON.parse(fs.readFileSync(SOURCES_JSON, "utf8")).sources.map((s) => [s.id, s.upstream || {}]))
    : {};
  return r.sources.map((s) => ({ id: s.id, version: s.version, repo: up[s.id]?.repo || null, ref: up[s.id]?.ref || null }));
}

// ---------- CLI ----------
const ARGS = new Set(process.argv.slice(2));
const FORCE = ARGS.has("--force");
const AS_JSON = ARGS.has("--json");
const WANT_DIFF = ARGS.has("--diff"); // 可选：额外 1 次 API 取上游文件树，用于「新增专家」对比
const CACHE_FILE = path.join(process.cwd(), "cache", "update-check.json");
const TTL_HOURS = 24;
const TIMEOUT_MS = 20000;

// 红线守卫：本脚本只允许写 workspace 内的 cache/，绝不写 ~/.dsh、不写 curated/enriched。
function assertSafeWrite(p) {
  const abs = path.resolve(p);
  if (!abs.startsWith(path.resolve(process.cwd(), "cache") + path.sep)) {
    throw new Error(`refused write outside cache/: ${abs}`);
  }
}

// Node 的 AbortSignal.timeout 有个实测坑：请求已经完成后定时器照样触发 abort，
// undici 把这条迟到的 abort 变成未捕获的 DOMException TimeoutError，整个进程崩掉（--force 首跑就这样死）。
// 改成显式 controller，settle 后立刻 clearTimeout，超时仍然如实报错。
async function fetchT(url, init = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(new Error(`请求超时 ${TIMEOUT_MS}ms`)), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// ---------- 指纹：优先 codeload HEAD（无限流），失败退回 GitHub API ----------
async function codeloadFingerprint(repo) {
  const url = `https://codeload.github.com/${repo}/tar.gz/HEAD`;
  const res = await fetchT(url, { method: "HEAD", redirect: "follow" });
  if (!res.ok) return { ok: false, status: res.status, url };
  const etag = res.headers.get("etag");
  const lm = res.headers.get("last-modified");
  const cl = res.headers.get("content-length");
  const fp = etag || lm || (cl ? `size:${cl}` : null);
  return { ok: !!fp, fp, method: "codeload-head", status: res.status, url };
}

// 提交号的第二来源：api.github.com 被本机 TLS 拦截 / 限流时，直接问仓库本身。
// 只读 ls-remote（不 clone、不 fetch 到本地、不写任何仓库路径），超时 ≤15s，失败返回原因、绝不抛异常。
// 调用点只在 API 失败分支里，且不做重试：每个来源每轮最多 1 次，避免重试轰炸。
function lsRemoteHead(repo, timeoutMs = 15000) {
  const t0 = Date.now();
  let r;
  try {
    r = spawnSync("git", ["ls-remote", `https://github.com/${repo}`, "HEAD"], {
      timeout: timeoutMs,
      encoding: "utf8",
      // 公开仓库不需要凭据；禁掉交互式取凭据，免得进程挂在密码询问上（挂住也算一种重试轰炸）
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    });
  } catch (err) {
    return { ok: false, reason: `spawn git 失败: ${err.message}`, ms: Date.now() - t0 };
  }
  const ms = Date.now() - t0;
  if (r.error) return { ok: false, reason: `git ls-remote 起不来: ${r.error.message}`, ms };
  if (r.status !== 0) {
    const last = String(r.stderr || "").trim().split("\n").filter(Boolean).pop();
    const why = r.signal ? `被信号 ${r.signal} 终止（超时 ${timeoutMs}ms）` : `退出码 ${r.status}`;
    return { ok: false, reason: `git ls-remote ${why}${last ? `：${last}` : ""}`, ms };
  }
  const m = /^([0-9a-f]{40})\s+HEAD$/m.exec(String(r.stdout || ""));
  if (!m) return { ok: false, reason: `git ls-remote 输出里没有 40 位 HEAD 提交号（前 80 字符：${String(r.stdout || "").trim().slice(0, 80) || "空"}）`, ms };
  return { ok: true, sha: m[1], ms };
}

async function apiJson(url) {
  let res;
  try {
    res = await fetchT(url, {
      headers: { "user-agent": "dsh-expert-library-check-updates", accept: "application/vnd.github+json" },
    });
  } catch (err) {
    // 网络/TLS 失败（本机根证书链、代理等）不能让整进程崩掉：退化成「该来源状态未知」
    const code = (err && err.cause && err.cause.code) || (err && err.code) || "";
    return { ok: false, status: 0, err: `${(err && err.name) || "Error"}: ${(err && err.message) || "fetch failed"}${code ? ` (${code})` : ""}`, url };
  }
  const remaining = res.headers.get("x-ratelimit-remaining");
  if (!res.ok) return { ok: false, status: res.status, rateRemaining: remaining, url };
  try {
    return { ok: true, data: await res.json(), rateRemaining: remaining, url };
  } catch (err) {
    return { ok: false, status: 0, err: `响应解析失败: ${err.message}`, url };
  }
}

async function apiHeadSha(repo) {
  const r = await apiJson(`https://api.github.com/repos/${repo}/commits/HEAD`);
  if (!r.ok) return r;
  const c = r.data.commit || {};
  return { ok: true, sha: r.data.sha, date: (c.committer || c.author || {}).date || null, rateRemaining: r.rateRemaining };
}

async function apiAheadBy(repo, base, head) {
  const r = await apiJson(`https://api.github.com/repos/${repo}/compare/${base}...${head}`);
  return r.ok ? { aheadBy: r.data.total_commits ?? (r.data.commits || []).length } : { aheadBy: null, status: r.status };
}

// ---------- 「新增了哪些专家」：只比对已入库集合，缺料就标 TODO ----------
function localIndex() {
  const p = path.join(process.cwd(), "library-data", "roster.json");
  if (!fs.existsSync(p)) return { ok: false, reason: "本地 library-data/roster.json 不存在（T2 尚未产出）" };
  try {
    const j = JSON.parse(fs.readFileSync(p, "utf8"));
    const list = Array.isArray(j) ? j : [...(j.core || []), ...(j.sources || []).flatMap((s) => s.files || [])];
    const names = new Set();
    for (const e of list) {
      const src = e.source || "unknown";
      const key = `${src}\t${e.file || ""}\t${e.name || e.title || ""}`;
      names.add(key);
    }
    return { ok: true, names, count: names.size };
  } catch (err) {
    return { ok: false, reason: `本地 roster.json 解析失败: ${err.message}` };
  }
}

async function upstreamIndex(repo) {
  // 默认不做（多 1 次 API/源 + 需解析 tar 包）；--diff 时才取 git tree 的文件清单
  if (!WANT_DIFF) return { ok: false, reason: "TODO：默认不取上游文件清单；加 --diff 走 git/trees API 对比" };
  const r = await apiJson(`https://api.github.com/repos/${repo}/git/trees/HEAD?recursive=1`);
  if (!r.ok) return { ok: false, reason: `git/trees API 失败 ${r.err ? r.err : `status=${r.status}`}` };
  const files = (r.data.tree || []).filter((t) => t.type === "blob" && t.path.endsWith(".md")).map((t) => t.path);
  return { ok: true, files, truncated: !!r.data.truncated };
}

// ---------- 缓存 ----------
function readCache() {
  try {
    return JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
  } catch {
    return null;
  }
}
function writeCache(payload) {
  assertSafeWrite(CACHE_FILE);
  fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
  fs.writeFileSync(CACHE_FILE, JSON.stringify(payload, null, 2) + "\n");
}
function isFresh(cache) {
  if (!cache || !cache.checkedAt) return false;
  const ageH = (Date.now() - Date.parse(cache.checkedAt)) / 3.6e6;
  return ageH >= 0 && ageH < TTL_HOURS;
}

// ---------- 单源判定 ----------
async function checkOne(s, prev, local) {
  const t0 = Date.now();
  const out = { id: s.id, repo: s.repo, localRef: s.ref, localVersion: s.version };
  if (!s.repo) {
    out.verdict = "未知";
    out.reason = "roster.json/sources.json 里没有该源的 repo 字段";
    out.ms = Date.now() - t0;
    return out;
  }
  let head = null;
  try {
    head = await apiHeadSha(s.repo);
  } catch (err) {
    // 本机有 TLS 拦截时 message 只有 "fetch failed"，证书原因在 err.cause —— 两级都要记，否则判不出是证书问题还是断网
    out.apiError = [String((err && err.message) || err), err && err.cause && err.cause.message].filter(Boolean).join(" / ");
  }
  if (head && head.ok) {
    out.headSha = head.sha;
    out.headDate = head.date;
    out.method = "api-commits-HEAD";
    out.rateRemaining = head.rateRemaining;
    const same = head.sha === s.ref || (!!s.version && head.sha.startsWith(s.version));
    out.verdict = same ? "无更新" : "有更新";
    if (!same && (head.rateRemaining === null || Number(head.rateRemaining) > 5) && s.ref) {
      const cmp = await apiAheadBy(s.repo, s.ref, head.sha);
      out.aheadBy = cmp.aheadBy;
    }
  } else {
    out.apiStatus = head ? head.status : null;
    // apiJson 现在不抛异常而是返回 {ok:false,...,err}：不把它抄进 apiError，下面的证书类自检就永远看不见 TLS 拦截
    if (head && head.err) out.apiError = String(head.err);
    // 第一退路：git ls-remote 拿真正的 HEAD 提交号（每源每轮最多 1 次，不重试）
    const lr = lsRemoteHead(s.repo);
    out.lsRemoteMs = lr.ms;
    if (lr.ok) {
      out.headSha = lr.sha;
      out.headSource = "ls-remote";
      out.method = "git-ls-remote-HEAD";
      const same = lr.sha === s.ref || (!!s.version && lr.sha.startsWith(s.version));
      out.verdict = same ? "无更新" : "有更新";
      out.reason = same
        ? "git ls-remote 的 HEAD 与本地入库 ref 一致"
        : "git ls-remote 的 HEAD 与本地入库 ref 不同（落后提交数需 GitHub compare API，本次不可用）";
    } else {
      out.lsRemoteError = lr.reason;
    }
    // 提交号仍拿不到 → 退回 codeload HEAD 指纹，与上次缓存的指纹比
    let fp = null;
    try {
      if (!out.headSha) fp = await codeloadFingerprint(s.repo);
    } catch (err) {
      out.fpError = String(err && err.message || err);
    }
    if (out.headSha) {
      // ls-remote 已拿到提交号，判定已定 —— 不再用指纹比较去覆盖它（否则「有更新」会被写回「未知」）
    } else if (fp && fp.ok) {
      out.method = fp.method;
      out.fingerprint = fp.fp;
      const before = prev && prev.fingerprint;
      if (!before) {
        out.verdict = "未知";
        out.reason = "API 不可用且本地无指纹基线，已记录基线供下次比对";
      } else {
        out.verdict = before === fp.fp ? "无更新" : "有更新";
        out.reason = before === fp.fp ? "codeload HEAD 指纹与上次一致" : "codeload HEAD 指纹变化";
      }
    } else {
      out.fpStatus = fp ? fp.status : null;
      out.verdict = "未知";
      out.reason = `网络失败（API status=${out.apiStatus ?? "n/a"}, codeload status=${fp ? fp.status : "n/a"}）`;
    }
  }
  const up = await upstreamIndex(s.repo);
  if (local.ok && up.ok) {
    const known = new Set([...local.names].filter((k) => k.startsWith(`${s.id}\t`)).map((k) => k.split("\t")[1]));
    out.newExperts = up.files.filter((f) => !known.has(f));
    out.newExpertCount = out.newExperts.length;
    if (up.truncated) out.diffNote = "上游 tree 被截断，结果可能不全";
  } else {
    out.newExperts = null;
    // 绝不假装做了 diff：清单只有 GitHub API 能给，缺了就说清楚；sha 对比结论照给
    out.diffNote = `清单需 GitHub API，本次不可用（${up.reason || local.reason}）；只给 sha 对比结论`;
    if (out.headSha && s.ref) {
      const sameSha = out.headSha === s.ref || (!!s.version && out.headSha.startsWith(s.version));
      out.diffShaVerdict = sameSha ? "一致" : "落后（提交号不同，具体落后数需 API）";
    }
  }
  out.ms = Date.now() - t0;
  out.checkedAt = new Date().toISOString();
  return out;
}

// ---------- main ----------
const srcs = loadSources();
const cache = readCache();
const prevMap = Object.fromEntries(((cache && cache.results) || []).map((r) => [r.id, r]));
const local = localIndex();

let results, fromCache = false;
if (cache && isFresh(cache) && !FORCE) {
  results = cache.results;
  fromCache = true;
} else {
  results = [];
  for (const s of srcs) results.push(await checkOne(s, prevMap[s.id], local)); // 串行：尊重 60 req/h 限流

  // 本机 TLS 拦截会让 Node 的 fetch 报 "unable to verify the first certificate"。
  // 不换传输层（仍是 fetch），只在首次自检到证书类失败时，用 --use-system-ca 信任系统钥匙串重跑一次；
  // DSH_CHECK_REEXEC 只做防循环闸门，重跑进程自己写缓存并退出（退出码由它给出）。
  // TLS 拦截的原因码常写成下划线形式（UNABLE_TO_VERIFY_LEAF_SIGNATURE），正则必须容得下，否则自检永远不触发、不会重跑
  const certBlocked = results.some((r) => /certificate|self[- ]signed|unable[- ]to[- ]verify/i.test(`${String(r.apiError || "")} ${String(r.fpError || "")}`));
  if (certBlocked && !process.env.DSH_CHECK_REEXEC) {
    console.log("检测到证书类失败：改用 --use-system-ca 重跑一次（判定逻辑不变）");
    const again = spawnSync(process.execPath, ["--use-system-ca", ...process.argv.slice(1)], {
      stdio: "inherit",
      env: { ...process.env, DSH_CHECK_REEXEC: "1" },
    });
    process.exit(again.status ?? 0);
  }

  writeCache({ schema: "update-check/v1", checkedAt: new Date().toISOString(), ttlHours: TTL_HOURS, fromCache: false, results });
}

const updated = results.filter((r) => r.verdict === "有更新").length;
const unknown = results.filter((r) => r.verdict === "未知").length;

if (AS_JSON) {
  console.log(JSON.stringify({ schema: "update-check/v1", checkedAt: (cache && cache.checkedAt) || null, fromCache, force: FORCE, localRoster: local.ok ? `ok(${local.count})` : `TODO: ${local.reason}`, summary: { total: results.length, updated, unknown }, results }, null, 2));
} else {
  console.log(`# 来源更新检测（只提醒，不自动更新）  ${fromCache ? `缓存命中（<${TTL_HOURS}h，--force 强制重查）` : "实时检查"}`);
  console.log(`# 上次检查：${(cache && cache.checkedAt) || "从未"}`);
  for (const r of results) {
    const ref = String(r.localRef || r.localVersion || "-").slice(0, 7);
    const fromFp = !r.headSha && !!r.fingerprint; // 只有 API 与 ls-remote 都拿不到提交号时，才退回 codeload HEAD 指纹
    const head = String(r.headSha || r.fingerprint || "-").slice(0, 12);
    // HEAD 从哪来必须在输出里点名：api / ls-remote / codeload-fingerprint（最后这个不是提交号）
    const headSrc = r.headSha ? (r.lsRemoteMs != null ? "ls-remote" : "api") : "codeload-fingerprint";
    console.log(`- ${r.id}  [${r.verdict}]  本地=${ref}  ${fromFp ? "上游指纹" : "上游HEAD"}=${head}（来源 ${headSrc}${fromFp ? "，非提交号" : ""}）  ${r.ms}ms`);
    if (r.aheadBy != null) console.log(`    落后提交数：${r.aheadBy}`);
    if (r.reason) console.log(`    依据：${r.reason}`);
    if (r.lsRemoteError) console.log(`    ls-remote：${r.lsRemoteError}`);
    if (r.apiError || r.fpError) console.log(`    错误：${r.apiError || r.fpError}`);
    if (r.newExperts) console.log(`    新增专家候选：${r.newExpertCount} 个 → ${r.newExperts.slice(0, 8).join(", ")}${r.newExpertCount > 8 ? " …" : ""}`);
    else {
      console.log(`    新增专家对比：TODO — ${r.diffNote || local.reason}`);
      if (r.diffShaVerdict) console.log(`    sha 对比：${r.diffShaVerdict}`);
    }
  }
  console.log(`\n合计 ${results.length} 源：有更新 ${updated}，未知 ${unknown}，无更新 ${results.length - updated - unknown}`);
  console.log("提示：更新需显式执行 collect --source <id>（本脚本不写 library-data/curated/enriched/，不写 ~/.dsh）。");
}
process.exitCode = updated > 0 ? 2 : 0;
