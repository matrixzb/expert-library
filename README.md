# expert-library-optimized · 公共专家库（优化整合版）

**Orca 全局公共专家库**：不绑定任何单一项目——Orca 里任何项目、任何会话需要某个领域的专家时，都从这里召唤合适的专家。
跨项目公共专家库：统一集合 + 中英双语介绍 + 按职业/岗位自动分类 + 可自建专家。
本仓库是**去重整合版**——把多个上游来源中功能重复/相近的专家合并、择优、吸收各方优点，形成单一精选名册。

## 当前基线

| 指标 | 值 |
| --- | --- |
| 总条目 | 908 |
| **live（可召唤）** | **547** |
| shadowed（已整合/去重） | 361 |
| 一级职业 | 21 |
| 双语 | 547 份 live 人设稿全文中英交织（title/role/正文/模板） |

血统：由 `library/v1 @ 0.1.2`（900 total / 642 live）经三层去重整合而来——
机械层（同源结构性重复）+ 裁决层（跨源高置信配对逐对裁决）+ 语义层（全库摘要通读功能聚类）。
整合明细见 [`report/consolidation.md`](report/consolidation.md)，逐条决策见 [`decisions/`](decisions/)。

## 目录结构

```
library-data/
  roster.json          # 名册（★顶层是对象 {schema, entries[]}，jq 要写 .entries）
  curated/             # enriched 人设稿（双语权威源）、custom、overrides.json、corpus、i18n
    runtime-zh/        # 单语运行时版（gitignored，按需再生）
    runtime-en/        # 单语运行时版（gitignored，按需再生）
  views/               # by-occupation / by-role 派生视图
  report/              # 采集期复核清单
config/
  taxonomy.yml         # 两级职业-岗位分类体系
tooling/
  export-runtime.mjs   # 双语源 → 单语运行时导出引擎
  validate-export.mjs  # 导出审计（泄漏/围栏/标题守恒/键完整性/字符比）
  register-custom-experts.mjs   # custom 自建专家登记进 roster（幂等）
  regenerate-views.mjs          # 从 roster 全量重生成 by-occupation / by-role 视图（check / --write）
  check-library.mjs             # 质量门禁统一入口（计数/文件/摘要/溯源/taxonomy/视图，SOP §4）
decisions/             # 整合决策（mechanical / adjudication / semantic / bilingual-polish）——审计轨迹
report/
  consolidation.md     # 整合报告：每组合并的 winner / 被吸收方 / 理由
CHANGELOG.md           # 版本历史
VERSION                # 版本号 + 统计
```

## 双语格式与运行时导出

**库本体**（`curated/enriched/`）是中英交织的双语权威源：中文在前、英文紧随
（同行 ` / ` 分隔或相邻行），代码围栏内逐行对照。共享与演进都发生在这一层。

**单语运行时版**按需构建（不入库，避免双份维护）：

```sh
node tooling/export-runtime.mjs --lang all     # 生成 runtime-zh/ 与 runtime-en/
node tooling/export-runtime.mjs --lang en      # 只生成英文运行时
node tooling/validate-export.mjs --lang all    # 审计：泄漏/围栏配平/标题守恒/字符比
```

导出引擎按 CommonMark 语义处理围栏（模板原样保留）、括号感知的分隔符切分
（`（…）`/`(…)` 内的 ` / ` 不误切）、标题标记与编号重挂；召唤单语专家时
指向对应 runtime 目录即可，token 成本回到 ~1x。格式与切分规则详见
[`decisions/bilingual-polish.md`](decisions/bilingual-polish.md)。

## 消费方式

本库是 **Orca 全局公共专家库**：任何项目、任何会话都可按下面任一方式接入，
不依赖也不绑定特定项目（content-company 只是首批消费方之一）。

**DSH 插件**：在「专家来源」里新增一条，`kind: custom` 指本仓库 `library-data/` 路径，
或 `kind: download` 指本仓库 [release](https://github.com/matrixzb/expert-library/releases) 归档 tarball。

**直接读取**（roster.json 顶层是对象，不是数组）：

```sh
jq '.entries | length' roster.json                 # 总条目
jq '[.entries[] | select(.shadowed != true)]' roster.json   # live 名册
jq '.schema' roster.json                          # "library/v1"
```

每条 entry 关键字段：`id` / `name` / `title_zh` / `title_en` / `occupation` / `role` /
`enriched`（人设稿相对路径）/ `shadowed`（是否被整合）/ `merged_into`（整合去向，仅 shadowed 有）。

## 整合方法（三层）

1. **机械层**：同一上游内跨目录重复（正文 ≥90% 一致）→ 留摘要最详实者；中英同专家 → 留中文（preferLang=zh）。
2. **裁决层**：跨源高置信配对，逐对读摘要+正文裁决「合并 / 保留」。
3. **语义层**：通读全部存活者摘要做功能聚类，抓「名字不同但功能重叠」的跨源重复。

被整合条目保留 `shadowed: true` + `merged_into` + `dedup_phase` 溯源；
winner 人设末尾追加「## 整合视角」段，列出并入的各来源专长——召唤时无需再单独调用这些来源。

## 更新

重跑采集 → 覆盖 `library-data/` → 重放 `decisions/` → 重生成 views → 重导出运行时
（`node tooling/export-runtime.mjs --lang all`）→ commit + tag（版本号在 VERSION，历史见 CHANGELOG.md）。

## 许可

MIT，详见 [LICENSE](LICENSE) 与 [NOTICE.md](NOTICE.md)（署名 4 个 MIT 上游来源）。
