# Ex Tinea Claudiana

[![Regression](https://github.com/orangeofcarl0-sys/ex-tinea-claudiana/actions/workflows/regression.yml/badge.svg?branch=main)](https://github.com/orangeofcarl0-sys/ex-tinea-claudiana/actions/workflows/regression.yml) · [MIT](LICENSE)

**English** · [简体中文](README.zh-CN.md)

Keep Claude Code out of GitHub’s contributor list while keeping human co-authors in the commit.

| What happened? | Start here |
| --- | --- |
| Claude already appears on GitHub | [Give your agent the audit and cleanup prompt](agent/PROMPT.en.md) · [中文指令](agent/PROMPT.md) |
| Claude Code keeps adding its name | [Install the local Git filter](#install-the-filter) |
| The default branch is clean but the sidebar still shows Claude | [Check the three GitHub views](agent/PROMPT.en.md#5-check-github-after-the-change) before touching history again |

The name is a playful nod to medical Latin. *Tinea Claudiana* is our nickname for a footer that keeps coming back.

## See what changes

A commit containing both a human collaborator and an automated credit becomes:

~~~diff
 fix: handle an empty reading stream

 Co-authored-by: Claude Martin <martin@example.invalid>
 Signed-off-by: Sam <sam@example.invalid>
-🤖 Generated with [Claude Code](https://claude.com/claude-code)
-Co-Authored-By: Claude Opus <noreply@anthropic.com>
~~~

The filter matches the co-author **email**, regardless of the model name. It also removes recognized standalone Claude Code footers and Claude-Session links. It leaves author and committer headers alone. An example that exactly matches a removable line should go inside a Markdown code fence. See [the matching rules](filter/filter.cjs).

## Audit an existing repository

Send [the standalone prompt](agent/PROMPT.en.md) with a short assignment:

> Audit OWNER/REPO. Identify the exact commits reachable from the default branch. Compare the GitHub sidebar, all-time graph and API. Return the smallest safe remedy. Read only, no publishing or history changes.

The prompt includes a read-only audit, a targeted rewrite rehearsal, a Python verifier for every commit and rollback instructions. Installing this filter changes **future local commits**. It never rewrites history, edits PRs or changes GitHub settings. Keep required AI-use disclosures and legitimate credits.

## Install the filter

Use **Node.js 20+** and Git in a trusted, permanent directory. No npm dependencies or model calls. GitHub Actions runs the suite on Windows, Linux and macOS with Node.js 20 and 24. Review [the installer](filter/manage.cjs) before granting it access to your Git configuration.

~~~sh
git clone https://github.com/orangeofcarl0-sys/ex-tinea-claudiana.git
cd ex-tinea-claudiana
node tests/integration.cjs
node filter/manage.cjs install
node filter/manage.cjs status
~~~

Installation adds an include to the **current user’s global Git configuration**. It can affect every repository used by that account. For a test-only run, stop after node tests/integration.cjs. The [test suite](tests/integration.cjs) uses a separate Git configuration and leaves disposable, remote-free repositories under `tests/case-*` for inspection.

| Task | Windows | Node entry point |
| --- | --- | --- |
| Install or refresh | `.\install.cmd` | `node filter/manage.cjs install` |
| Inspect a repository | `.\status.cmd "D:\work\app"` | `node filter/manage.cjs status "/absolute/path/to/app"` |
| Attach a custom hook directory in compatibility mode | `.\attach.cmd "D:\work\app"` | `node filter/manage.cjs attach "/absolute/path/to/app"` |
| Remove registered includes | `.\uninstall.cmd` | `node filter/manage.cjs uninstall` |

**Git 2.56+** uses [native hook registration](https://git-scm.com/docs/git-hook) for prepare-commit-msg, commit-msg and applypatch-msg. Existing hook directories stay in place.

**Compatibility mode** sets core.hooksPath through an include and [forwards common client hooks](filter/dispatch.sh). If a repository overrides that path, attach its absolute root and check status again. This adds a local include. Recheck after switching hook managers. Avoid this mode on Git servers with custom receive hooks.

## Verify and maintain

- The integration test reads raw commit objects after ordinary commits, `--no-verify`, `-F` and amend. It also checks fresh repository creation, project hook rejection, pre-push input and uninstall.
- [Git still invokes prepare-commit-msg](https://git-scm.com/docs/githooks#_prepare_commit_msg) with `--no-verify`. A later editor or hook can add text again. Direct object writes, separate Git installations and remote APIs can bypass this filter. Status checks registration, not the final commit.
- The filter refuses non-UTF-8 or NUL input, unexpected file types and removal that leaves only whitespace or comments. Inspect the message before retrying.
- Keep `.runtime/` private and intact. It holds the installed copy and removal registry. Run install again after reviewing updates. **Uninstall before moving or cleaning the checkout, switching modes or replacing an older installation.** Do not stack two copies.

[Claude Code attribution settings](https://code.claude.com/docs/en/settings-reference#attribution)
