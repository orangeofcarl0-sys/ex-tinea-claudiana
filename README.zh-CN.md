# Ex Tinea Claudiana · 摆脱 Claude 癣

[![Regression](https://github.com/orangeofcarl0-sys/ex-tinea-claudiana/actions/workflows/regression.yml/badge.svg?branch=main)](https://github.com/orangeofcarl0-sys/ex-tinea-claudiana/actions/workflows/regression.yml) · [MIT](LICENSE)

[English](README.md) · **简体中文**

清理 Claude Code 自动写入的署名，保留真实共同作者。

| 遇到的情况 | 从这里开始 |
| --- | --- |
| GitHub Contributors 已出现 Claude | [把清理 Prompt 交给 Agent](agent/PROMPT.md) · [English prompt](agent/PROMPT.en.md) |
| CC 反复给新提交加署名 | [安装本地过滤器](#安装过滤器) |
| 主线已干净，首页仍显示 Claude | [先核对 GitHub 三个入口](agent/PROMPT.md#5-github-页面残留)，避免重复改写历史 |

名字借用医学拉丁语的 *tinea*（癣），用拟造的 *Claudiana* 形容这种反复出现的尾注。

## 哪些行会消失

同一条提交里既有名叫 Claude 的真人，也有 CC 加入的署名。下面带减号的两行会被移除。

~~~diff
 fix: handle an empty reading stream

 Co-authored-by: Claude Martin <martin@example.invalid>
 Signed-off-by: Sam <sam@example.invalid>
-🤖 Generated with [Claude Code](https://claude.com/claude-code)
-Co-Authored-By: Claude Opus <noreply@anthropic.com>
~~~

过滤器按共同作者的**邮箱**识别 CC，模型名称改变也能匹配。它还清理已知的独立宣传行和 Claude-Session 链接，保留 Author 和 Committer。正文中需要展示完整署名示例时，请用 Markdown 代码围栏包住。[查看匹配规则](filter/filter.cjs)

## 已有仓库怎么处理

把[完整中文指令](agent/PROMPT.md)和下面这段话一起发给 Agent，替换目标仓库名即可。

> 请审计 OWNER/REPO，列出默认分支可达的具体提交，对照 GitHub 首页、全时段贡献图和 API，给出最小处理方案。本次只读，不发布、不改历史。

指令包含 只读审计、定点改写演练、逐提交 Python 核验脚本和回滚流程。**安装过滤器只影响后续本地提交**，不会改写历史、编辑 PR 或调整 GitHub 设置。请保留真实贡献及项目要求的 AI 使用披露。

## 安装过滤器

需要 **Node.js 20+** 和 Git。无需安装 npm 依赖，不调用模型。GitHub Actions 在 Windows、Linux、macOS 上分别使用 Node.js 20 和 24 回归。选择只有可信用户可写的固定目录，先审阅[安装程序](filter/manage.cjs)。

~~~sh
git clone https://github.com/orangeofcarl0-sys/ex-tinea-claudiana.git
cd ex-tinea-claudiana
node tests/integration.cjs
node filter/manage.cjs install
node filter/manage.cjs status
~~~

安装会向**当前用户的全局 Git 配置**添加 include，可能影响该用户的所有仓库。只想体验时，执行到 Node 测试命令即可。[隔离测试](tests/integration.cjs)使用独立配置，保留无远端的测试仓库供检查，位于 `tests/case-*`。

| 操作 | Windows | Node 入口 |
| --- | --- | --- |
| 安装或刷新 | `.\install.cmd` | `node filter/manage.cjs install` |
| 核对指定仓库 | `.\status.cmd "D:\work\app"` | `node filter/manage.cjs status "/绝对路径/项目"` |
| 兼容模式下接入自定义 Hook 仓库 | `.\attach.cmd "D:\work\app"` | `node filter/manage.cjs attach "/绝对路径/项目"` |
| 移除已登记的配置引用 | `.\uninstall.cmd` | `node filter/manage.cjs uninstall` |

**Git 2.56+** 走[原生注册](https://git-scm.com/docs/git-hook)，监听 prepare-commit-msg、commit-msg 和 applypatch-msg，保留项目 Hook 目录。

**兼容模式**通过 include 设置 core.hooksPath，[转发常用客户端 Hook](filter/dispatch.sh)。如果项目配置覆盖了全局路径，使用仓库根目录的绝对路径执行 attach，再检查 status。此操作会新增本地 include。更换 Hook 管理器后请复核。运行自定义接收 Hook 的 Git 服务器不宜使用此模式。

## 验证与维护

- 测试直接读取普通提交、`--no-verify`、`-F` 和 amend 的 Git 对象，也验证新建仓库、原 Hook 拒绝、pre-push 输入和卸载。
- 使用 `--no-verify` 时 [Git 仍执行 prepare-commit-msg](https://git-scm.com/docs/githooks#_prepare_commit_msg)。此后编辑器或其他 Hook 仍可能添加文字。直接写入对象、独立 Git 环境和远端 API 可能绕开本地过滤。status 只核验注册状态。
- 非 UTF-8、包含 NUL、异常文件类型，以及清理后只剩空白或注释的消息会被拒绝。请检查原文再提交。
- `.runtime/` 保存运行副本和卸载登记，请妥善保留。审阅源码更新后重新安装。**移动目录、清理未跟踪文件、切换模式或替换旧版前先卸载**，避免两套过滤器同时运行。

[CC 署名配置](https://code.claude.com/docs/en/settings-reference#attribution)
