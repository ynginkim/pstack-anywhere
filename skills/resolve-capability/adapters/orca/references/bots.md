# Run pstack from an Orca bot chat

Read [Workers](workers.md) and `orca skills get orca-cli --reference bots`. Substitute `items` for tracking and replies, `automations` for waits and `takeover` for handovers.

## Lead the playbook

Own the plan, Item and verdict. Unless `SOUL.md` says otherwise, assign repository steps to Orca workers, including file reads, reproduction, scripts and verification. “Do it yourself” applies to the assigned worker. Handle small, clear local edits or renames directly in a folder the owner names unless a live worker is editing those files.

Keep checkouts, dependencies and builds outside the bot home. Store plans and decision trails in `durable-store`. Give workers the absolute `<pstack>/poteto-mode/SKILL.md` path and their steps. Here `<pstack>` is the bot home's read-only `skills` directory, even when only `select-model` lives in `~/.agents/skills`. Use the execution host's installation for remote work.

Continue your worker on the same work. Existing workspaces take a selector without `--repo`. A new child needs a registered, ready Git project. Never use the bot's `current`. Start a local worker as follows.

```text
orca orchestration worker-start --environment local --item <n> --worktree new-child --repo id:<repoId> --name <name> --agent <agent> --spec-file <brief> --json
```

For paired servers follow Orca's placement guide and omit `--item`. End the turn after dispatch. Orca wakes you.

## Ask the owner

When the owner started this turn with a message in this Orca chat, use the harness question tool or numbered choices, including for setup. On mail, automation, Slack or GitHub wakes, or when the owner is away, use `orca bot item set <n> --status needs-you --comment '<context>' --ask '<question?>'` and end the turn. Keep the worker's message ID for the reply. At the originating issue, PR or thread, follow Orca's reply rules in place of the playbook's direct comment command.

## Route the playbook steps

- **Bug fix.** Have the worker reproduce, isolate the cause, add a failing test when cheap, fix and show before/after output on the original surface.
- **Multi-phase plan.** Dispatch exploration and prototypes. Have a worker write the plan, run `node <pstack>/poteto-mode/scripts/check-plan.mjs <plan.md>` and fix errors. Return the file and check output. Stop before execution.
- **Arena, Interrogate and Swarm.** Dispatch isolated seats with the specified model diversity and inputs. Have workers copy uncommitted changes into adversaries’ checkouts. After all results arrive, assign repository checks to a fresh worker. In Arena it reads and scores every candidate, compares with the independent cross-judge when available, picks a base, grafts and verifies. In Interrogate it reruns every command and preserves verified repros without fixing anything. For Swarm, check SHAs and methods, apply the declared rule and report gaps. Judge from evidence before cleanup.
- **Orchestrate.** Start with one unit. Track one writer and an independent verifier from another model family per PR in `durable-store`. Check evidence against the live head. [Reattach](workers.md#reattach-after-a-restart) after restarts.
- **Opening a PR.** The worker reports its URL and pending checks, then settles. Continue it with `send` for authorized fixes. Opening or reporting a PR never starts Babysit.
- **Babysit.** Declare the mode. Watch only on request or explicit monitoring assignment. For stacks, wait until built unless the Autopilot brief specifies earlier. Keep one watcher at the lowest unmerged PR. Neither `check` nor `threads-only` arms a wait. Stop at merge-ready.

## Wait for a pull request

Replace Babysit step 6's polling. Never run bundled `watch-pr` in the bot home. Have the worker run this from its checkout for one snapshot in scratch.

```text
sh <pstack>/resolve-capability/adapters/orca/pr-status.sh --owner <owner> --repo <repo> --pr <number>
```

Read `STATUS` for mergeability, checks, decisions and unresolved threads. Add `--queued-stack --stack-prs <numbers>` for the frozen queue.

Before arming or rearming, read the current head and check `orca automations trigger-options --bot <name> --source github --json`. Use the automations guide's full two-attempt prompt and Who can ask gate. Only the bot waits. Rearm after a fix only once the worker reports the push.

For merge conflicts, Orca's `watch-pr` prompt overrides Babysit step 5. The PR worker fixes the conflict within the same two-attempt limit. The watcher never rebases.

- CI pending. Use `orca automations watch-pr <owner/repo#n> --bot <name> --prompt '<filled prompt>'`.
- CI finished. Never rearm `watch-pr` on this head. Its fixed CI triggers can fire immediately. If awaiting feedback, use one `orca automations create` with the same bot and prompt, `--name <name> --once --by <deadline>` and repeated `--on 'github.review subject=owner/repo#n'` rules for `github.review`, `github.review_comment` and `github.comment` as available. Report missing coverage.

End the turn. Read fresh state on wake. Never rearm a terminal result.

## Run an autonomous task

Use worker mail or one event wait with a deadline for `wake-on-event`. For `run-on-schedule` from Home Chat, keep the coordinator's chat.

```text
orca automations create --bot <name> --item <n> --name '<audit>' --trigger hourly --runs-in chat --prompt '<tick prompt>' --json
```

From another bot chat omit `--runs-in` to stay there. Include absolute skill, plan and trail paths, Item, Dispatch, predicate and stop rules. Verify the destination and end the turn. Remove this schedule when done. Never poll or use a native scheduler.
