# 更新日志

本库遵循语义化版本。版本号见 [`VERSION`](VERSION)。

## 0.5.2 — 2027-01-02

- meigen enriched 物理删除：上游 meigen-ai-design 插件已移除，3 个 shadowed 条目
  （wshobson__gallery-researcher / image-generator / prompt-crafter）的 enriched 人设稿删除、
  roster enriched 字段置 null（溯源字段 shadowed/merged_into/dedup_phase 不动）；
  主人 2027-01-02 批准（item #38，阶段 3 遗留项），git 历史可恢复。

## 0.5.1 — 2027-01-02

- origin.sha256 溯源口径修正＋文档化：synced 68 条 enriched origin.sha256 批量前移至新 HEAD 哈希（＝roster.sha256，origin==roster 恒成立）；kept 15 条保留旧值（origin≠roster 即有意分叉标志）；meigen×3 保留历史值；口径文档化于 NOTICE.md sha256 段落。

## 0.5.0 — 2027-01-02

**上游刷新收官：钉定前移＋sha256 全量对齐（13 位新专家收录、153 变更处置、meigen shadow、qa 改名）。**

- 13 位新专家收录（阶段 1，manual-curation/0.3.0）：awesome 7 / agency 5 / zh 1。
  其中 #2 fea-abaqus-engineer 经统筹再裁决 civil-engineering→backend/hardware-mechanical，
  配套 taxonomy hardware-mechanical role aliases 扩充留痕（fea/cae/simulation/abaqus/ansys/ls-dyna/有限元/高应变率，只追加不删除）。
- 153 条上游变更复核处置（阶段 2）：live 83＝synced 68 / kept 15 / merged 0；
  shadowed 70＝无需同步（已去重，23 条实质级镜像单标为优先复核清单）。
  逐条台账：[`report/upstream-refresh-phase2-ledger.json`](report/upstream-refresh-phase2-ledger.json)。
- 上游删除/改名处置（阶段 3）：meigen×3 文件删除（2 条 shadowed＋1 条存量 shadow 登记）
  ＋qa.md→qa-tester.md 改名（内容 kept，entry id 稳定）；enriched 全部保留，物理删除待主人另行批准。
  明细：[`report/upstream-refresh-phase3-report.md`](report/upstream-refresh-phase3-report.md)。
- 钉定前移（阶段 4）：四上游钉定 commit 前移至
  awesome=`a6e45c61c2c210d4beed9414711cd7b60903ee42` /
  wshobson=`6bd882757248cbe78282d8625b61fec169bf3045` /
  agency=`74c8bb7343a5d86dacb5498d866e97fd772104d0` /
  zh=`e45754cb3845693dbb10199b4ed1be945748aaef`；
  roster sha256 与新 HEAD 全量对齐（153 条更新，核验一律树对树 blob diff，弃用旧 compare 产物；
  口径＝NOTICE/SOP「sha256（上游文件钉定哈希）」，kept 条目同口径前移、其 enriched 内容有意保持旧版；
  meigen×3 因上游文件已删除，保留历史哈希作溯源记录）。
- 核验：check-library 六项全过；树对树 blob diff 与阶段 2 重算变更集双向零差（153/153）；
  153 个变更文件内容逐一 git-blob-sha1 复核与新 HEAD 树一致；未变条目抽样核验全吻合。

## 0.4.0 — 2026-12-25

**公共技能目录（轻量索引，主人拍板 v2 方案）。**

- 新增 `library-data/skills-catalog.json`：公共技能目录索引，初始 2472 条
  （DSH 市场 served catalog：skill 分类 600 条全量 + tools/workflow/dev 精选 1803 条，
  门槛 stars≥20 或 downloads≥1000；本地 home 存量 + Orca 自带技能 69 条）。
  轻量索引原则：只存链接/双语描述/分类/风险标注/版本指纹，指向上游真源，不复制技能本体。
- 新增 `tooling/build-skills-catalog.mjs`：索引生成器（确定性可重跑；`--verify` 以 gh api
  核验链接有效性、license 与可物化性——仓库内含 `skills/<x>/SKILL.md` 即可物化）。
- 条目标注制门槛（不拦截）：`recommended` = 无红线上游 capabilityRedLines 且有描述；
  `risk.level=caution` 不主动推荐；分类为 auto-keyword 粗分，triggers 待二期精修。
- 决策记录：[`decisions/skills-catalog.md`](decisions/skills-catalog.md)（主人 2026-12-25 拍板 5 条）。
- 技能目录巡检并入每日 09:00 上游日检自动化（第三巡检对象；只改索引，不动技能本体）。

## 0.3.0 — 2026-12-21

**双语化 + 收尾规范化 + 单语运行时导出层。**

- 双语化：539 份 live 人设稿全部转为中英交织格式（中文在前、` / ` 分隔），
  分 10 波完成；围栏内模板逐行对照。
- 收尾规范化①：全库统一交织分隔符（3403 处 / 370 份）。
- 收尾规范化②③：补译 13 处围栏外语义标题；全库命名统一（9 处跨源冲突、
  `-pro` → Expert、triggers 口径统一）。
- 收尾规范化④：roster.json 同步（570 处 title）+ 88 份 views 全量重生成。
- 单语运行时导出层（Option A）：`tooling/export-runtime.mjs`（构建期切分引擎，
  CommonMark 围栏状态机 + 括号感知切分 + 标题结构前缀分离）与
  `tooling/validate-export.mjs`（泄漏 / 围栏配平 / 标题守恒 / 键完整性 / 字符比审计）。
  运行时产物 gitignored，按需再生。全量 539×2 零错误，验证 FAIL 0 / WARN 0。
- 模板区标题泄漏修复：17 处标题源头双语化（嵌套围栏缺陷致 en 导出泄漏 CJK）。
- 内容修正：土木工程师 AS 1720 → AS 1684（木结构标准号）+ 标准清单 24 行 en 侧
  补编号（修复 en 运行时丢标准编号）；心理学家 title_en →
  Clinical & Research Psychologist（以正文自称为准）。
- 决策记录：[`decisions/bilingual-polish.md`](decisions/bilingual-polish.md)。

## 0.2.0 — 2026-12-20

**三层去重整合（642 → 539 live）。**

- 机械层（31 组）+ 裁决层（9 组合并）+ 语义层（20 组合并）；103 条新 shadowed，
  保留 `merged_into` / `dedup_phase` 溯源；winner 追加「整合视角」段。
- 修复人设 1200 字符截断：全量重采 531 个专家为上游完整内容。
- taxonomy 按人设内容重新分组 68 位专家，新增游戏开发 / 领导力两职业。
- 整合报告：[`report/consolidation.md`](report/consolidation.md)；
  逐条决策：[`decisions/`](decisions/)。

## 0.1.2 — 基线

- 自 default-workspace 导入 `library/v1` 基线：900 total / 642 live / 258 shadowed。
