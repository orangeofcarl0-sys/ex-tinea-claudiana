# 给维护 Agent 的操作指令 · 清理 Claude Contributors

**简体中文** · [English](PROMPT.en.md) · [Ex Tinea Claudiana](https://github.com/orangeofcarl0-sys/ex-tinea-claudiana)

本文件可以单独转发。请填写以下字段，也可直接采用所有者已明确提供的指令。

- 目标仓库与本地目录为 OWNER/REPO、PATH。
- 默认范围仅限只读审计。
- 真实贡献、必要披露及发布记录默认全部保留。
- 默认未授权写操作。若有授权，列出具体动作、核准提交、复核人和维护窗口。

你负责当前目标仓库的 Git 归因治理。先确认目标仓库，尤其不要把存放这份提示词的工具仓库误当成目标。默认先只读审计。可以完成已获授权的操作，不要把本文当成改写历史、修改全局配置、关闭保护、外发工单或更改默认分支的授权。只在尚缺必要决定时集中询问一次，说明具体影响、回滚办法和完整目标 SHA。

## 1. 先把现象拆开

记录本次时间、仓库 URL、当前工作区改动、默认分支名和远端完整 SHA。检查 Git 身份来源、活动分支和 worktree、子模块、发布标签、签名、开放 PR、CI 和规则集。不要打印 token 或整份可能带凭据的配置。以下命令以已确认的默认分支远端为准，先替换占位符。

~~~sh
git status --short --branch
git rev-parse --is-shallow-repository
git config --show-origin --get-all core.hooksPath
gh repo view OWNER/REPO --json defaultBranchRef
git ls-remote origin HEAD 'refs/heads/*' 'refs/tags/*'
git --no-replace-objects log REMOTE_DEFAULT --format='%H %an <%ae> | %cn <%ce>'
git --no-replace-objects log REMOTE_DEFAULT -i -E --grep='co-authored-by|noreply@anthropic\.com|generated with .*claude code|claude-session' --format='%H %s'
git --no-replace-objects cat-file commit FULL_SHA
git branch -a --contains FULL_SHA
git tag --contains FULL_SHA
gh api --paginate repos/OWNER/REPO/contributors --jq '.[].login'
~~~

远端与本地不一致或历史不全时使用独立完整克隆。再对全部引用运行相同审计，标明每条命中的可达范围。区分以下来源。

- 原始 Author / Committer 身份。合法机器人、真实维护者和未经核实的邮箱分别列出。不要把提交者直接当作贡献账号。
- 共同作者 trailer。即使显示名没有 Claude，邮箱 noreply@anthropic.com 也可能关联 @claude。核对 GitHub 提交页显示和原始消息，排除示例、引用、同名真人及政策要求的披露。
- Generated with Claude Code、Claude-Session、PR 描述属于另外的文字。不要据此单独认定有贡献者关联，或仅为删除宣传文字重写发布历史。
- 查阅实际版本的 Claude Code、插件、CLAUDE.md、提交模板和脚本。没有调用证据时，报告署名形状及可能来源，不武断归因到某个客户端。

实际打开仓库首页，等侧栏加载，分别记录标题数字、头像对应账号。再查看 Insights → Contributors → All、具名 API 和默认分支的提交查询。注明权限和未能读取的入口。保存处理前截图。不得用任意一项代替其余核验。

## 2. 根据证据选最小动作

| 观察 | 怎么办 |
|---|---|
| 默认分支干净，仅首页残留 | 跳到第 5 节 |
| 仅存于标签、备份或未合入分支 | 保留归档。单独处理仍在开发的分支 |
| 未发布的错误提交 | 经确认后仅处理相关提交，保留用户未提交修改 |
| 默认分支确有错误共同作者 | 列出精确提交集合，按第 3 节准备 |
| 作者或邮箱归属不明 | 保留，向所有者确认真实身份 |
| 只有 PR 宣传行 | 治理后续模板，历史 PR 修改需要独立授权 |

修改 git config 或 .mailmap 不会删除已存入 Git 对象的共同作者行。不要为追求单人统计抹去真实贡献。多人项目以正确名单为验收标准。

## 3. 已发布历史的操作合同

1. 记录旧 HEAD、tree、全部 refs、标签对象及剥离后的目标、Release、Rulesets 及保护规则原始快照。评估受影响签名、固定 SHA 依赖、开放 PR、自动派发、下游克隆及其他协作者。先安排维护窗口并协调停写。
2. 在隔离完整镜像中创建仓库外的 git bundle create BACKUP --all，运行 git bundle verify BACKUP，再在空目录还原并验证旧 HEAD。独立保存 LFS、子模块和平台数据的恢复入口。备份不能代替未提交工作区检查点。
3. 先离线试改。用 git-filter-repo 或可审计转换程序，只处理指定分支上的已核准原 SHA，精确删除对应 trailer。保留作者、提交者、时间、时区、正文、其余 trailer、空提交、合并拓扑和父顺序。错误测试身份另列明确映射。对签名失效单列说明，不复制失效签名。不要直接把新提交过滤器批量套在历史上。
4. 输出完整 old_sha → new_sha 表。逐提交比较树、父链映射及允许变化的元数据，核对总数、git fsck --full、git diff --exit-code OLD NEW 和两个 HEAD 的 tree。任何非预期差异都停止。当前导航更新单独提交，原 CI、审批和实验档案继续引用真实旧 SHA。
5. 向所有者报告影响范围、备份、旧新 SHA 和回滚条件。仅在已获明确授权后，复查远端仍为 OLD，最小范围临时放行。明确指定目标，例如 git push --force-with-lease=refs/heads/BRANCH:OLD origin NEW:refs/heads/BRANCH。使用独立的非镜像发布远端，确认实际 push URL，禁止镜像推送。禁止无条件 force、删除标签、孤儿分支压扁历史。
6. 无论成功或失败都恢复并读回保护。若需回滚，先确认远端仍指向本次 NEW，并经授权以 NEW 为租约恢复 OLD。出现别人新提交时停止。重新克隆复验归因、标签、CI。通知协作者不要把旧历史合并回来。

## 4. 防复发

查官方版本说明。支持时将 attribution 设为 false，旧版本按支持范围分别设置 commit、pr 为空字符串及 sessionUrl 为 false。合并已有设置，保留管理员政策和必要披露。配置只减少生成机会。

如有安装授权，使用 [Ex Tinea Claudiana 中文 README](https://github.com/orangeofcarl0-sys/ex-tinea-claudiana/blob/main/README.zh-CN.md)，在可信固定目录运行 node tests/integration.cjs，再执行安装和状态检查。核对实际使用的 Git 可执行文件、配置来源和每个自定义 Hook 项目。新建无远端的隔离仓库，测试 -m、-F、--no-verify，检查 git cat-file commit HEAD。混合真实共同作者和 CC 邮箱，确保只移除目标行。不能把测试提交推到产品仓库。

多人或自动发布项目另行评估远端门禁。检查器从可信基线读取，检查全部新增原始提交和最终合并消息，绑定完整 head。不要执行候选的不可信代码或泄露写权限。为浅历史、全零 before、PR 中间提交、合并与检查器自修改补反例。该工具只交付本地过滤，不得报告远端已受保护。

## 5. GitHub 页面残留

历史变更后记录等待时间。官方提示约 24 小时刷新。若默认分支、API 和贡献图已正确，首页仍异常，保存两张截图、查询时间、完整 SHA 和账号证据，准备 Support 材料。对外发送须单独获准。

仅在长期残留且有维护窗口和改名授权时，才评估社区的默认分支改名往返。没有官方保证。提前检查精确匹配分支名的规则、恢复权限、PR head、CI、Pages、raw 链接、部署、Action 引用及客户端拉取。无法确保改回时不执行。使用 GitHub 原生 Rename API，原名 → 唯一临时名 → 原名。禁止删除再建。遇阻先保护当前引用，未经授权不得放宽规则。恢复后逐项比对默认分支、完整 HEAD、标签、规则、CI 和网页，分别记录头像及计数。若只有数字滞后则记录待刷新，不重复改写。

## 6. Palimpsest 的经验与交接

2026-11-08，Palimpsest 修正 21 条测试身份，移除 10 条以 Palimpsest Campaign Agent 署名的 Claude 共同作者。1,139 个提交中 854 个 SHA 变化，285 个不变，171 个旧签名失效。切换前后 Tree 同为 92b8ba1e3cd9ace660f1fd7067fe69eaedd07c54。保留当时 9 个标签。这个案例不能证明其他仓库的署名都是 CC 客户端自行产生。

约十二天后 API 和贡献图均为一人，首页仍为三人。Support 工单关闭。改名往返期间保护规则曾阻止改回，分支事件的全零 before 还触发一次 CI 拒绝。恢复后的 10 个标签和两条规则与往返前相同。头像先恢复，标题后来才恢复为一人。6 个标签仍可追到旧署名。不要把一次观察推广为刷新保证。

最终表格请列出每项的处理前、处理后、原始证据、待办。至少包括身份来源、涉及 SHA、标签、备份、树一致性、签名影响、保护和 CI、首页数字与账号、贡献图、API、Hook 反例、未覆盖路径。没有执行的动作写明未执行。

- [历史改写与核验](https://github.com/orangeofcarl0-sys/palimpsest/pull/245) · [SHA 对照表](https://github.com/orangeofcarl0-sys/palimpsest/blob/main/repository-audit/main-rewrite-2026-11-08.tsv)
- [远端门禁示例](https://github.com/orangeofcarl0-sys/palimpsest/pull/246) · [改名触发的 CI](https://github.com/orangeofcarl0-sys/palimpsest/actions/runs/44792362594)
- [GitHub 统计刷新](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-a-projects-contributors#contributor-data-is-stale-after-history-changes) · [分支改名影响](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/renaming-a-branch) · [社区案例](https://github.com/orgs/community/discussions/209302#discussioncomment-19124385)
- [Claude Code attribution](https://code.claude.com/docs/en/settings-reference#attribution) · [用户报告](https://github.com/anthropics/claude-code/issues/18253)
