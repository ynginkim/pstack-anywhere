---
kind: environment
owns: [Orca, ORCA_]
---

# Orca

Checked on Linux with Orca 1.4.318 on 2026-12-30. Earlier observations are labeled. Orca adds supervised workers, durable run state, schedules, remote environments, and session search.

## Detect

The environment check accepts a nonempty `ORCA_CLI_BIN_DIR`, `ORCA_CLI_COMMAND` or `ORCA_STRUCTURED_SESSION`. Use `"$ORCA_CLI_COMMAND"` when set, otherwise `orca`. Here `orca` stands for that executable.

**Before choosing a playbook or touching repository files**, identify your role in this order.

1. A live dispatch preamble with Task and Dispatch IDs makes you a [worker](references/workers.md#work-under-a-dispatch), even when a bot started you. A pasted transcript does not.
2. Orca's live instruction that you are a bot makes this a bot chat. Read [bots.md](references/bots.md) before the harness adapter and `select-model`. **Orca's bot rules take precedence over conflicting pstack instructions.**
3. Otherwise run `sh <pstack>/resolve-capability/adapters/orca/detect.sh --surface`. For `bot`, follow step 2. For `chat` or `terminal`, use [Workers](references/workers.md) for supervised work. On `unknown`, check the live instructions before assuming a mailbox.

The probe runs `orca bot asks --environment local --json` without showing any asks. On 1.4.318 the bot-only query succeeded in a real bot chat and explicitly rejected a dispatched chat and an Orca terminal. Only that rejection allows a chat or terminal result. A timeout, missing CLI, unavailable timer or other error gives `unknown`. Confirm the role before acting.

The Linux terminal and chat both set `ORCA_CLI_BIN_DIR`, `ORCA_CLI_COMMAND` and `ORCA_TERMINAL_HANDLE`. Only the chat had `ORCA_STRUCTURED_SESSION=1` and `ORCA_AGENT_SESSION_ID` here. Its `orca status --json` returned `result.caller.orcaSessionId`. Both the coordinator bot and its child appeared as `kind: chat` in `orca agent show <session-id> --json`. Neither the session id nor the working directory identifies a bot by itself.

## Capabilities

### `spawn-subagent`

Overrides. In a bot chat, follow [the delegation rules and local edit exception](references/bots.md#lead-the-playbook), even for same-model or read-only seats. In a dispatch, follow its limits on delegation. Otherwise use the harness for local research and Orca workers for supervised work and parallel code changes.

### `isolate-checkout`

Overrides. Let `worker-start` create isolated workspaces per [Workers](references/workers.md). From a bot, a new child needs `--repo`. Remove a managed worktree only with the exact step below. For other seats use the harness mechanism.

### `run-remote`

Overrides. The coordinator selects a host using [Workers](references/workers.md). A dispatched worker asks its coordinator for remote placement. When no saved environment is available, report that the run is local.

### `coordinate-workers`

Overrides. Use [Workers](references/workers.md) for Runs, dependencies, dispatches and mail. Keep verdicts in the program tracker. In a bot chat link the workers to the Item.

### `control-agent`

Overrides. For an Orca worker: `orca orchestration worker-show`, `send`, `worker-stop`, `worker-abandon`, with the conditions in [`references/workers.md`](references/workers.md). For any other agent, your harness's mechanism.

### `wake-on-event`

Overrides. After starting Orca workers, end the turn. Orca wakes you. Follow [Workers](references/workers.md) for mail. For bot-installed skills use [the scratch launcher](references/bots.md#wait-for-a-pull-request) for PR snapshots. Bot chats use [bot waits](references/bots.md#wait-for-a-pull-request) for PRs and other events. For an ordinary shell process outside a bot, use the harness mechanism or `orca terminal wait --terminal <handle> --for exit --timeout-ms <n>` for a terminal you created.

### `run-on-schedule`

Overrides. In a bot chat use [bot automations](references/bots.md#run-an-autonomous-task). Else use `orca automations create --name <program> --trigger hourly --workspace current --reuse-session --provider <agent> --prompt '<tick prompt>'`. A fresh session can replace a lost one. Include the playbook, state path and stop condition. A project schedule can use `--precheck` to skip runs without new input. Remove your schedule by id when finished.

### `ask-user`

Overrides. A dispatched worker runs its preamble's `orca orchestration ask` and ends the turn. In a bot chat, use the harness question tool or numbered choices when the owner started this turn with a message here. Use [the Item](references/bots.md#ask-the-owner) for mail, automation, Slack or GitHub wakes, or whenever the owner is away. Other sessions use the harness mechanism.

### `use-forge`

Adds to. Link a new PR from the worker's workspace as below. A bot must follow the [reply routing rules](references/bots.md#ask-the-owner) before any comment or review.

### `find-sessions`

Adds to. `orca search`, `orca worktree ps`, and `orca orchestration worker-read`. Check the account home under Launching harnesses. Pass a non-default session root to `worktree-audit.sh` as another `--store` in the harness's form.

### `locate`

Adds to. Use `orca worktree list --json` for managed worktrees. In a bot chat use the bot home's `skills/` as `<pstack>`.

### `drive-app`

Overrides. Orca's browser: `orca goto`, `snapshot`, `click`, `fill`, `screenshot`, `eval`. Native windows: `orca computer`. Run `orca skills get orca-cli` first. Orca has no screen recorder, so for a recording take `orca screenshot` sequences, or use Playwright's video option (unverified), or the macOS recorder the index's fallback names.

## Launching harnesses

Read [Workers](references/workers.md) before planning a launch. The adapter id `claude-code` maps to Orca's `claude`. The ids `codex` and `grok` stay the same.

Read installed agent ids from `orca agent installed --json | jq -r '.result.agents[].id'`. Use `orca agent models --json` for models on the execution host. Add `--worktree <selector>` to the model query for a particular workspace. Both examples below ran on 1.4.318. The first flattens the array of agents into one row per model. The second selects one agent and returns an object under `result`.

```bash
orca agent models --json | jq -r '.result[] | .agent as $a | .models[] | [$a, .id, (.resolvedModel // .id), ([.efforts[]?.value] | join(","))] | @tsv'
orca agent models --agent codex --json | jq '.result | {agent, origin, models}'
```

Use the listed `id` for launch. `resolvedModel` can identify an alias's target. Catalog entries do not prove launch or effort support. When a CLI lacks this command, survey the installed harnesses and report the missing catalog. Never guess an id.

For pstack, a saved `select-model` preference or a seat defined by the requested skill counts as the user naming the model. Resolve the seat per the skill, preserve vendor diversity and pass its agent, `--model` and supported `--effort`. A direct user choice takes priority. For `auto` or `inherit-parent`, omit both flags. With no agent specified, use your own on the same host and ask before choosing on a different host. Effort requires a model. Neither flag combines with `--terminal`.

| Agent | `--model` | `--effort` |
| --- | --- | --- |
| claude, codex, copilot, cursor, antigravity, grok, muse | Provider id | When the model supports it |
| omp | Role or selector such as `@worker` or `provider/model:level` | Thinking level |
| pi | `provider/id` | Maps to `--thinking` with off, minimal, low, medium, high, xhigh, or max |
| dsh | Provider/model or bare id in Chat mode only | Optional in Chat mode |
| opencode, opencode2 | Existing worktree, verified host CLI and available model | none, minimal, low, medium, high, xhigh, max, or default. A terminal needs OpenCode 2.x for non-default effort |
| Other agents, including zcode | Own config | Omit |

The table comes from `orca orchestration worker-start --help` on 1.4.318. A bot dispatched a Codex worker here. Its preamble, `worker-show` settings and rollout agreed on model and effort. The other launches are unverified on this version. Grok was absent. The refusal of Grok overrides and of `haiku` at low effort on 1.4.237 are historical results.

Read the failed start receipt and [recovery steps](references/workers.md#handle-a-wake) first. For a rejected model id, use the skill's fallback from `select-model` for that agent and report the change. Retry a failed Dispatch with `--task <task_id> --retry-of <dispatch_id>` only once the cause changes. Never repeat an unchanged failure.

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

- Read `orca skills get orchestration --reference references/recovery-and-cleanup.md` before manual cleanup. Follow the receipt for `worker-release` after settlement or a reclaimable failed start. Never close a worker through its terminal.
- Use `worker-stop` for an explicit cancellation. Confirm the stopped result before reporting cancellation. `worker-abandon` requires intentional abandonment and can leave work running.
- `orca orchestration reset` is destructive. Never call it on your own.

## For users

- Orca adds supervised workers, durable runs, schedules, and remote environments to the harnesses it runs.
- Bot chats can also wake on connected events and deadlines.

## Survey

- **Setup questions.** If this session is in Orca, follow [Detect](#detect) and the [question rule](#ask-user).
- **Installed.** Check `orca` on `PATH`. A shell outside Orca can survey a reachable runtime. This alone does not make the shell an Orca session.
- **Data folder.** Use `ORCA_USER_DATA_PATH` if set. The observed defaults were `~/.config/orca` on Linux and `~/Library/Application Support/orca` on macOS. The survey needs no internal data files.
- **What can run.** Use the installed list and public model queries under Launching harnesses. Record the origin, ids, aliases, efforts, and any difference between this catalog and the harness's own list. Confirm launch separately.
- **Environments.** Record the saved Orca environments (`orca environment list`) under Environment in `inventory.md`.
- **Question.** Another vendor's agent as an Orca worker: allowed, allowed only for reading, or not allowed. Ask it after the generator's own questions, and write the answer as a sentence under `## Preferences`.

## Limits

- Nothing but the brief stops a worker from editing. Orca has no read-only flag, so compare before and after `git status` evidence. In bot chats request it in the report.
- MCP servers do not cross agents. A worker loads only its own agent's MCP configuration.
- Remaining usage cannot be read. Orca has no command for it, and `orca status` does not report it. A limit shows up as an error when a start fails.
