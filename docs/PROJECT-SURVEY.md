# expert-library 项目总结

> 仓库：[github.com/matrixzb/expert-library](https://github.com/matrixzb/expert-library) · MIT · 建于 2026-12-20 · 盘点时版本 0.3.0
> 本文是 2026-12-24 会话对仓库的盘点总结（快照）。**定位（2026-12-24 更新，见 decisions/D2）**：
> 本库是 **Orca 全局公共专家库**——任何项目、任何会话需要专家都可从这里召唤，不与任何单一项目绑定。
> 快照后进展：issue #1（custom 专家入册，908 total / 547 live）与 #6（v0.3.0 release）已完成。

## 一、项目定位

**Orca 全局公共专家库**（去重整合版）：把 4 个 MIT 上游专家库中功能重复/相近的专家合并、择优、吸收各方优点，形成单一精选名册；统一集合 + 中英双语介绍 + 按职业/岗位自动分类 + 支持自建专家。

Orca 里任何项目需要某个领域的专家时，都从本库召唤（接入方式见 README「消费方式」）；content-company 等具体项目只是消费方，其「席位」可以建在本库 slug 之上，但库本身独立演进、独立维护。

## 二、核心数字（v0.3.0）

| 指标 | 值 |
| --- | --- |
| 总条目 | 900 |
| **live（可召唤）** | **539** |
| shadowed（已整合/去重） | 361 |
| 一级职业 | 21 + other（受控词表） |
| 双语 | 539 份 live 人设稿全文中英交织 |
| 仓库体积 | ~6.7 MB / 805 个文件 |

**血统**：`library/v1 @ 0.1.2`（900 total / 642 live）→ 三层去重整合 → 0.3.0 双语化收尾。

## 三、版本演进（CHANGELOG）

- **0.1.2 基线**：自 default-workspace 导入 library/v1（900 / 642 live / 258 shadowed）。
- **0.2.0（2026-12-20）三层去重整合，642 → 539 live**：
  - 机械层 31 组（同源结构性重复，正文 ≥90% 一致）；
  - 裁决层 9 组合并 + 19 对保留（跨源高置信配对逐对裁决）；
  - 语义层 20 组合并 + 6 组保留候选（全库摘要通读功能聚类）；
  - 103 条新 shadowed，保留 `merged_into` / `dedup_phase` 溯源；winner 人设末尾追加「整合视角」段；
  - 修复人设 1200 字符截断（全量重采 531 个专家）；taxonomy 重分组 68 位专家，新增游戏开发/领导力两职业。
- **0.3.0（2026-12-21）双语化 + 收尾规范化 + 运行时导出层**：
  - 539 份 live 人设稿全部转中英交织格式（中文在前、` / ` 分隔、围栏内逐行对照），分 10 波完成；
  - 全库统一交织分隔符（3403 处 / 370 份）；补译 13 处围栏外语义标题；全库命名统一；
  - roster.json 同步（570 处 title）+ 88 份 views 全量重生成；
  - 单语运行时导出层：`tooling/export-runtime.mjs`（CommonMark 围栏状态机 + 括号感知切分）与 `tooling/validate-export.mjs`（泄漏/围栏配平/标题守恒/键完整性/字符比审计），全量 539×2 语言 **FAIL 0 / WARN 0**；运行时产物 gitignored，按需再生；
  - 内容修正：土木工程师标准号 AS 1720→AS 1684、心理学家 title_en 修正等。

## 四、数据上游（NOTICE 署名，均 MIT）

| 来源 id | 上游仓库 | 条目数 |
| --- | --- | --- |
| awesome-claude-code-subagents | VoltAgent/awesome-claude-code-subagents | 161 |
| wshobson-agents | wshobson/agents | 202 |
| agency-agents | msitarzewski/agency-agents | 264 |
| agency-agents-zh | jnMetaCode/agency-agents-zh | 262 |
| bundled-core | 本库自有核心专家 | 11 |

每条 roster 条目带 `source` / `file`（上游路径）/ `sha256`（上游文件钉定哈希），可逐条溯源到上游 commit。

## 五、目录结构与关键文件

```
library-data/
  roster.json          # 名册 ★顶层是对象 {schema:"library/v1", entries[]}，jq 要写 .entries
  curated/
    enriched/          # 642 份中英交织双语人设稿（权威源，含 live+shadowed）
    custom/            # 9 份自建专家（8 网文席 + expert-selftest）★未进 roster
    overrides.json     # 分类覆写（occupation/role/weak）
    corpus/            # 采集期语料（last-zh-a/b.json）
  views/               # by-occupation（23 个）/ by-role 派生视图
  report/review-needed.md  # 采集期复核清单（2026-11-30 基线，已过时）
config/taxonomy.yml    # 两级职业-岗位分类体系（21 职业受控词表 + pathmaps）
tooling/
  export-runtime.mjs   # 双语源 → 单语运行时导出引擎
  validate-export.mjs  # 导出审计
decisions/             # 整合决策审计轨迹（mechanical/adjudication/semantic/bilingual-polish）
report/consolidation.md  # 整合报告：每组合并的 winner/被吸收方/理由
```

roster 条目关键字段：`id` / `name` / `title_zh` / `title_en` / `occupation` / `role` / `enriched`（人设稿路径）/ `shadowed` / `merged_into`（仅 shadowed 有）/ `has_summary_zh|en`。

## 六、双语机制与运行时导出

- **库本体**（`curated/enriched/`）是中英交织的双语权威源：中文在前、英文紧随（同行 ` / ` 分隔或相邻行），代码围栏内逐行对照。共享与演进都发生在这一层。
- **单语运行时版**按需构建（不入库，避免双份维护）：
  ```sh
  node tooling/export-runtime.mjs --lang all     # 生成 runtime-zh/ 与 runtime-en/
  node tooling/validate-export.mjs --lang all    # 审计
  ```
- 召唤单语专家时指向对应 runtime 目录，token 成本回到 ~1x。

## 七、消费方式

1. **DSH 插件** `dsh-expert-library`（派生自 dsh-expert-orchestrator，MIT）：「专家来源」新增一条，`kind: custom` 指本仓库 `library-data/` 路径，或 `kind: download` 指归档 tarball。工具面：`list_experts` / `summon_expert` / `summon_experts`（≤8，并发 4）/ roster。
2. **直接读取**（roster 顶层是对象）：
   ```sh
   jq '.entries | length' roster.json                          # 总条目 900
   jq '[.entries[] | select(.shadowed != true)]' roster.json  # live 名册 539
   ```

## 八、live 专家职业分布（539）

backend 133 · operations-growth 78 · data-ai 48 · infra-devops 34 · qa-testing 31 · project-management 30 · research-analysis 26 · security 21 · sales-customer 18 · documentation-writing 18 · product 16 · design-ux 16 · legal-compliance 13 · frontend 13 · mobile 12 · game-development 8 · leadership-executive 7 · finance 7 · healthcare 4 · education 3 · travel-lifestyle 1 · civil-engineering 1 · other 1

→ 头部集中在开发/运营/数据；**长尾职业（医疗、教育、土木、旅行）条目极少**，是内容缺口。

## 九、自建专家（curated/custom/，9 份）

| 文件 | 席位 |
| --- | --- |
| novel-chief-editor.md | 网文总编（唯一拍板席） |
| novel-lead-writer.md | 网文主笔 |
| novel-canon-keeper.md | 设定圣经管理员 |
| novel-continuity-checker.md | 连续性校对 |
| novel-reviewer.md | 网文审稿人 |
| novel-flavor-remover.md | 去味改写 |
| novel-ai-reader.md | AI 读者模拟组 |
| novel-operations.md | 网文运营 |
| expert-selftest.md | 自检测试 |

与 content-company 网文线席位一一对应（editor-in-chief / lead-writer / bible-keeper / continuity-editor / reviewer / de-flavor / reader-sim / production-planner）。格式为 `expert/v1` frontmatter + 中英说明 + Persona。

## 十、已发现的缺口 / 后续任务候选

1. **自建专家未进 roster**：9 份 custom 专家只有文件，`roster.json` 里没有对应条目（roster 只覆盖 5 个上游来源）——名册与文件层不同步，`list_experts` 类按 roster 索引的消费方看不见它们。→ 候选任务：把 custom 专家登记进 roster（或明确「custom 走独立通道」的口径并写进 README）。
2. **review-needed.md 过时**：「缺中文摘要 258 条」是 2026-11-30 基线的清单，0.2.0/0.3.0 已全量修复；文件未更新，易误导。→ 候选任务：重生成或标记过期。
3. **长尾职业内容缺口**：healthcare 4 / education 3 / civil-engineering 1 / travel-lifestyle 1。→ 候选任务：定向采集补齐，或明确「够用即可」不补。
4. **上游刷新管道未固化**：README 写了更新流程（重跑采集→重放 decisions→重生成 views→重导出运行时），但采集脚本不在本仓库（tooling/ 只有导出与审计）。→ 候选任务：把采集/重放脚本化入库。
5. **与 content-company 的接线**：seats/*.json 38 席目前与 expert-library 的 slug 映射未成文（SEAT-MAP.md 未覆盖网文席↔custom 专家映射）。→ 候选任务：写席位↔专家 slug 对照表，网文线 8 席先接上。
6. **发布面**：仓库 0 star / 0 fork / 0 issue，无 release tag、无归档 tarball（README 提到 `kind: download` 消费方式但没发布物）。→ 候选任务：打 tag + 建 release tarball。

## 十一、本地快照

- 本机浅克隆：`/tmp/expert-library`（2026-12-24，depth=1，main @ 0.3.0）。
- GitHub 状态：0 star / 0 fork / 0 open issues，默认分支 main，最近提交 2026-12-21。