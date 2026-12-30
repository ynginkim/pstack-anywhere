# Orca workers

Use `orca skills get orchestration` before your first worker. This procedure follows 1.4.318. The version-matched guide and the commands in your live preamble govern the run. See [Launching harnesses](../adapter.md#launching-harnesses) for launch flags.

## Who receives the result

| Where you are | What to do |
| --- | --- |
| Dispatched worker, including a worker sent by a bot | Follow your own preamble. Ask the coordinator, then end the turn. It can wake you with a reply. Finish with one `worker_done` and idle. |
| Bot chat | Follow [Bots](bots.md) for placement, Items, questions and PR waits. After dispatch, report what started in one line and end the turn. |
| Other Orca chat | Start the independent wave, follow any receipt's `next`, then end the turn. Act on the full messages Orca delivers. |
| Agent in an Orca terminal | End the turn too. A wake may give you a specific `check` command. Run it as printed and handle the whole batch. |
| Plain terminal outside Orca | Use the harness and shell processes in the contract's plain reference. Wait on your own process with a timeout. An installed CLI alone gives you no agent mailbox or wake. |

A chat may also get a command for oversized mail. **Never poll a worker inbox.** A plain `check` consumes mail and can prevent the wake. No routine `check --wait` or `--ack` loop. For recovery, read `orca orchestration inbox --terminal run:<run_id> --limit 50` or the worker's `dispatch:<id>` mailbox. A diagnostic observer may only use `--peek`. Never consume someone else's mail.

## Start a wave

For one local task in the current project, a coordinator can use the following command. With no bound Run, `--spec` creates one. A bot must first choose a repository or an existing workspace.

```text
orca orchestration worker-start --environment local --spec-file <brief> --worktree current --agent <agent> --json
```

- For a dependency graph, create a Run with `orca orchestration run-create --environment local --objective '<goal>'`. Use `task-create`, `task-list --ready` and `worker-start --task <id>` on the same host. Use `--run` for an earlier Run.
- For independent tasks, follow `orca skills get orchestration --reference parallel-start`. Start up to four at a time. On each wake, review the evidence before launching dependent work. A successful investigation can report a failing test.
- Use an existing workspace when requested. For isolation, let Orca create the checkout with `--worktree new-child --name <name>`. Give writers separate ports and scratch paths. Only a new checkout takes creation flags like `--base-branch`. Keep unrelated active workspaces untouched.
- For another project, no current project or a named machine, read `orca skills get orchestration --reference placement-and-remote`. A paired host takes `--on <server>` and its own repo or workspace selector. Address the worker by Dispatch ID thereafter.
- Give the worker the absolute path to `<pstack>/poteto-mode/SKILL.md` on its host. Specify the goal, playbook steps, allowed edits, limits on helpers and publication, acceptance evidence and report path. Include the guide's final placement line when required. A read-only brief forbids edits, commits and pushes. Require before and after `git status` evidence. Orca has no read-only worker flag.

## Handle a wake

1. Answer a question with `orca orchestration reply --id <message_id> --body '<answer>'`. When the user must decide, keep the worker informed with the threaded message in the guide and use `ask-user`.
2. A valid `worker_done` settles the Task. Never mark it completed again. Read the report, or use `orca orchestration worker-read --dispatch <id> --source auto`. Record the verdict in the tracker. Use `worker-show` for the settings and state. Some workers have no terminal.
3. For supervised Orca workers this replaces poteto-mode's "Fresh subagents by default" rule. Continue your own worker on the same work with `orca orchestration send --to dispatch:<id> --subject '<task>' --body '<brief>'`, even after settlement. Include the original scope, later directives, branch and previous report. Use a new worker for unrelated work, an independent review, parallel work or an explicit fresh start.
4. Report the outcomes, evidence and blockers when all tasks settle. Finished workers normally close themselves. Check the receipt for `keepOpenByDefault` on new worktrees. Preserve sessions kept for the user. For cleanup follow the receipt and the adapter's exact steps.

On a failed start or an escalation, inspect the receipt and follow `orca skills get orchestration --reference references/recovery-and-cleanup.md`. With no `failedStage`, follow the CLI's instructions. After correcting the cause of a failed start, retry the same Task with `worker-start --task <task_id> --retry-of <newest_failed_dispatch_id>` and the corrected launch flags. Omit the spec. Silence and `unverifiable` liveness prove nothing.

## Reattach after a restart

Resume your Run with `orca orchestration run-use --id <run_id>`. This drops other Run bindings, so use `--run <run_id>` on individual commands when supervising several Runs. Read `orca orchestration inbox --terminal run:<run_id> --limit 50` for messages already handled. Reconcile the tracker with current PR heads and branches before resuming work.

## Work under a Dispatch

Use the exact executable, sender, Task and Dispatch from the preamble. Record progress with `task-update --note` when available. A status message to your bot coordinator may be passive. Use the preamble's escalation for a blocker. Do not open a local question prompt. Unless the task specifies waiting, report pending review or CI with your result.

When the brief points at skills in a bot home, treat the installation as read-only. For a PR snapshot use [the scratch launcher](bots.md#wait-for-a-pull-request). Return the result to the coordinator. Never start the bundled polling launcher from that installation.

Start helpers only within the dispatch's authority. When authorized, follow the preamble's sub-dispatch recipe, end the turn for wakes, and account for every helper before settling. Never create another Run to bypass nesting limits. After settlement, stop checking. A later follow-up has its own IDs.
