# NOTICE

本公共专家库（expert-library-optimized）的名册数据聚合自以下开源上游，并在此署名。
各上游均为 **MIT License**，其版权许可允许再分发；本库在其基础上做了去重整合、中英双语策展与人设增强。

## 数据上游（roster 条目来源）

| 来源 id | 上游仓库 | 协议 | 钉定 commit | 条目数 |
| --- | --- | --- | --- | --- |
| awesome-claude-code-subagents | [VoltAgent/awesome-claude-code-subagents](https://github.com/VoltAgent/awesome-claude-code-subagents) | MIT | `a6e45c6` | 168 |
| wshobson-agents | [wshobson/agents](https://github.com/wshobson/agents) | MIT | `6bd8827` | 202 |
| agency-agents | [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) | MIT | `74c8bb7` | 269 |
| agency-agents-zh | [jnMetaCode/agency-agents-zh](https://github.com/jnMetaCode/agency-agents-zh) | MIT | `e45754c` | 263 |
| bundled-core | 本库自有核心专家 | — | — | 11 |

> 每个 roster 条目带 `source` / `file`（上游路径）/ `sha256`（上游文件钉定哈希），可逐条溯源到上游 commit。
> enriched frontmatter origin.sha256＝正文当前反映的上游文件钉定哈希：synced＝roster.sha256；kept≠roster.sha256（有意分叉标志）；物理删除的 shadowed 条目保留历史值。

## 策展增强（本库自有）

- `curated/enriched/*.md`：在上述上游人设基础上做的**中英双语增强稿**（bilingual enrichment），属本库策展成果。
- `config/taxonomy.yml`：两级职业-岗位分类体系（本库自有）。
- `curated/overrides.json` / `curated/custom/`：分类覆写与自建专家（本库自有）。
- 去重整合决策（`decisions/`、`report/consolidation.md`）：本库自有。

## 上游 MIT 许可文本

各上游仓库的 MIT 许可正文以其各自仓库 `LICENSE` 文件为准。上述 4 个上游均授予免费的
使用、复制、修改、合并、出版、分发、再许可及/或销售 copies 的权利，须保留版权 notice 与许可文本。

## 派生插件署名

消费本库的 DSH 插件 `dsh-expert-library` 派生自上游插件 **dsh-expert-orchestrator**
（MIT License, Copyright (c) 2025 mario841859784），其署名与改写明细见该插件包内 `NOTICE.md`。
本数据仓库不含插件代码。
