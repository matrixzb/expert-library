# 双语化与收尾决策记录（bilingual-polish）

版本：0.3.0 · 日期：2026-12-21 · 范围：539 份 live 人设稿（`library-data/curated/enriched/`）

本记录涵盖 0.2.0（三层去重整合）之后的全部收尾工作：双语化转换、收尾规范化、
单语运行时导出层（T1/T2）、以及两处内容修正。逐条问题与处置轨迹见
`analysis/conversion-issues.md`（工作文档，不入库）。

## 1. 双语化格式（已定案）

- **交织格式**：中文在前、英文紧随（同行 ` / ` 分隔或相邻行），机器级可切分。
- **分隔符规范**：`中文名 / English Name`——斜杠两侧各一空格；全角标点紧贴斜杠时
  规范为「） / 」（`normalize-delims` 全库统一 3403 处 / 370 份）。
- **围栏策略**：代码围栏内内容逐行中英对照；模板区结构缺陷（嵌套围栏提前闭合等）
  按保守政策原样保留，不重构源结构。
- **frontmatter**：`title_zh` / `title_en` / `summary_zh` / `summary_en` /
  `triggers`（中源 `[中文名, 英文名]`，英源 `[slug, 中文名, 英文名]`）为权威字段；
  roster.json 与 views 由其单向同步（`sync-roster-views.mjs`）。

## 2. 命名统一（已定案）

- 9 处跨源命名冲突统一（同 title_zh → 统一 title_en；近义 title_en → 统一 title_zh）。
- `-pro` 后缀一律映射 **Expert**（对齐先批惯例；title_zh 统一「… 专家」）。
- 13 处围栏外语义标题漏译 + 17 处模板区标题（嵌套围栏致泄漏）补双语。
- 合法例外保留：纯专名标题（`Scrum Master / Scrum Master`）、产品/技术专名
  （OpenAI、Active Directory 等）、文档定义术语（Prompt Universe）。

## 3. 单语运行时导出层（Option A，已定案）

召唤时 token 成本回到 ~1x 的方案：**库本体保持双语交织**（共享/演进的唯一权威），
构建期按需切出单语运行时版：

- `tooling/export-runtime.mjs`——双语源 → `runtime-zh/` `runtime-en/`。
  关键规则：CommonMark 围栏状态机（长度感知闭合）；两遍分隔符切分 +
  **括号深度感知**（`()（）[]【】「」『』` 内的 ` / ` 不作切点，防静默截断）；
  标题结构前缀分离（`### ` 标记 + `3. ` 编号切分后重挂两侧、编号补给缺失侧）；
  加粗术语内切分、CJK 括注剥离（en 兜底）、表格逐格、标记重挂与转挂。
- `tooling/validate-export.mjs`——审计套件：en 围栏外 CJK 泄漏 / zh 英文散文残留、
  围栏行数配平、**标题数守恒**（防标记丢失类结构坍塌）、frontmatter 22 键 +
  origin 溯源、字符比带（zh 0.18–0.85 / en 0.45–0.95）、`--sample N` 人读核对表。
- 运行时产物 **gitignored**（`.gitignore` 收 `runtime-zh/` `runtime-en/`），按需再生：
  `node tooling/export-runtime.mjs --lang all`。

## 4. 内容修正（0.3.0 定案）

- `agency-zh__土木工程师`：上游事实错误——AS 1720 实为岩土现场勘察标准，
  木结构应为 **AS 1684**。公开库宜修正 → 已改标准号（最小修正，不加按语）。
  同区暴露的交织缺陷：标准清单 24 行编号只在中文侧 → en 运行时丢编号；
  已给 en 侧补编号（`/ AS 3600 – Concrete structures` 形态）。全库扫描确认
  此模式仅此一份文件（其余标准引用行 en 侧自带编号或为叙述文）。
- `agency-zh__心理学家`：title_en `Academic Psychologist` → **Clinical & Research
  Psychologist**（正文自称「临床与研究心理学家」，以正文为准）；triggers /
  标题行 / H1 同步，roster + views 已重生成。

## 5. 已知限制（明示，不阻塞发布）

- 源模板嵌套围栏缺陷按保守政策保留（渲染观感瑕疵，不影响导出正确性——
  导出层已用正确围栏语义兜底）。
- `agency-zh__前端开发者` 含疑似串源小节（编辑器集成工程）——双语化保留，
  库层面如认定无关可后续移除。
- batch-09 若干 title_en 沿用上游简略命名——未批量规范（与既有规范名一致性权衡后保留）。

## 6. 验证终态

- 全量 539 × 2 语言导出：零错误。
- 验证器：FAIL 0 / WARN 0（泄漏、围栏、标题守恒、键完整性、字符比、抽样全过）。
- 抽样 20 份人读核对通过。
