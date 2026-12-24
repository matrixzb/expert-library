# 更新日志

本库遵循语义化版本。版本号见 [`VERSION`](VERSION)。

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
