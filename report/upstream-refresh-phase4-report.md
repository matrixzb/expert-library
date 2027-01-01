# 上游刷新·阶段 4 报告（钉定前移＋统一提交）

- 任务：task_a78c11cbf217（worker 会话 40e86eea）· 派发 ctx_c655c40d29df
- commit：890f8ba67c6d83aea13a7c2559de33367b93d2f0（114 files，+8303/−1081）
- push：fa83fa0..890f8ba → origin/main（快进，干净；仅推 origin，未动其他远端）

## 1. 钉定前移（NOTICE.md）

| 来源 | 旧钉定 | 新钉定 | 条目数 |
| --- | --- | --- | --- |
| awesome-claude-code-subagents | ca7a50b | a6e45c6（a6e45c61c2c210d4beed9414711cd7b60903ee42） | 161→168 |
| wshobson-agents | 4236bb9 | 6bd8827（6bd882757248cbe78282d8625b61fec169bf3045） | 202（不变） |
| agency-agents | ad9264e | 74c8bb7（74c8bb7343a5d86dacb5498d866e97fd772104d0） | 264→269 |
| agency-agents-zh | da1542f | e45754c（e45754cb3845693dbb10199b4ed1be945748aaef） | 262→263 |

条目数同步为当前 roster 实数（表内原值为 0.1.2 时代存量；bundled-core 11 不变，custom 8 无表行、见 NOTICE 策展增强节）。

## 2. roster sha256 全量对齐（核验＝树对树 blob diff，C5）

方法：4 源×2 ref（旧钉定→新 HEAD）共 8 棵完整树（recursive，零截断）；路径→blob-sha1 映射做树对树 diff，与 roster 902 上游条目交叉分类：

| 分类 | 条数 | 处置 |
| --- | --- | --- |
| 未变（双树同 blob） | 732 | sha256 已对齐（抽样 20/20 拉取核验吻合＋阶段 2 已证 153 pin 与旧钉定一致） |
| 变更 | 153 | sha256 全部前移至新 HEAD（更新前逐一以 git-blob-sha1 重算 .head 内容＝新树 blob sha1，内容完整性证明） |
| 仅新树有 | 14 | 阶段 1 新专家 13＋wshobson__qa（qa-tester.md）；逐一拉取核验 sha256 全吻合，无需更新 |
| 上游已删 | 3 | meigen×3；保留历史哈希作溯源记录（阶段 3 已批口径） |

交叉验证：变更∩roster（153）与阶段 2 recomputed.json（153 键）双向零差——新树 diff 独立复现阶段 2 集合。

**sha256 口径**（kept 条目如何处理）：roster sha256＝上游文件钉定哈希，依据 NOTICE「sha256（上游文件钉定哈希），可逐条溯源到上游 commit」与 MAINTENANCE-SOP「sha256（上游钉定）」——钉定跟上游走，故 **kept 15 条同口径前移至新 HEAD**；kept 的语义是「enriched 有意不等于上游」，该状态记于阶段 2 台账（disposition=kept＋reason）与 enriched 正文本身，不体现为冻结 pin。meigen×3 为例外（文件在新 HEAD 不存在，物理上无法前移，保留历史哈希）。

## 3. 版本物化

- VERSION：library_version 0.4.0→0.5.0；built→2027-01-02；entries 908/547/361→921/558/363（baseline/consolidation/bilingual 历史块不动）。
- CHANGELOG：增 0.5.0 条目（13 新专家＋#2 FEA 再裁决与 aliases 扩充留痕／153 处置／meigen shadow＋qa 改名按 Q10 措辞／钉定前移与 sha256 口径／核验方法）。
- 对账措辞（Q10）：「meigen×3 文件删除（2 条 shadowed＋1 条存量 shadow 登记）＋qa.md→qa-tester.md 改名（内容 kept）」已入 CHANGELOG。

## 4. 质量闸与最终计数

- check-library 六项全过（计数 921/558/363 实数吻合；溯源 105 带目标＋258 基线；视图一致）。
- 最终计数：921 total / 558 live / 363 shadowed；per-source：awesome 168 / wshobson 202 / agency 269 / zh 263 / bundled-core 11 / custom 8。

## 5. 异常与观察（不阻塞，供统筹裁量）

1. **enriched frontmatter origin.sha256 口径无文档明文**：68 条 synced 的 origin.sha256 仍＝旧钉定哈希（阶段 2 只重写正文未动 origin 块），与其正文已反映新 HEAD 存在溯源错位；15 条 kept 的 origin＝旧值（与 kept 语义一致，enriched 仍基于旧版）。本次未擅动（「口径不明列出报裁」）；若裁「origin.sha256＝正文派生版本」，synced 68 条需批量前移，kept 保持。
2. 70 条变更 shadowed 中 6 条 roster enriched 字段非 null 且文件在盘（collect.mjs 语义 shadowed 应 enriched:null）——存量状态，阶段 1–4 均未触碰，本次不动。
3. wshobson 上游旧→新删除 59 文件中含 meigen 插件 9 文件（roster 仅收 3）；其余 56 文件未被本库收录，无影响。

## 6. 红线遵守

- 未跑 collect.mjs；未动 §3.2 两位；无物理删除（meigen×3 enriched 保留）；未改 enriched 以外数据格式（roster/NOTICE/VERSION/CHANGELOG 均为值更新，结构不动）。
