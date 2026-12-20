# expert-library-optimized · 公共专家库（优化整合版）

跨项目公共专家库：统一集合 + 中英双语介绍 + 按职业/岗位自动分类 + 可自建专家。
本仓库是**去重整合版**——把多个上游来源中功能重复/相近的专家合并、择优、吸收各方优点，形成单一精选名册。

## 当前基线

| 指标 | 值 |
| --- | --- |
| 总条目 | 900 |
| **live（可召唤）** | **539** |
| shadowed（已整合/去重） | 361 |
| 一级职业 | 21 |
| 双语 | live 条目 title/role 中英文齐全 |

血统：由 `library/v1 @ 0.1.2`（900 total / 642 live）经三层去重整合而来——
机械层（同源结构性重复）+ 裁决层（跨源高置信配对逐对裁决）+ 语义层（全库摘要通读功能聚类）。
整合明细见 [`report/consolidation.md`](report/consolidation.md)，逐条决策见 [`decisions/`](decisions/)。

## 目录结构

```
library-data/
  roster.json          # 名册（★顶层是对象 {schema, entries[]}，jq 要写 .entries）
  curated/             # enriched 人设稿、custom、overrides.json、corpus、i18n
  views/               # by-occupation / by-role 派生视图
  report/              # 采集期复核清单
config/
  taxonomy.yml         # 两级职业-岗位分类体系
decisions/             # 整合决策（mechanical / adjudication / semantic）——审计轨迹
report/
  consolidation.md     # 整合报告：每组合并的 winner / 被吸收方 / 理由
VERSION                # 版本号 + 统计
```

## 消费方式

**DSH 插件**：在「专家来源」里新增一条，`kind: custom` 指本仓库 `library-data/` 路径，
或 `kind: download` 指本仓库归档 tarball。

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

重跑采集 → 覆盖 `library-data/` → 重放 `decisions/` → 重生成 views → commit + tag（版本号在 VERSION）。

## 许可

MIT，详见 [LICENSE](LICENSE) 与 [NOTICE.md](NOTICE.md)（署名 4 个 MIT 上游来源）。
