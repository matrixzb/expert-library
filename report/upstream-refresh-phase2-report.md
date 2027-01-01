# 上游刷新·阶段 2 处置报告（153 条变更复核）

- 任务：task_664ec84371e9（worker 会话 40e86eea）· 派发 ctx_5b86066f9ee8
- 基线：旧钉定 awesome=ca7a50b / wshobson=4236bb9 / agency=ad9264e / zh=da1542f → 回填 HEAD awesome=a6e45c61 / wshobson=6bd88275 / agency=74c8bb73 / zh=e45754cb
- 台账：report/upstream-refresh-phase2-ledger.json（153 条逐条）

## 对账（vs 报告 151）

- 重算 roster 内变更＝**153**＝151 全含＋**2 条新增**：
  - agency `specialized/language-translator.md`（shadowed，微调）
  - awesome `categories/03-infrastructure/docker-expert.md`（live，微调，已处置 synced）
- 报告 21 条「零差异」zh 文件在重算 HEAD **全部有实义 diff**（0→27–123 行：9 实质/8 小幅/4 微调）。C1 证实：上游 12-24→12-30 持续前进＋旧 compare 截断；Q2 结论修正为**非噪声**，按重算分级处置。
- roster 内新增 13 条全部为阶段 1 已收录；删除 4 条（meigen×3＋qa.md）＝阶段 3 范围。
- roster 外变更不处置：awesome 14 / wshobson 458 / agency 36 / zh 32。
- 完整性：153 对双版本文件（306）拉取零失败；153 个 pin 文件 sha256 与 roster 记录零不匹配。

## 处置统计

- **live 83**：synced 68 / kept 15（分级：微调 25 / 小幅 33 / 实质 25）
- **shadowed 70**：无需同步（已去重）——权威内容由 live 条目承载；其中 **23 条实质级已单标**（tier=实质），若去重关系变化需优先复核。
- enriched 定点更新 **68 个文件**（0.3.0 双语格式保持：标题行「中文 / English」、代码块可上游原样＋双语注解）。
- merged 0（本批未出现需要合并双方内容的处置；全部落入 synced/kept/无需同步）。

## 实质级 synced 摘要（live 25 条中的重点）

- wshobson policy-enforcer / receipt-verifier / review-policy-author：protect-mcp 新求值模型（MCP::Tool::call＋context.input＋principal 恒 unknown）全量吸收，示例策略/回执 JSONL 格式/审批注解重写。
- agency pdf-engine：sanitize 根节点、页面几何校验、浏览器池 Condition 排空回收、pdfa.save 校验闸。
- agency payments-billing：webhook 持久 inbox（accept/claim/complete）重写。
- agency database-reliability：迁移叙事「零阻塞」→「锁预算」（7 步短事务＋lock_timeout）。
- zh 智能搜索优化师：WebMCP 规范大修（W3C WebML CG 提案、toolname/tooldescription、document.modelContext.registerTool()）。
- zh 威胁情报分析师：STIX 字面量转义＋属性路径映射（防注入）。
- zh 模型 QA：PSI 基线分位点＋尾部分箱＋输入校验。
- 其余见 phase2-ledger.json 逐条 reason。

## kept 摘要（15 条）

均为「enriched 未镜像上游变更点」或「上游变更属仓库结构/格式而 enriched 结构独立」：description 引号×7、bash-pro/focus-music/master-plan 未镜像、威胁检测/工作流架构师/安全工程师/法国咨询/salesforce 结构或元数据变更。逐条 reason 见台账 JSON。

## 红线遵守

未 commit；未运行 collect.mjs；未触碰 §3.2 pending-ruling 项；roster 未修改（阶段 2 不登记新专家）。

## 存疑（供统筹）

- C5（新）：zh 仓 48 条 live 中 21 条为「旧报告零差异→重算实义变更」，说明旧报告 compare 基线截断问题影响面大于阶段 1 估计——阶段 4 若再刷新，建议直接以树对树 blob diff 为准，弃用旧 compare 产物。
- C6（新）：shadowed 23 条实质级镜像已单标；当前去重策略下无需同步，但若未来 live/shadowed 关系调整，这 23 条应列为优先复核清单。
