# 公共技能目录（skills-catalog）决策记录

## 背景与拍板

2026-12-25 大管家转达主人对「公共技能仓库」的立项与方向修正（v1「自建技能仓库」否决，改 v2「轻量索引 + DSH 原生插件库映射」），当日主人对 v2 方案 5 条全部拍板通过：

1. 索引并入 expert-library（`library-data/skills-catalog.json`），不新建仓库；
2. 首批范围 = DSH 市场 served catalog 的 skill 分类全量（600 条）＋ 统筹圈定的 tools/workflow/dev 精选（门槛：stars ≥ 20 或 downloads ≥ 1000）；
3. 物化落点 `~/.agents/skills`（Orca 共享目录）确认；拉取只写文件、不执行上游 install 命令；
4. 升级策略 = 报升级候选等确认，不自动跟随；
5. 二期顺序 = 先小规模验证（拉 3 个技能验证 Orca 各 bot 可见 + hermes 挂载）再铺量；二期涉及系统目录操作，动工前另行报主人批准，派基础资源维护统筹的工人执行。

## 定位

技能与专家是两类能力资产（专家=谁来干，技能=用什么工具怎么干），统一由专家库统筹治理，派工时一次挑齐。

**轻量索引原则**：只存链接 + 双语描述 + 分类 + 触发词 + 风险标注 + 版本指纹，指向上游真源；**不复制技能本体**（技能迭代快、新技能量大，全量复制是重资产——主人核心意见）。

## 落地

- `library-data/skills-catalog.json`：初始索引 2472 条 = dsh-market 2403（skill 分类 600 全量 + tools/workflow/dev 精选 1803）+ 非 dsh 保留 69（本地 home 存量与 Orca 自带，跨源同名让位 dsh）。
- `tooling/build-skills-catalog.mjs`：索引生成器（确定性、可重跑；`--verify` 用 gh api 核验链接有效性 / license / 可物化性）。
- 分类为 auto-keyword 粗分（triggers_pending，二期精修）；风险标注制不拦截：`risk.level=caution`（上游 capabilityRedLines 非空）不主动推荐。

## 巡检合并

技能目录巡检并入每日 09:00「上游日检」自动化（第三巡检对象）：served catalog 版本变化 → 重生成索引 + 核验 + diff 报告；只改索引，绝不动技能本体。

## 上游依赖

- DSH 市场 served catalog：`~/.dsh/dsh-market/catalog-served/v1/`（awesome-dsh-plugin，源头 github.com/awesome-dsh-plugin/awesome-dsh-plugin，MIT 社区目录）；
- 本地 home：`~/.hermes/skills`、`~/.agents/skills`；
- Orca 自带技能（`orca skills list --json`）。

## 口径修正（2026-12-25，主人澄清）

主人澄清真实意图：技能按**项目能力需要按需安装**，**项目结束即释放**；不永久常驻共享目录，不一次性普遍装在全部 bot/agent 上。原「全铺」路线（批 2–5）取消。铺量批 1 健康闸实测佐证：20 仓产出 168 子技能（8.4/仓），全铺将达千级，每 bot 会话每回合背全量技能描述，上下文代价不可接受。

新 SOP：
1. 索引层（skills-catalog.json）全量保留，作为唯一挑选入口（零上下文代价）；
2. 派工时统筹按项目能力要求从索引挑选技能，写入任务书；
3. 工人把选中技能装到**项目本地 `.agents/skills/`**（2026-12-25 基础资源维护统筹验证定稿：DSH 技能根优先级 项目 .dsh/skills(100) > 项目 .agents/skills(200) > customSkillDirs(300) > ~/.dsh/skills(400) > ~/.agents/skills(500，共享) > bundled(600)，项目根＝最近 .git 祖先；注意 `orca skills install --local` 只装 Orca 自带技能，任意 GitHub 技能需手工把目录放进 <项目>/.agents/skills/<name>/）；per-bot 目录方案（~/.orca/bots/<bot>/skills）经验证非 DSH 默认加载路径，不采用；
4. 共享目录 `~/.agents/skills` 只保留原有 16 个技能，不再新增；
5. 项目结束释放项目作用域技能：删 <项目>/.agents/skills/<name>/ 即可单删，或直接删项目/worktree 整体释放；无需动 hermes 或共享目录。
6. 旧口径物化的 171 个（批 1 的 168＋二期验证 3 个）释放，恢复项目前状态；释放清单（repo@commit＋sha256）登记索引，保证可按需重取（可逆）。

释放执行记录（2026-12-25）：171 个已移除（涉及 23 个索引条目：批 1 的 20 仓＋二期 3 条），`~/.agents/skills` 恢复原有 16 个（磁盘 50M→220K，orca skills installed 65→62＝基线 65−二期 3）；tar 备份 `~/infrastructure/技能目录铺量/evidence/release/backup-171.tar.gz`（19.7MB）＋ `release-manifest.json`（171 条 name/path/repo/commit/sha256/batch，sha256 从备份重算核对零差异），全部可逆、可按 commit 从上游重取。

superpowers 分叉暂裁（随释放一并生效）：LayneChai/superpowers-dsh（179★）与 Wenaixi/dsh-superpower（37★）为同套件分叉，若日后按需安装以 LayneChai 版为准；dispatching-parallel-agents 以 Aegis（1470★）版为准。