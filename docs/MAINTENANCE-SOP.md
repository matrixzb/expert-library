# 维护 SOP — expert-library 长期维护

> 本文件定义本库的长期维护节奏、质量门禁与发版流程。任务清单在 GitHub issues（#1–#6 起步），
> 目标树与台账在 `expert-library-ledger-memory/`（会话记忆，不入库）。

## 1. 原则

1. **知识在仓库**：名册、人设稿、分类、决策轨迹全部落库；会话记忆只是工作缓存。
2. **溯源完整**：每条 roster 条目保留 `source` / `file` / `sha256`（上游钉定），整合决策留 `decisions/` 审计轨迹。
3. **双语单层**：演进只发生在 `curated/enriched/`（中英交织权威源）；单语运行时版按需再生，永不手工改。
4. **门禁先于提交**：任何库改动必须过质量门禁（§4）才可 commit。

## 2. 常规节奏

| 频率 | 动作 |
| --- | --- |
| 每次改动 | 过 §4 质量门禁；改了什么写进 CHANGELOG |
| 每周 | 巡检：上游 4 库有无新增/重命名（看上游 releases）；跑一遍 roster 一致性检查（§4.1） |
| 每月 | 上游刷新评估：有实质新增才走 §3 更新流程；长尾职业缺口复查 |
| 每版本 | 语义化版本 + tag + release tarball（§5） |

## 3. 更新流程（上游刷新 / 内容扩充）

已脚本化的步骤（tooling/）：

```sh
node tooling/register-custom-experts.mjs   # ① custom 专家入册（幂等）
node tooling/regenerate-views.mjs --write  # ② 视图从 roster 全量重生成
node tooling/export-runtime.mjs --lang all # ③ 单语运行时导出（按需）
node tooling/validate-export.mjs --lang all# ④ 导出审计（必须 FAIL 0）
node tooling/check-library.mjs             # ⑤ 六项质量门禁（必须全过）
```

现状：上游采集引擎已入库（`tooling/collect/`，issue #8），但它是 **0.1.x 单语引擎**——
对当前双语库直接跑会用旧格式覆盖，**须先做格式对齐**（详见 `tooling/collect/README.md`）。
`tooling/collect/check-updates.mjs` 可安全只读运行（上游漂移检测，绝不自动更新）。
decisions 重放的可执行入口仍缺（上游刷新目前仍手工，见 issue #8）。

## 4. 质量门禁

**统一入口（任何库改动后必跑）**：

```sh
node tooling/check-library.mjs   # 六项门禁，任一 FAIL 则 exit 1
```

分项如下（check-library 已串联）：

### 4.1 roster 一致性

```sh
cd library-data
jq '.entries | length' roster.json                                # 总数
jq '[.entries[] | select(.shadowed!=true)] | length' roster.json # live 数
# 文件层 ↔ 名册层一致：每个非 shadowed 条目的 enriched 文件必须存在
jq -r '.entries[] | select(.shadowed!=true) | .enriched' roster.json \
  | while read f; do [ -f "$f" ] || echo "MISSING: $f"; done
# shadowed 条目必须有 merged_into 且指向一个 live 条目
jq -r '.entries[] | select(.shadowed==true) | .merged_into' roster.json | sort -u
```

### 4.2 双语导出审计

```sh
node tooling/validate-export.mjs --lang all   # 泄漏/围栏配平/标题守恒/键完整性/字符比，FAIL 0 / WARN 0
```

### 4.3 分类一致性

`config/taxonomy.yml` 的 occupation key 集合 ⊇ roster 中出现的 occupation 值；新桶须有真实条目支撑（受控词表原则）。

## 5. 发版流程

1. 更新 `VERSION`（semver：内容合并升 minor，措辞修正升 patch）。
2. `CHANGELOG.md` 写清本版动作。
3. commit → `git tag v<version>` → push。
4. `gh release create v<version>` 附归档 tarball（`git archive` 产物），供 `kind: download` 消费。

## 6. 任务与记忆管理

- 任务：GitHub issues 为准（本库 0 star 0 fork 阶段，issue 即 backlog）。
- 长期目标树：`expert-library-ledger-memory/goals/`（g1 root + g2–g6）。
- 会话记忆：`expert-library-ledger-memory/`（已 gitignore）；跨会话接手先读 `_handoff/` 最新一份。

## 7. 下游消费方

本库是 **Orca 全局公共专家库**（decisions/D2）：任何项目、任何会话都可接入，不与特定项目绑定。

- DSH 插件 `dsh-expert-library`（`kind: custom` 指本仓 `library-data/` 路径，或 `kind: download` 指 release tarball）。
- 直接读取：`jq` 查 `library-data/roster.json`（顶层是对象，用 `.entries`）。
- 具体项目建席位时，把项目侧角色映射到本库 slug（示例：content-company 席位 = 专家库 slug + 工具白名单 + 产出契约，映射表见 issue #5——它是**消费方接入示例**，不是库的职责）。