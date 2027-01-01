# 上游刷新·阶段 0 离线准备 — 核对结论与方案提案

> 生成：2027-01-01（系统时钟），worker（task_bab7ab94adf1）；任务批准链＝主人拍板 A 方案、大管家 2026-12-29 转达。输入＝12-25 漂移报告（256 行）＋主检出 roster.json（908 条：547 live / 361 shadowed）。
> 红线遵守：只读分析——未改 library-data/ 任何文件、未运行 collect.mjs、未 git commit、未联网拉上游（网络虽已恢复，阶段 0 按红线不拉）。
> 配套清单：`report/upstream-refresh-worklist.json`（13 新增＋151 变更逐条＋删除/改名映射＋钉定目标）。

## 1. 核对结论（全部通过项）

| # | 核对项 | 结论 |
| --- | --- | --- |
| 1 | 13 位新增 vs 547 live 名称冲突 | **零冲突**。13 位的中英文名与全部 live 条目（name/title_zh/title_en）精确匹配比对均不命中；13 个上游文件路径也均不在 roster 中 |
| 2 | §3.2 两位待裁决项未混入 | **未混入**。worklist 的 new_experts 恰为 §3.1 的 13 位；「嵌入式应用工程师」「surgeon-reviewer」仅登记在 excluded_from_intake.pending_ruling_3_2 |
| 3 | §3.3 三位 / §3.4 46 镜像未收录 | **未收录**。production-debugger、aeo-visibility-auditor、meeting-notes-synthesizer 与 46 个 zh 镜像均在 excluded 区登记 |
| 4 | 68 候选对账 | **闭合**。VoltAgent 11＋wshobson 1＋agency 5＋zh 51＝68：agency 5＝§3.1 #1–#5；wshobson 1＝qa 改名（非新专家）；zh 51＝#6＋§3.2 嵌入式应用工程师＋46 镜像＋#3/#4/#5 的 zh 镜像；VoltAgent 11＝§3.1 #7–#13＋surgeon-reviewer＋§3.3 三个（后四者来源仓库报告未明写，按排除法推定为 VoltAgent，见存疑 Q3） |
| 5 | 151 变更映射 | **全部命中本地 roster，一对一、无重复、无落空**：82 条映射 live 条目、69 条映射 shadowed 条目 |
| 6 | 附录表内部自洽 | 151 条每条的分类标签与行数阈值（≤6 微调 / 7–40 小幅 / >40 实质）**全部一致**；分来源计数 8/10/81/52 与 §2 总览一致；实质 39 中 agency 28、zh 8 与 §4 抽样描述一致 |
| 7 | 邻接条目存在性 | 报告用于区分「不同」的邻接条目均在库：wshobson__session-start、awesome__dx-optimizer、awesome__landing-page-copywriter、agency__reddit-community-builder、awesome__embedded-systems、agency-zh__代码审查员、awesome__debugger、awesome__error-detective（错误侦探）、agency-zh__会议纪要专家 |

## 2. 钉定目标（target_pins）

报告只记录了 HEAD 的**日期**（12-21～12-24），未记录 HEAD SHA，故四个目标全部 `pending-network`：

| 上游 | 现钉定 commit | HEAD（报告记录） | head_sha |
| --- | --- | --- | --- |
| VoltAgent/awesome-claude-code-subagents | `ca7a50b` | 2026-12-21 | pending-network |
| wshobson/agents | `4236bb9` | 2026-12-24 | pending-network |
| msitarzewski/agency-agents | `ad9264e` | 2026-12-24 | pending-network |
| jnMetaCode/agency-agents-zh | `da1542f` | 2026-12-24 | pending-network |

网络已恢复：阶段 1 开工第一步建议先取四仓库 HEAD SHA 回填本表，再拉文件。

## 3. meigen-ai-design 影子方案（不物理删除）

上游整个 meigen-ai-design 插件被移除，涉及 3 个本地条目：

| 条目 | 现状 | 提案 |
| --- | --- | --- |
| wshobson__gallery-researcher（图库研究员） | live | shadowed=true ＋ dedup_phase=adjudication（上游删除裁决）；merged_into 置空（无直接后继） |
| wshobson__image-generator（图像生成器） | live | 同上 |
| wshobson__prompt-crafter | 已 shadowed（merged_into=agency-zh__提示词工程师 / semantic） | 无需再 shadow，仅登记上游文件已删除的事实 |

- merged_into 置空的库内先例：258 条 shadowed 条目无 merged_into（多为批量去重），故不硬造合并对象；如统筹/主人指定代管条目再回填。
- enriched 文件全部保留（wshobson__gallery-researcher.md / wshobson__image-generator.md / wshobson__prompt-crafter.md），**是否物理删除待主人另行批准**（任务书边界）。
- 受影响 views（regenerate-views 后自动移出 live 视图）：by-role/data-ai__llm-applications.md、by-occupation/data-ai.md。
- 注意：两条 live 条目的 enriched frontmatter 引用 mcp__meigen__ 工具，上游插件移除后这些工具已不可用——影子化正是为此。

## 4. qa.md→qa-tester.md 改名受影响清单

- **roster 字段**：`wshobson__qa.file` 由 `plugins/ship-mate/agents/qa.md` 改为 `plugins/ship-mate/agents/qa-tester.md`；`sha256` 阶段 3 更新为新 HEAD blob 哈希（当前值指向已不存在的旧文件）。
- **enriched 文件**：`curated/enriched/wshobson__qa.md` —— 文件名不变（entry id 不变），但文件内 frontmatter 第 25 行 `file: plugins/ship-mate/agents/qa.md` 需同步改为 qa-tester.md。
- **受影响 views**：by-role/qa-testing__quality-strategy.md、by-occupation/qa-testing.md（regenerate-views 刷新）。
- 上游同时**重写了内容** → 阶段 2 需精读新版 qa-tester.md 决定 synced/kept/merged，并记入变更台账。

## 5. 存疑 / 需裁决清单（报统筹转主人）

| # | 事项 | 建议 |
| --- | --- | --- |
| Q1 | §4 正文分级计数（微调 50/小幅 62/实质 39）与附录表实际标签（51/61/39）差 1 条；附录表每条与阈值自洽 | 以附录表为准（worklist 已按此登记）；差异原因（疑为分级定稿前后各改一条）请统筹复核 |
| Q2 | 21 条变更 diff=0 行仍列为变更（全部 agency-agents-zh，标签微调） | 疑为 mode/属性变更或 compare API 分页噪声；阶段 2 拉取时逐条复核，无实义则记 kept |
| Q3 | §3.2 surgeon-reviewer 与 §3.3 三位的来源仓库报告未明写；按 68 候选对账排除法推定均为 VoltAgent | 阶段 1 拉 VoltAgent 文件树时复核归属 |
| Q4 | 新增 #3/#4/#5/#6 报告只记文件名未记目录（如 engineering-servicenow-developer-mentor.md） | worklist 按库内路径惯例推定目录并逐条标注 caveat；阶段 1 拉取时以实际树为准 |
| Q5 | 「嵌入式算法工程师」（§3.1 #6，收录）与「嵌入式应用工程师」（§3.2，待裁决不收录）名称高度相近 | 登记与台账中全程用全名，防止阶段 1 误收 |
| Q6 | meigen 影子方案 merged_into 置空（无后继）是否符合统筹预期 | 见 §3；如需指定代管条目请回填 |
| Q7 | 四上游 HEAD SHA 均未记录 | pending-network；阶段 1 开工先回填 |
| Q8 | 151 变更中 69 条映射到 shadowed 条目（其中多数 merged_into 为空） | 阶段 2 范围建议：82 条 live 映射逐条处置；69 条 shadowed 映射默认「条目已去重、无需同步」登记台账，若统筹认为需回溯合并目标再单独评估 |
| Q9 | 13 位中 5 位分类需人工（#1 电气、#2 FEA、#7 Session Historian、#8 健身应用、#12 动效导演），另 2 位 pathmap 建议需复核（#9、#13） | 阶段 1 登记前请统筹/主人定分类；worklist 已附报告建议值 |

## 6. 阶段 1–3 开工提示（非本阶段动作）

- 13 位收录按 0.3.0 双语格式（中文在前、` / ` 分隔、围栏内逐行对照），参考 curated/enriched/ 现有条目；分类按 config/taxonomy.yml；roster 登记 source/file/sha256＝新 HEAD blob。
- **禁用 tooling/collect/collect.mjs**（0.1.x 旧引擎，对双语库直接跑会覆盖）。
- 删除仅 shadow，物理删除需主人另行批准；刷新完成前每日巡检继续只读跟踪。