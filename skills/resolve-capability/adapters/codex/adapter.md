---
kind: harness
owns: [Codex, CODEX_HOME, .codex, spawn_agent, update_plan, AGENTS.md, skill-creator]
---

# Codex

Checked on Linux with codex-cli 0.179.0 on 2026-12-30. The available tools vary by session.

## Detect

Your instructions say you are Codex, and your tool list has a shell tool.

## Capabilities

### `spawn-subagent`

Read the live `spawn_agent` schema and the session's delegation rules first. In the tested session, `task_name` and `message` were required. The schema says the default `fork_turns: "all"` inherits the parent's context, model, and effort. A fresh context took `fork_turns: "none"` and allowed `model` and `reasoning_effort` when authorized. Use `list_agent_models` where available for the current choices. Omit overrides for inheritance.

A fresh child requested at `gpt-6.3-astra` and `low` returned the requested token. Results arrived as messages. Use `wait_agent` if you need to wait and it is available. This schema offered no read-only type or worktree option. For an enforced read-only shell, use the CLI below. Another vendor needs `spawn-worker` (see `../../references/cli-workers.md`).

### `isolate-checkout`

For a new CLI session, add `--worktree` to the launch. In a temporary Git repository, `codex exec --worktree -s workspace-write` wrote only in the new checkout under `$CODEX_HOME/worktrees/`. It started at detached HEAD. Check the path and create a branch before committing. Give each writer separate ports and scratch paths.

### `control-agent`

`codex agents` browses the sessions on the shared local app-server daemon, `codex queue --thread <id> --message <text>` queues a message for an existing session, and `codex resume`, `fork`, `archive` work on saved ones (help text read, not run).

### `run-on-schedule`

The desktop app has scheduled tasks (documented, unverified). The Codex CLI has none.

### `track-todos`

Use `update_plan` if listed. It was absent from both the tested chat and the headless run, so keep the steps and their status in the reply. `/plan` is a separate interactive mode.

### `ask-user`

Use the question tool the session exposes (here `request_user_input_async`, schema seen, UI unverified), or numbered options in the reply. In a headless job return the question to the caller.

### `author-skill`

`$skill-creator`.

### `find-sessions`

`$CODEX_HOME/sessions/YYYY/MM/DD/rollout-*.jsonl`, filtered on `payload.cwd`. `CODEX_HOME` is `~/.codex` unless something set it. Read `turn_context.payload.model` and `.effort` from the relevant turn. Tool calls are `function_call` and `custom_tool_call` items. `history.jsonl` in `CODEX_HOME` is not a rollout. Match the rollout suffix to `$CODEX_THREAD_ID` when set. Otherwise check the first user message after `session_meta`. Live sessions: `codex agents`. For `worktree-audit.sh`: `--store "${CODEX_HOME:-$HOME/.codex}/sessions"`.

### `locate`

Instructions: `AGENTS.md`. Codex reads `~/.agents/skills/` and the project's `.agents/skills/` directly, so a skill there needs no link. Models: `models_cache.json` in `CODEX_HOME`.

### `list-mcp-servers`

Your tool list, or `codex mcp list`. Seen on 2026-10-27 with Codex 0.160.1: Codex does not read another product's MCP configuration. It uses its own servers and the ChatGPT app's connectors, whose tools appear only after a tool search. Some of those tools write to outside services, and whether `-s read-only` blocks them was not checked, so a worker's brief forbids outside writes.

## Start me from outside

For one read-only brief, pass the prompt as a single argument and close stdin. A pipe left open waits for EOF even with a prompt.

```bash
codex exec --skip-git-repo-check --ephemeral -s read-only -C "$dir" -m "$model" \
  -c model_reasoning_effort=low -o "$report" "$brief" < /dev/null
```

- This command ran with `gpt-6.3-astra` at `low`. The shell's `touch` in the target directory exited 1 with `Command denied by sandbox`. The file was absent. The CLI itself wrote the final answer to `-o`. Keep the ban on external writes in the brief.
- Use `-s workspace-write` for a writer. With human approvals configured, `exec` warns that it rejects requests immediately. A request to approve `pwd` failed with `approval request failed`. Return the blocker or use an interactive session for human review. Never bypass approval or sandboxing to resolve a refusal.
- The CLI marks `-c` deprecated but honored it here. Check the run header for the effective settings. `--ephemeral` skips saved session files. Omit it when you need the rollout under `find-sessions`.

## Surfaces

- `codex app` continues in the ChatGPT desktop app. The desktop app also has scheduled tasks and worktrees (documented, not run).

## For users

- Type `$name`. In shell prompts use single quotes to keep the dollar sign. A headless run invoked a trusted project's skill by name and picked up a user skill from its description. Both had `disable-model-invocation: true`.
- The `skills` CLI id is `codex`. Codex reads `~/.agents/skills/` directly.
- For explicit invocation only, set the following in the skill's `agents/openai.yaml`. The test skill disappeared from implicit discovery and still ran by `$name`. Other pstack skills can still read its file.

  ```yaml
  policy:
    allow_implicit_invocation: false
  ```
- Skills documentation: https://developers.openai.com/codex/skills
- `$skill-creator` writes skills, `/plan` plans before edits, and the Codex app has scheduled tasks.

## Survey

- **Installed.** `codex` on `PATH`.
- **Models and efforts.** `models_cache.json` in `CODEX_HOME` (`~/.codex/models_cache.json` unless something set it) lists them: `models[].slug`, `display_name`, `supported_reasoning_levels`, and `default_reasoning_level`. `visibility` marks a model that is hidden from the picker. For a child, use the live list under `spawn-subagent`. If you cannot tell, ask the user to paste the model names.
- **Skill folder.** No link is needed. The `skills` CLI installs a skill for Codex into `~/.agents/skills/` itself, with nothing in `~/.codex/skills/`, so Codex reads `~/.agents/skills/` directly.
- **Model pin.** `config.toml` in `CODEX_HOME`, and the project's `.codex/config.toml`. Seen on 2026-11-09: top-level `model` and `model_reasoning_effort`.
- **Suited to.** pstack names no kind of work for Codex. Offer its models with no default.

## Limits

- A rollout may include `rate_limits` with `primary.used_percent`, `primary.window_minutes`, `primary.resets_at`, and `credits`. The values can be stale. Handle a limit when a start fails.
