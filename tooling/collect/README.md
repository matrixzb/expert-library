# 采集管线（tooling/collect/）

从上游 expert-sources 合并名册再生 `library-data/` 的原始引擎。2026-12-24 从
`default-workspace/tooling/` 入库（issue #8），便于版本化与复现。

## 组成

| 文件 | 作用 |
| --- | --- |
| `collect.mjs` | 主引擎：读上游 `merged/roster.json` → 生成 `library-data/{curated/enriched, roster.json, views, report}` |
| `check-updates.mjs` | 上游漂移检测（**只提醒，绝不自动更新**）：比对各来源指纹，报告上游有无新版 |
| `lib/taxonomy.mjs` | 分类（occupation/role 归类、slug 化）——collect.mjs 依赖 |
| `lib/i18n.mjs` | 双语处理——collect.mjs 依赖 |

## 上游依赖（仓库外）

collect.mjs / check-updates.mjs 读取：

```
~/.dsh/.agent-presets/expert-orchestrator/expert-sources/
  merged/roster.json      # 合并名册（输入）
  sources.json            # 各来源 upstream repo/ref 钉定
  <4 个上游目录>/          # agency-agents / agency-agents-zh / awesome-… / wshobson-…
```

这是 expert-orchestrator 预设的本地目录，**不在本仓库内**。刷新上游 = 先更新该预设的
expert-sources（由 dsh-expert-orchestrator 插件维护），再跑本管线。

## 运行

```sh
# 从仓库根运行（collect.mjs 以 cwd 为 ROOT，输出到 ./library-data）
node tooling/collect/collect.mjs --dry-run   # 先 dry-run 看将生成什么
node tooling/collect/check-updates.mjs       # 检测上游漂移
```

## ⚠️ 重要：格式漂移警告

本管线是 **0.1.x 时代的原始引擎**，产出的是**单语** library-data。当前仓库已演进到
**0.3.0 中英双语交织格式 + custom 专家 + role 字母化**（见 CHANGELOG 与 decisions/）。

**直接对当前 `library-data/` 跑 collect.mjs 会用旧格式覆盖双语内容——不要这么做。**

要真正复现当前格式，需先把本管线升级到 0.3.0 格式（双语交织、custom 登记、role slug），
这是一项独立工作（见 issue #8 的「decisions 重放」与格式对齐部分）。在升级完成前，
本目录仅作**逻辑存档与上游漂移检测**（check-updates.mjs 可安全只读运行）。