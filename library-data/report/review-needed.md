# 待补与待复核清单

来源 roster generatedAt：2026-12-24（manual custom-sync 后）· 本文件于 2026-12-24 重生成（issue #2），替换 2026-11-30 的过期版本——当时列的「缺中文摘要 258 条」已在 0.2.0/0.3.0 全量修复，不再成立。

## 复核口径（现行）

| 检查项 | 结果 |
| --- | --- |
| live 总数 | 547 |
| live 缺中文摘要 | **0** |
| live 缺英文摘要 | **0** |
| needs_review 标记 | 0 |
| null-name 条目 | 0（采集期 skipLog 剔除 31 条，历史见 CHANGELOG 0.1.x） |
| live enriched 文件缺失 | 0（`tooling/` 门禁核验，SOP §4.1） |

## shadowed 溯源说明

361 条 shadowed 中：
- **103 条**带 `merged_into` + `dedup_phase`（0.2.0 三层去重整合，去向可查）；
- **258 条**为 0.1.2 基线自带的 shadowed（去重发生在导入前的原库，本库内无 merged_into 溯源）——非缺陷，是基线状态；如需溯源须回原库。

## 遗留（非本清单职责，另有 issue）

- custom 专家角色未入 taxonomy 受控词表 → issue #7。

## 复核方法

```sh
jq '{live_total: ([.entries[]|select(.shadowed!=true)]|length),
     live_no_zh: ([.entries[]|select(.shadowed!=true and .has_summary_zh!=true)]|length),
     live_no_en: ([.entries[]|select(.shadowed!=true and .has_summary_en!=true)]|length),
     needs_review: ([.entries[]|select(.needs_review==true)]|length)}' library-data/roster.json
```