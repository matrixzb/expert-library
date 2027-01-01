# 上游刷新·阶段 3 处置报告（删除/改名）

- 任务：task_92fd539c19ec（worker 会话 40e86eea）· 派发 ctx_37ab390bffe0
- 依据：report/upstream-refresh-prep.md §3（影子方案）/§4（改名影响清单）；上游 HEAD wshobson=6bd88275

## 1. meigen-ai-design 影子化（不物理删除）

| id | 字段 | 前 → 后 |
| --- | --- | --- |
| wshobson__gallery-researcher | shadowed | false → true |
|  | merged_into | （无键）→ ""（置空） |
|  | dedup_phase | （无键）→ "adjudication" |
| wshobson__image-generator | 同上 | 同上 |
| wshobson__prompt-crafter | （无改动） | 已 shadowed（merged_into=agency-zh__提示词工程师 / dedup_phase=semantic）；仅在此登记上游文件已删除的事实 |

- **merged_into 置空理由**：无直接后继（prep.md §3）；库内先例 258 条 shadowed 无 merged_into（基线批量去重），不硬造合并对象。如统筹/主人指定代管条目再回填。
- file/sha256 保持不变：仍钉在被删除的上游文件路径上，作为「曾来自该文件」的历史记录。
- enriched 文件全部保留（wshobson__gallery-researcher.md / image-generator.md / prompt-crafter.md）——**物理删除待主人另行批准**。

## 2. qa.md→qa-tester.md 改名

| 位置 | 字段 | 前 → 后 |
| --- | --- | --- |
| roster wshobson__qa | file | plugins/ship-mate/agents/qa.md → plugins/ship-mate/agents/qa-tester.md |
|  | sha256 | 77948c459d48f5d81241a2898a0090a52f847f3f66908df8a90014d80548d62a → 3b543af1e3e64cb28abe2e7f33a28f7b4751847479d084c5efc719b727d9158b（新 HEAD blob，6bd88275） |
| enriched wshobson__qa.md | 文件名 | 不变（entry id 稳定，无 views id 影响） |
|  | frontmatter origin.file | 同步为 qa-tester.md |
|  | frontmatter origin.sha256 | 同步为新值 |

- **内容处置＝kept**：enriched 正文与新版 qa-tester.md 逐节一致（含新增的 ### 7. Update State；description_en 逐字相同），无需内容同步，仅改映射。
- origin.collected_at / upstream_changed_at 保持 2026-11-30 原采集值不动（本地内容与新版一致，无实质再采集）。

## 3. mcp__meigen__ 死工具引用核查

- grep 全 enriched：**仅** wshobson__gallery-researcher.md 与 wshobson__image-generator.md 两处引用——正是待 shadow 的两条 live 条目，随 shadow 一并处理；无其他条目引用。

## 4. 计数器与视图

- roster 计数器：entries_total 921（不变）/ entries_live **560→558** / entries_shadowed **361→363**。
- regenerate-views --write：127 视图全量核对，本次内容差异 **2 个文件**（与 prep.md §3 预期完全一致）：
  - by-occupation/data-ai.md：48→47 条（移出 2 条 meigen）
  - by-role/data-ai__llm-applications.md：16→15 条（移出 2 条 meigen）
  - 注：git diff 中这两个文件另含 awesome__session-historian 行，系阶段 1 收录后视图未重生成的存量滞后，本次一并对齐（非阶段 3 语义改动）。

## 5. 质量闸

- node tooling/check-library.mjs 六项全过：计数 921/558/363 实数吻合；shadowed 溯源 105 带目标＋258 基线自带；merged_into 全部指向 live（空值不触发指向校验）；23 在用职业覆盖；127 视图与 roster 派生一致。

## 6. 红线遵守

- 未 commit；未跑 collect.mjs；未动 §3.2 pending-ruling 两位；无物理删除（仅 shadow）。

## 7. 新存疑

- Q9：两条新 shadowed 的 merged_into 置空已按 prep.md 执行；若统筹/主人后续指定代管条目（如某个设计/图像类 live 条目），需回填 merged_into 并重跑视图。
- Q10：wshobson__qa 的 roster sha256 已指向新文件，但阶段 2 台账（phase2-ledger.json）将 qa.md 记在「删除 4 条」内——本报告即其改名处置的落地记录，建议阶段 4 对账时把「删除 4 条」修正为「meigen×3 删除＋qa.md 改名（内容 kept）」。
