---
kind: environment
owns: [Orca, ORCA_]
---

# Orca

Checked on Linux with Orca 1.4.318 on 2026-12-30. Earlier observations are labeled. Orca adds supervised workers, durable run state, schedules, remote environments, and session search.

## Detect

`env | grep '^ORCA_CLI_'` prints anything. `detect.sh` runs this check. An Orca terminal sets only `ORCA_CLI_BIN_DIR` and an Orca chat sets both. Run Orca commands with `$ORCA_CLI_COMMAND` when it is set, otherwise with `orca`. Below, `orca` means that executable.

## Capabilities

### `isolate-checkout`

Overrides. For a seat that runs as an Orca worker: `worker-start --worktree new-child`. Remove an Orca-managed worktree with the exact step below, never with `git worktree remove`. For any other seat, your harness's mechanism.

### `run-remote`

Overrides. `worker-start --on <saved environment>`. List the environments with `orca environment list`.

### `coordinate-workers`

Overrides. `orca orchestration run-create`, `task-create`, `gate-create`, `check --wait` (see [`references/workers.md`](references/workers.md)). Verdicts stay in the program's tracker file in `durable-store`, as the contract says.

### `control-agent`

Overrides. For an Orca worker: `orca orchestration worker-show`, `send`, `worker-stop`, `worker-abandon`, with the conditions in [`references/workers.md`](references/workers.md). For any other agent, your harness's mechanism.

### `wake-on-event`

Overrides. For Orca workers: `orca orchestration check --wait --types worker_done,escalation,question --timeout-ms <n>`. How long one wait may block depends on the harness, as Launching harnesses says. For a process that ends: `orca terminal wait --terminal <handle> --for exit --timeout-ms <n>`, or `--for tui-idle` for an agent screen. Always pass a timeout. Start the watcher with `orca terminal create --title <name> --command "<command>"`. An idle Orca chat is woken by an orchestration message.

### `run-on-schedule`

Overrides. `orca automations create --name <program> --trigger "<cron or hourly>" --workspace active --reuse-session --provider <agent> --prompt "<tick prompt>"`. Remove it with `orca automations remove` when the program ends. Each tick starts a new agent with no memory, so the prompt carries everything. Orca triggers on a schedule only. For an event trigger, poll with `--precheck <command>` that exits 0 only when new input exists, and hand the input to the run in a state file.

### `ask-user`

Overrides. For a session that runs as an Orca worker: `orca orchestration ask`. A worker never opens a question screen the coordinator cannot answer. For any other session, your harness's mechanism.

### `use-forge`

Adds to. After `gh pr create`, `orca reference add <pr-url> --worktree active` links the PR (see the exact step below).

### `find-sessions`

Adds to. `orca search`, `orca worktree ps`, and `orca orchestration worker-read`. Check the account home under Launching harnesses. Pass a non-default session root to `worktree-audit.sh` as another `--store` in the harness's form.

### `locate`

Adds to. Worktrees under Orca: `orca worktree list --json`.

### `drive-app`

Overrides. Orca's browser: `orca goto`, `snapshot`, `click`, `fill`, `screenshot`, `eval`. Native windows: `orca computer`. Run `orca skills get orca-cli` first. Orca has no screen recorder, so for a recording take `orca screenshot` sequences, or use Playwright's video option (unverified), or the macOS recorder the index's fallback names.

## Launching harnesses

Read [Workers](references/workers.md) before planning a launch. The adapter id `claude-code` maps to Orca's `claude`. The ids `codex` and `grok` stay the same.

Use `orca agent installed --json` for installed agents and `orca agent models --json` for models on the execution host. Add `--worktree <selector>` to query a particular workspace. These two queries ran on 1.4.318. The first returns one row per model. The second selects one agent and returns an object under `result` instead of an array.

```bash
orca agent models --json | jq -r '.result[] | .agent as $a | .models[] | [$a, .id, (.resolvedModel // .id), ([.efforts[]?.value] | join(","))] | @tsv'
orca agent models --agent codex --json | jq '.result | {agent, origin, models}'
```

Use the listed `id` for launch. `resolvedModel` can identify an alias's target. Catalog entries do not prove launch or effort support. When a CLI lacks this command, survey the installed harnesses and report the missing catalog. Never guess an id.

Use the user's requested model or recorded preference when allowed by the live guide. Otherwise inherit the default. For `auto` or `inherit-parent`, omit both flags. Effort requires a model. Neither flag combines with `--terminal`.

| Agent | `--model` | `--effort` |
| --- | --- | --- |
| claude, codex, copilot, cursor, antigravity, grok, muse | Provider id | When the model supports it |
| omp | Role or selector such as `@worker` or `provider/model:level` | Thinking level |
| pi | `provider/id` | Maps to `--thinking` with off, minimal, low, medium, high, xhigh, or max |
| dsh | Provider/model or bare id in Chat mode only | Optional in Chat mode |
| opencode | Existing worktree, verified host CLI and available model | none, minimal, low, medium, high, xhigh, max, or default. A terminal needs OpenCode 2.x for non-default effort |
| Other agents, including zcode | Own config | Omit |

The table comes from `orca orchestration worker-start --help` on 1.4.318. A bot dispatched a Codex worker here. Its preamble, `worker-show` settings and rollout agreed on model and effort. The other launches are unverified on this version. Grok was absent. The refusal of Grok overrides and of `haiku` at low effort on 1.4.237 are historical results. Check the installed version and the receipt before choosing a fallback. Never retry a failed start by changing flags on your own.

For session files, use the worker's own environment. On Linux the Codex worker set `CODEX_HOME` to `~/.codex`. Bot chats can leave both account variables unset.

- Codex rollouts live in `${CODEX_HOME:-$HOME/.codex}/sessions`. Its `models_cache.json` can lag the catalog. A macOS account home on 1.4.237 was `~/Library/Application Support/orca/codex-accounts/<id>/home`.
- Claude Code transcripts live in `${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects`. A managed profile on 1.4.237 linked its skills to `~/.claude/skills` and a terminal worker skipped permission prompts. Check the current profile and permissions.
- For Grok verify the actual model and effort in its session's `summary.json` if the receipt lacks them.

## Exact steps

### Opening a pull request and building a stack

Adds to the contract's steps. After `gh pr create`, link the pull request to the workspace: `orca reference add <pr-url> --worktree active`.

### Removing a worktree

Replaces the contract's form for a worktree Orca manages: `orca worktree rm --worktree <selector>`. Never `git worktree remove` or `rm -rf` on a worktree Orca manages, because Orca must forget it. Deleting is irreversible. Which worktrees to delete is the user's decision.

### New. Orca workers

- `worker-release` only after an accepted settlement.
- `worker-stop` and `worker-abandon` only on positive proof the agent stopped, and with the exact receipt from `orca skills get orchestration --reference references/recovery-and-cleanup.md`.
- `orca orchestration reset` is destructive. Never call it on your own.

## For users

- Orca adds supervised workers, durable runs, schedules, and remote environments to the harnesses it runs.
- An Orca automation runs a prompt on a schedule, which is how `run-on-schedule` is done here.

## Survey

- **Installed.** Check `orca` on `PATH`. A shell outside Orca can survey a reachable runtime. This alone does not make the shell an Orca session.
- **Data folder.** Use `ORCA_USER_DATA_PATH` if set. The observed defaults were `~/.config/orca` on Linux and `~/Library/Application Support/orca` on macOS. The survey needs no internal data files.
- **What can run.** Use the installed list and public model queries under Launching harnesses. Record the origin, ids, aliases, efforts, and any difference between this catalog and the harness's own list. Confirm launch separately.
- **Environments.** Record the saved Orca environments (`orca environment list`) under Environment in `inventory.md`.
- **Question.** Another vendor's agent as an Orca worker: allowed, allowed only for reading, or not allowed. Ask it after the generator's own questions, and write the answer as a sentence under `## Preferences`.

## Limits

- Nothing but the brief stops a worker from editing. Orca has no read-only flag, so check `git status` after a read-only worker settles.
- MCP servers do not cross agents. A worker loads only its own agent's MCP configuration.
- Remaining usage cannot be read. Orca has no command for it, and `orca status` does not report it. A limit shows up as an error when a start fails.
