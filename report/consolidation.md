# 专家库整合报告

生成时间：2026-12-20T13:47:12.943Z
基线：library/v1 @ v0.1.2（900 total / 642 live / 258 shadowed）
优化后：**539 live** / 361 shadowed（本轮新整合 103 条）

## 三层决策统计

- 机械层（wshobson 结构性重复 + 中英残留）：31 组
- 裁决层（跨源高置信配对逐对裁决）：9 组合并 + 19 对保留
- 语义层（全库摘要通读功能聚类）：20 组合并 + 6 组保留候选

## 合并明细

### mechanical（31 组）

- **documentation-generation-api-documenter** ← api-testing-observability-api-documenter
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **framework-migration-architect-review** ← comprehensive-review-architect-review
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **api-scaffolding-backend-architect** ← backend-api-security-backend-architect、backend-development-backend-architect、data-engineering-backend-architect、database-cloud-optimization-backend-architect、multi-platform-apps-backend-architect
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **backend-api-security-backend-security-coder** ← data-validation-suite-backend-security-coder
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **cicd-automation-cloud-architect** ← cloud-infrastructure-cloud-architect、database-cloud-optimization-cloud-architect、deployment-validation-cloud-architect
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **code-documentation-code-reviewer** ← code-refactoring-code-reviewer、codebase-cleanup-code-reviewer、comprehensive-review-code-reviewer、git-pr-workflows-code-reviewer、incident-response-code-reviewer、tdd-workflows-code-reviewer
  - 理由：同专家跨插件目录重复（正文≥90%一致）+ 1 个真变体需并入
  - 整合：并入真变体视角
- **agent-orchestration-context-manager** ← context-management-context-manager
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **database-cloud-optimization-database-architect** ← database-design-database-architect
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **database-cloud-optimization-database-optimizer** ← database-migrations-database-optimizer、observability-monitoring-database-optimizer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **debugging-toolkit-debugger** ← error-debugging-debugger、error-diagnostics-debugger、incident-response-debugger、unit-testing-debugger
  - 理由：同专家跨插件目录重复（正文≥90%一致）+ 1 个真变体需并入
  - 整合：并入真变体视角
- **cicd-automation-deployment-engineer** ← cloud-infrastructure-deployment-engineer、deployment-strategies-deployment-engineer、full-stack-orchestration-deployment-engineer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **cicd-automation-devops-troubleshooter** ← distributed-debugging-devops-troubleshooter、incident-response-devops-troubleshooter
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **api-scaffolding-django-pro** ← python-development-django-pro
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **documentation-generation-docs-architect** ← code-documentation-docs-architect
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **debugging-toolkit-dx-optimizer** ← team-collaboration-dx-optimizer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **distributed-debugging-error-detective** ← error-debugging-error-detective、error-diagnostics-error-detective、incident-response-error-detective
  - 理由：同专家跨插件目录重复（正文≥90%一致）+ 1 个真变体需并入
  - 整合：并入真变体视角
- **api-scaffolding-fastapi-pro** ← python-development-fastapi-pro
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **application-performance-frontend-developer** ← frontend-mobile-development-frontend-developer、frontend-mobile-security-frontend-developer、multi-platform-apps-frontend-developer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **backend-development-graphql-architect** ← api-scaffolding-graphql-architect
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **cloud-infrastructure-kubernetes-architect** ← cicd-automation-kubernetes-architect、kubernetes-operations-kubernetes-architect
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **framework-migration-legacy-modernizer** ← code-refactoring-legacy-modernizer、dependency-management-legacy-modernizer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **frontend-mobile-development-mobile-developer** ← multi-platform-apps-mobile-developer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **cloud-infrastructure-network-engineer** ← observability-monitoring-network-engineer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **application-performance-observability-engineer** ← observability-monitoring-observability-engineer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **application-performance-performance-engineer** ← backend-development-performance-engineer、full-stack-orchestration-performance-engineer、observability-monitoring-performance-engineer、performance-testing-review-performance-engineer
  - 理由：同专家跨插件目录重复（正文≥90%一致）+ 1 个真变体需并入
  - 整合：并入真变体视角
- **full-stack-orchestration-security-auditor** ← backend-development-security-auditor、comprehensive-review-security-auditor、security-compliance-security-auditor、security-scanning-security-auditor
  - 理由：同专家跨插件目录重复（正文≥90%一致）+ 1 个真变体需并入
  - 整合：并入真变体视角
- **backend-development-tdd-orchestrator** ← tdd-workflows-tdd-orchestrator
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **cicd-automation-terraform-specialist** ← cloud-infrastructure-terraform-specialist、deployment-strategies-terraform-specialist
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **full-stack-orchestration-test-automator** ← backend-development-test-automator、codebase-cleanup-test-automator、incident-response-test-automator、performance-testing-review-test-automator、unit-testing-test-automator
  - 理由：同专家跨插件目录重复（正文≥90%一致）+ 2 个真变体需并入
  - 整合：并入真变体视角
- **documentation-generation-tutorial-engineer** ← code-documentation-tutorial-engineer
  - 理由：同专家跨插件目录重复（正文≥90%一致），留摘要最详实者
- **幕僚长（Chief of Staff）** ← Chief of Staff
  - 理由：中英同专家（id 词干一致），按 preferLang=zh 惯例留中文

### adjudication（9 组）

- **cloud-architect** ← hybrid-cloud-architect
  - 理由：都是多云基础设施架构设计；hybrid-cloud 是 cloud-architect 的子集特化（公有云+私有云+边缘互联）
  - 整合：把混合云/边缘互联、负载放置规划并入 cloud-architect 人设的专门场景段
- **database-administrator** ← database-admin
  - 理由：同为生产 DBA；database-admin 偏云数据库+自动化可靠性，是 database-administrator 的子集
  - 整合：把云数据库运维、Database-as-Code、自动化可靠性实践并入
- **debugger** ← team-debugger、debugging-toolkit-debugger
  - 理由：跨源调试专家重合；debugging-toolkit-debugger 是 wshobson 机械组 winner，team-debugger 是假设驱动团队位
  - 整合：把「复现+二分定位」「假设驱动调查（每次验证一个根因假设）」两种方法论并入 debugger 人设
- **Developer Tooling Engineer** ← tooling-engineer
  - 理由：同为开发者工具/CLI 工程师；agency 版人设更详实（内部平台、工程师日常体验）
  - 整合：把代码生成器、构建脚本、IDE 扩展、编辑器插件视角并入
- **数据库优化师** ← sql-pro
  - 理由：同为数据库性能/查询优化专家（PostgreSQL/MySQL）；数据库优化求人设更详实（EXPLAIN ANALYZE、连接池、Schema 设计）
  - 整合：把 sql-pro 的跨引擎广度（SQL Server/Oracle）与复杂查询改写视角并入
- **安全架构师** ← 云安全架构师
  - 理由：同为安全架构；安全架构师覆盖更广（威胁建模/信任边界/纵深防御），云安全架构师是其云原生特化
  - 整合：把零信任架构、IaC 流水线安全、云原生「让安全隐形」护栏视角并入安全架构师
- **mobile-app-developer** ← mobile-developer
  - 理由：同为移动开发；mobile-app-developer 覆盖原生+iOS/Android+跨平台更广，mobile-developer 偏 React Native 跨平台架构
  - 整合：把离线优先策略、React Native 架构、原生级性能补齐视角并入
- **安全工程师** ← 应用安全工程师
  - 理由：同为应用安全工程师（威胁建模/漏洞评估/安全代码审查）；安全工程师覆盖更广（含事件响应、安全架构）
  - 整合：把 AppSec 版的 SAST/DAST 流水线集成、开发者安全教育、「活在代码库里」的实战视角并入
- **implement** ← team-implementer
  - 理由：同为「按计划落地代码」；team-implementer 是并行协作变体（文件所有权边界内实现）
  - 整合：把并行协作模式（文件所有权边界、集成点协调）作为工作模式段并入 implement

### semantic（20 组）

- **微信公众号运营** ← 微信公众号管理
  - 理由：同为微信公众号运营（内容策略/社群/转化），摘要高度重合
  - 整合：并入「多格式内容与自动化工作流」视角
- **小红书运营专家** ← 小红书专家
  - 理由：同为小红书营销（种草笔记/达人合作/爆款公式）
  - 整合：并入「审美叙事制造病毒式增长」视角
- **中国电商运营专家** ← 电商运营师
  - 理由：同为淘宝/天猫/拼多多/京东全平台电商运营，摘要几乎一致
  - 整合：两者摘要高度重合，直接去重
- **招聘专家（HR 全流程）** ← 人才获取专家、招聘运营专家
  - 理由：三个招聘专家（人才获取/招聘全流程/招聘运营），摘要均为中国招聘渠道+人才评估+劳动法合规
  - 整合：合并为单一全流程招聘专家，吸收人才评估体系与劳动法合规细节
- **供应链采购策略师** ← Supply Chain Strategist
  - 理由：中英同专家（供应链管理与采购策略）
  - 整合：留中文，吸收英文版表述
- **首席财务官（CFO）** ← Chief Financial Officer
  - 理由：中英同 CFO（资本配置/资金运营/并购财务/投资者关系）
  - 整合：留中文
- **MCP 构建器** ← mcp-developer
  - 理由：同为 MCP（Model Context Protocol）服务器设计构建测试
  - 整合：并入「把智能体接到外部工具」的客户端视角
- **提示词工程师** ← Prompt 工程师、prompt-crafter
  - 理由：三个 LLM 提示词工程专家（prompt-工程师/提示词工程师/prompt-crafter），功能一致
  - 整合：合并为单一提示词工程师，吸收任务级提示词打磨与效果对比视角
- **ml-engineer** ← machine-learning-engineer
  - 理由：同为生产 ML 系统搭建（训练流水线/模型服务/重训练），摘要高度重合
  - 整合：并入推理优化与容量调度细节
- **api-documenter** ← documentation-generation-api-documenter
  - 理由：同为 API 文档（OpenAPI 规范/交互式文档/调用示例）
  - 整合：并入 OpenAPI 3.1 SDK 生成视角
- **财务分析师** ← 财务预测分析师、FP&A 分析师
  - 理由：财务分析/预测/FP&A 三者功能重合（财务建模/预测/预算/差异分析）
  - 整合：合并为财务分析师（FP&A），吸收收入预测/现金流/烧钱率/滚动预测视角
- **代码审查员** ← code-documentation-code-reviewer、review、code-review-preshipment
  - 理由：代码评审跨源重复：中文代码审查员 + wshobson 三个评审变体（静态分析/30年diff审查/上线前把关）
  - 整合：以中文代码审查员为主，并入静态分析+安全性能视角、上线前最后把关场景
- **客服响应者** ← Customer Service、customer-support
  - 理由：三个客服专家（客服响应者/Customer Service/customer-support），功能一致
  - 整合：合并为单一客服专家，吸收问题整理/复现步骤/进度跟踪视角
- **Outbound 策略师** ← Sales Outreach、sales-automator
  - 理由：外联销售重复（outbound策略师/Sales Outreach冷开发/sales-automator冷邮件自动化）
  - 整合：合并为 Outbound 策略师，吸收冷邮件个性化/跟进节奏/报价提案模板视角
- **UI 设计师** ← ui-ux-designer
  - 理由：同为 UI/UX 设计（设计系统/组件库/可访问界面）
  - 整合：并入以用户为中心的设计系统视角
- **国内网络工程师** ← China Network Engineer
  - 理由：中英同专家（华为VRP/华三Comware/锐捷RGOS 中国企业网）
  - 整合：留中文
- **移动应用开发者** ← mobile-app-developer
  - 理由：中英同功能（iOS/Android 原生+跨平台实现）；preferLang=zh 取中文winner
  - 整合：留中文，吸收英文版表述
- **documentation-engineer** ← documentation-generation-docs-architect
  - 理由：同为文档体系架构（API参考/教程/指南分层）
  - 整合：并入「通读代码库提炼架构细节」视角
- **威胁检测工程师（安全运营）** ← 威胁检测工程师（工程侧）
  - 理由：两个威胁检测工程师摘要几乎一致（SIEM规则/ATT&CK映射/威胁狩猎/告警调优）
  - 整合：合并为单一威胁检测工程师
- **B站内容策略师** ← Bilibili Content Strategist
  - 理由：中英同专家（B站内容策略）
  - 整合：留中文

## 保留候选（功能相近但细分不同，未合并）

- agency-zh__AEO-基础架构师 ⇄ agency-zh__AI-搜索可见性与-geo-策略师：AEO 偏技术基础设施、GEO 偏策略，且库内「搜索增长编排器」分别引用两者，保留细分
- agency-zh__合同审查专家 ⇄ agency-zh__法律文书审查专家：合同专项 vs 多类型法律文书，细分不同
- awesome__research-analyst ⇄ agency__research-synthesist：综合调研 vs 证据综合，侧重不同
- agency-zh__高级安全运营工程师 ⇄ agency-zh__安全工程师：提交扫描/密钥运营 vs 广义应用安全工程，保留
- wshobson seo 八件套：SEO 子任务套件（权威建设/互蚕食/审计/规划/写作/关键词/摘要/结构），刻意细分，保留
- GIS 十二件套：GIS 空间领域不同角色（分析/质检/web/三维/制图/处理/工程/科学/方案/测绘/咨询），保留

## 溯源字段说明

- 被整合条目：`shadowed: true` + `merged_into: <winner id>` + `dedup_phase: <层名>`
- winner 人设末尾追加「## 整合视角」段，列出并入的来源与视角
- 基线 258 条 shadowed 原样保留（上一轮中英同文件去重）