# Ex Tinea Claudiana · 摆脱 Claude 癣

两件可以独立使用的工具。一个追溯 GitHub 上已经出现的 Claude 贡献者，另一个在 Git 创建提交前清理 Claude Code 自动署名。

名字借用医学拉丁语的 tinea（癣）和拟造的形容词 Claudiana，加上 ex 表示脱离。项目昵称，非医学诊断名。

## ① 给 Agent 的清理 Prompt

**[复制完整操作指令](agent/PROMPT.md)**，与目标仓库地址、授权范围一起交给 Agent。可单独发送这个文件。

> 目标仓库是 OWNER/REPO。请按附件审计 Claude Contributors。先给出主线可达的证据与最小处理方案。本次仅审计，不改历史，不调整保护，不对外发帖。

内含 Palimpsest 原案、只读命令、历史改写前的备份与复验、SHA 映射、首页缓存排查及防复发验收。默认分支干净时直接检查展示层。

## ② Git 署名过滤器

**[过滤逻辑](filter/filter.cjs)** · [安装管理](filter/manage.cjs) · [隔离测试](tests/integration.cjs)

在你信任且只有受信任用户可写的固定目录解压。需要 Node.js 20+ 和 Git，运行时没有 npm 依赖。以下命令在项目根目录执行。

~~~powershell
node tests/integration.cjs
.\install.cmd
.\status.cmd
~~~

卸载用 **uninstall.cmd**。也可以运行 node filter/manage.cjs 加 install、status、attach 或 uninstall。使用当前用户的 Git 全局配置，不影响其他系统账号。没有后台进程或模型调用。

| 输入 | 处理 |
|---|---|
| 共同作者邮箱为 noreply@anthropic.com，即使模型名变化 | 移除该行 |
| 已知 Generated with Claude Code 行、Claude-Session 链接 | 移除该行 |
| Claude Martin 使用自己的邮箱、Signed-off-by、Reviewed-by | 保留 |
| 围栏代码、引用、普通正文 | 保留。独立成行且完全匹配的示例请放进代码围栏 |
| 只剩自动署名、非 UTF-8、NUL 或非普通消息文件 | 拒绝，原文件不写回 |

### 配置与迁移

- **Git 2.56+** 通过独立 include 注册 prepare-commit-msg、commit-msg、applypatch-msg，项目 Hook 路径不变。
- **兼容模式** 在 Git 2.53 实测。通过 include 设置 core.hooksPath，转发已有常用客户端 Hook。自定义路径的仓库请运行 .\attach.cmd "F:\path to\repo"，再用 .\status.cmd "F:\path to\repo" 检查。自定义路径日后再次改动需复核。兼容模式会增加进程开销，不用于承载特殊服务端 Hook 的账号。
- **从旧版迁移** 不要同时安装两份。先保存旧版自定义仓库列表，执行旧版卸载，再装此版并逐一 attach。升级 Git 跨模式时也先卸载再装。请以平时实际使用的 Git 运行命令。
- **运行文件** 位于本目录 .runtime，包含生成脚本、配置和卸载登记。更新源码后重跑安装。移动、删除目录或清理未跟踪文件前先卸载。不要把 .runtime 提交到 Git。
- **覆盖范围** prepare-commit-msg 在常规 git commit --no-verify 仍会执行。之后编辑器、其他 Hook 仍可重新插入署名。显式禁用 Hook、直接写对象、独立 Git 环境和 GitHub API 可能绕开本地过滤。没有改写旧历史、更改 Author 或 Committer、编辑 PR、安装远端 CI 的功能。

### 复验

Windows 上使用 Git for Windows 2.53.0 和独立 MinGit 2.56.1 各跑过一轮。测试在 tests/case-* 下使用独立 Git 配置，保留无远端的测试仓库供核验。覆盖安装去重、新建仓库、普通提交、--no-verify、-F、amend、原 Hook 拒绝、pre-push 输入、真实共同作者保留与卸载。测试用 git cat-file commit 直接读取提交对象。

[Git Hooks 说明](https://git-scm.com/docs/githooks) · [原生 Hook 注册](https://git-scm.com/docs/git-hook)
