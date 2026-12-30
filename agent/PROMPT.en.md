# Agent instructions · Audit and remove unintended Claude attribution

**English** · [简体中文](PROMPT.md) · [Ex Tinea Claudiana](https://github.com/orangeofcarl0-sys/ex-tinea-claudiana)

Copy this file as a standalone assignment. Fill in the fields below or take them from the operator’s explicit instructions.

- Target repository and local path: OWNER/REPO, PATH
- Scope: read-only audit by default
- Protected credits, required disclosures and releases: preserve all unless explicitly agreed otherwise
- Allowed changes, approved commits, review contact and maintenance window: none by default

Work on the target repository. Never assume the repository containing these instructions is the target. If the target is ambiguous, clarify before acting. This document grants no permission to rewrite published history, change global settings, weaken protection, contact support, publish content or rename branches. Complete all authorized checks first. Bundle any remaining decisions with exact refs, risks and rollback steps.

## 1. Establish where the attribution came from

Record the time, GitHub URL, default branch and full remote SHA. Note local changes, worktrees, releases, signatures, open PRs, CI, rulesets, submodules and hooks. Do not expose credentials, unredacted remote URLs or full configurations. Replace placeholders below. Verify the local ref matches the remote before relying on it. Use an isolated full clone for missing or shallow history.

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

Repeat the history searches with --all in place of REMOTE_DEFAULT. Track reachability separately for branches, release tags and backup refs. For each match distinguish:

- Raw author and committer headers, legitimate bots, real collaborators and unverified identities. A committer alone does not establish contributor attribution.
- Actual co-author trailers. Even a custom display name with noreply@anthropic.com can map to @claude. Compare the raw message with GitHub’s commit page. Exclude quoted examples, real people and required disclosure.
- Generated-with lines, Claude-Session links and PR descriptions. These alone do not establish a contributor association. Do not rewrite releases solely for branding.
- Possible sources including the installed Claude Code version, plugins, CLAUDE.md, templates and scripts. Do not claim a particular client wrote a line without evidence.

Open the rendered repository sidebar and record the count and actual logins separately. Compare Insights → Contributors → All, the named contributors API and per-user commit queries on the default branch. Save before screenshots or note inaccessible views. Never infer one view from another.

## 2. Choose the smallest remedy

| Finding | Action |
| --- | --- |
| Clean default branch, stale sidebar | Go to section 5 |
| Only archived tags or backup refs | Preserve them. Treat active topic branches separately |
| Unpublished mistakes | With approval, repair just those commits and protect uncommitted work |
| Wrong trailers on the published default branch | Enumerate exact affected commits and prepare section 3 |
| Unclear ownership | Preserve attribution and ask the maintainer |
| PR footer only | Fix future templates. Editing past PRs requires separate approval |

Changing git config or mailmap does not erase trailers from stored objects. Success means correct attribution, even when several humans remain.

## 3. Published history requires a separate decision

1. Snapshot HEAD, tree, refs, tag objects and peeled targets, releases, rulesets and protection. Identify signature loss, pinned dependencies, downstream clones, open PRs and active writers. Coordinate a quiet window.
2. In a full isolated mirror, create a backup outside the repository with git bundle create BACKUP --all. Run git bundle verify BACKUP and restore to an empty directory to check the old HEAD. Handle LFS, submodules, platform metadata and working copies separately.
3. Rehearse offline. Use git-filter-repo or an auditable transformation restricted to the approved original SHAs and branch. Delete only confirmed trailers. Preserve legitimate identities, dates, time zones, remaining messages, empty commits and ordered merge parents. Require explicit identity mappings for incorrect test authors. Record invalidated signatures and do not copy them. Never bulk-apply the new-commit cleaner to history.
4. Produce a full old-to-new SHA map. Compare every tree and mapped parent list, metadata and message differences. Check counts, git fsck --full, git diff --exit-code OLD NEW and both HEAD trees. Stop on unexpected differences. Update current navigation separately and preserve original identifiers in build logs, approvals and experiments.
5. Present scope, backup, old and new full SHAs and rollback conditions. Only after approval, recheck the remote still equals OLD. Use a dedicated non-mirror publishing remote with a verified URL. A conditional update takes the form git push --force-with-lease=refs/heads/BRANCH:OLD origin NEW:refs/heads/BRANCH. Replace placeholders. No unconditional force, mirror push, tag deletion or history squashing.
6. Restore and read back protection even on failure. Roll back only with authorization and a lease on NEW. Stop on concurrent changes. Verify attribution, tags and CI from a fresh clone. Explain how collaborators can avoid merging the old history back.

## 4. Prevent new credits

Check the [installed client’s settings](https://code.claude.com/docs/en/settings-reference#attribution). On supported versions set attribution to false. On earlier versions use empty commit and pr strings and disable sessionUrl where supported. Preserve unrelated settings, managed policy and required disclosures. Configuration can reduce unexpected text without guaranteeing compliance.

If installation is authorized, follow the [filter README](https://github.com/orangeofcarl0-sys/ex-tinea-claudiana#install-the-filter) in a trusted, permanent directory. Run node tests/integration.cjs before installing. Verify the Git binary and effective hooks in each custom project. In an isolated repository without a remote, mix an actual human-style trailer with the CC address. Test -m, -F and --no-verify. Read git cat-file commit HEAD to verify the human survives. Never push probes to the target.

For shared repositories, propose a separate trusted CI check on all incoming commits and the final merge message. Bind the result to the exact head. Never run untrusted PR code with write secrets. Test missing history, all-zero before, bad intermediate commits and PRs changing their own checker. This package only installs local filtering.

## 5. Check GitHub after the change

Record elapsed time. GitHub advises allowing about 24 hours for contributor data to refresh. If history, API and graph agree but the sidebar differs, prepare screenshots, timestamps, full SHA and account evidence. Obtain authorization before sending anything externally.

Only consider a temporary default-branch rename for persistent display problems, with explicit approval and a maintenance window. This community workaround has no guarantee. Review exact-name rules, ability to rename back, PR heads, CI, Pages, raw links, deployments, action references and clients. If safe restoration is uncertain, stop. Use GitHub’s native Rename API to go from the original name to an unused temporary name and back. Never delete the branch. Do not loosen rules without approval. Verify name, full HEAD, tags, rules, CI, account list and count separately. If only the count lags, report it as pending.

## 6. Case study and handoff

On 2026-11-08, Palimpsest corrected 21 test identities and removed 10 Claude trailers under the name Palimpsest Campaign Agent. Of 1,139 commits, 854 changed SHA and 285 stayed unchanged. The rewrite invalidated 171 old signatures. The tip tree remained 92b8ba1e3cd9ace660f1fd7067fe69eaedd07c54. All nine tags existing at the time were preserved. This case does not identify the generating client in another repository.

About twelve days later, the API and graph showed one person while the sidebar showed three. Support closed the ticket. During a rename round trip, rules initially blocked restoration and an all-zero before value caused a CI rejection. All ten tags existing by then and both rulesets matched the pre-rename snapshot. The old avatars disappeared before the count caught up. Six tags still reached the original trailers. Treat this as one observation.

Return a table with before, after, evidence and remaining work. Cover identity source, reachable SHAs, tags, backup, tree equivalence, signatures, protection, CI, sidebar names and count, graph, API, hook tests and bypasses. Mark actions not performed and results not verified.

- [Historical audit](https://github.com/orangeofcarl0-sys/palimpsest/pull/245) · [SHA map](https://github.com/orangeofcarl0-sys/palimpsest/blob/main/repository-audit/main-rewrite-2026-11-08.tsv)
- [CI example](https://github.com/orangeofcarl0-sys/palimpsest/pull/246) · [Rename CI event](https://github.com/orangeofcarl0-sys/palimpsest/actions/runs/44792362594)
- [GitHub statistics](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-a-projects-contributors#contributor-data-is-stale-after-history-changes) · [Rename effects](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/renaming-a-branch) · [Community report](https://github.com/orgs/community/discussions/209302#discussioncomment-19124385)
- [Claude Code settings report](https://github.com/anthropics/claude-code/issues/18253)
