# Keeping up with upstream

This repo started as a mirror of Cursor's pstack and is now a fork whose skills, playbooks, and bundled scripts are rewritten by hand. It tracks two upstreams, and neither one is merged into `main` any more.

| Branch | Holds | Who updates it |
| --- | --- | --- |
| `upstream` | [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack), byte for byte, and under `cursor-team-kit/` the team-kit files this fork bundles | `scripts/sync-upstream.sh`, weekly in CI |
| `upstream-orca` | `orca/`: the skill guides and command schema shipped inside the `orca` binary | `scripts/sync-orca.sh`, on a machine with Orca installed |
| `main` | this fork | commits and reviewed pull requests |

Never copy Cursor's files or an Orca snapshot onto `main` directly. That erases the edits.

The following checks guard `main` in `.github/workflows/check.yml`.

- `node --test scripts/*.test.mjs` tests the repository checks and verification helpers, including bot detection, snapshot upgrades and PR queries. The PR query test needs Bun.
- `node scripts/check-orca-commands.mjs` checks commands and flags against the snapshot, a temporary supplement for 1.4.237, and commands verified only through CLI help.
- `node scripts/lint-rewritten.mjs` fails when Cursor wording or a product name comes back into a rewritten skill or playbook.
- `node scripts/check-ownership.mjs` fails when a product's name or tool appears outside its own adapter under `skills/resolve-capability/adapters/`, or when an adapter breaks the contract's shape.
- `node scripts/prune-cursor-deps.mjs --check` fails when `CURSOR-DEPENDENCIES.md` keeps a row for a rewritten path or its counts are stale.
- The bundled scripts' tests (`bun run test` in `skills/poteto-mode/scripts`).

`node scripts/audit-cursor-deps.mjs` is a tool and not a check. It lists the lines on `upstream` that depend on Cursor and have no row in [`CURSOR-DEPENDENCIES.md`](./CURSOR-DEPENDENCIES.md). Run it when you decide whether to bring an upstream file in.

## Cursor upstream

CI (`.github/workflows/sync-upstream.yml`) runs every Monday. When Cursor changed pstack or a bundled team-kit file, it commits the new files to `upstream`, pushes that branch, and opens an issue labeled `upstream`. The issue lists each changed file and says whether this fork rewrote it by hand. Nothing is merged. To run it by hand:

```bash
scripts/sync-upstream.sh                          # prints the new upstream commit, or nothing
git push origin upstream
node scripts/upstream-report.mjs <old> upstream   # the report the issue carries
```

To act on an issue:

1. A file under a path in `scripts/rewritten.json` was rewritten here. Read the change on `upstream` (`git diff <old> upstream -- <file>`), decide whether it still applies, and carry its meaning into the rewritten file in capability names. Do not merge the upstream file over it.
2. A file that was not rewritten is new or untouched here. Decide whether to bring it in. If you do, rewrite it in capability names first (the rules are in [`docs/decursor-progress.md`](./docs/decursor-progress.md)), add its path to `scripts/rewritten.json`, and run `node scripts/prune-cursor-deps.mjs`.
3. Close the issue with what you ported and what you left.

### The team kit

Three skills come from Cursor's [`cursor-team-kit`](https://github.com/cursor/plugins/tree/main/cursor-team-kit), not from pstack: `deslop`, `control-ui`, and `control-cli`. Upstream pstack calls them, so this fork bundles them, rewritten in capability names like every other skill. They were adapted from `cursor/plugins` at `de8ee15` (2026-11-09).

The team kit is MIT-licensed by Cursor, separately from pstack. Each bundled skill folder carries a copy of the team kit's `LICENSE`, because the `skills` CLI installs one folder at a time and the notice has to travel with it.

`scripts/sync-upstream.sh` copies only these paths, plus the `LICENSE`, into `cursor-team-kit/` on the `upstream` branch. The list is the `team_kit` array at the top of the script. The weekly issue files them under "Rewritten here", and `cursor-team-kit/skills/<name>/` maps to `skills/<name>/` here. Port a change the same way as a pstack change. When the `LICENSE` changes, copy it into each bundled skill folder unchanged.

To bundle another team-kit skill, rewrite it under `skills/<name>/` with the `LICENSE` copy, add `skills/<name>/` to `scripts/rewritten.json`, and add `skills/<name>` to `team_kit`. The other team-kit skills (`fix-ci`, `loop-on-ci`, `verify-this`, and the rest) are not tracked, because pstack does not call them.

## Orca upstream

Orca's skills ship inside the app and update with it, so CI cannot snapshot them. After Orca updates (`orca --version` changed):

```bash
scripts/sync-orca.sh              # prints the new upstream-orca commit, or nothing
git switch main && git merge upstream-orca
node scripts/check-orca-commands.mjs
git diff HEAD~1 -- orca/skills    # read what changed in Orca's guides
git push origin main upstream-orca
```

Once the snapshot includes the 1.4.318 schema changes, remove the 1.4.237 supplement and its test cases. Recheck the separate `helpOnly` entries against each command's `--help`. Keep supported commands missing from the schema, including bot item and work in 1.4.318. Drop entries the schema now covers or the CLI removed. The schema wins for every command it lists. Check failures against the installed CLI before editing references. Then read the guide diff for new capabilities that cover a row in `CURSOR-DEPENDENCIES.md` marked `fallback-only` or `skip`, and upgrade that row.

To run this weekly without remembering, create an Orca automation from inside this repo's Orca worktree:

```bash
orca automations create --name pstack-anywhere-sync --trigger weekly --day 1 --time 09:00 \
  --provider claude --workspace current \
  --prompt "Follow the Orca upstream section of MIRROR.md. Push only if both checks pass; otherwise report what failed."
```
