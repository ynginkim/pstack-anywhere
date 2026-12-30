import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

test('interrupting the PR query process group removes its scratch copy', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'pstack-interrupt-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const scratch = join(root, 'scratch')
  mkdirSync(scratch)
  writeFileSync(join(root, 'bun'), '#!/bin/sh\necho ready\nexec sleep 10\n', { mode: 0o700 })
  for (const [signal, status] of [['SIGTERM', 143], ['SIGHUP', 129], ['SIGINT', 130]]) {
    const child = spawn('sh', ['skills/resolve-capability/adapters/orca/pr-status.sh'], {
      detached: true, env: { PATH: root + ':' + process.env.PATH, TMPDIR: scratch },
    })
    const closed = once(child, 'close')
    await once(child.stdout, 'data', { signal: AbortSignal.timeout(5000) })
    process.kill(-child.pid, signal)
    assert.deepEqual(await closed, [status, null])
    assert.deepEqual(readdirSync(scratch), [])
  }
})

test('a worker gets one PR status without installing in the bot home', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'pstack-layout-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const bot = join(root, 'bot home')
  const scratch = join(root, 'scratch')
  mkdirSync(scratch)
  cpSync('skills', join(bot, 'skills'), { recursive: true, filter: src => !src.endsWith('/node_modules') })
  mkdirSync(join(bot, '.claude'))
  symlinkSync('../skills', join(bot, '.claude/skills'))
  for (const base of ['skills', '.claude/skills']) {
    const mode = join(bot, base, 'poteto-mode')
    assert.ok(existsSync(join(mode, '../resolve-capability/SKILL.md')))
    assert.ok(existsSync(join(mode, 'playbooks/../../resolve-capability/references/exact-steps.md')))
  }

  writeFileSync(join(root, 'gh'), `#!/bin/sh
case "$1 $2" in
  "pr view") echo '{"mergeable":"MERGEABLE","mergeStateStatus":"CLEAN","reviewDecision":"","headRefOid":"abc","headRefName":"fix","baseRefName":"main","state":"OPEN","mergedAt":null,"isDraft":false}' ;;
  "pr checks") echo '[{"name":"ci","state":"SUCCESS","bucket":"pass","description":"","link":"","workflow":""}]' ;;
  "api graphql") echo '{"data":{"repository":{"pullRequest":{"commits":{"nodes":[]},"reviewThreads":{"nodes":[],"pageInfo":{"hasNextPage":false,"endCursor":null}}}}}}' ;;
  *) exit 1 ;;
esac
`, { mode: 0o700 })
  const before = readdirSync(bot, { recursive: true })
  const script = join(bot, 'skills/resolve-capability/adapters/orca/pr-status.sh')
  const query = () => spawnSync('sh', [script, '--owner', 'example', '--repo', 'fixture', '--pr', '42'], {
    cwd: root, encoding: 'utf8', timeout: 30000,
    env: { HOME: root, PATH: root + ':' + process.env.PATH, TMPDIR: scratch },
  })
  const run = query()
  assert.equal(run.status, 0, run.stderr + run.stdout)
  assert.equal(JSON.parse(run.stdout).kind, 'STATUS')
  writeFileSync(join(root, 'gh'), '#!/bin/sh\nexit 1\n')
  const failed = query()
  assert.equal(failed.status, 7, failed.stderr + failed.stdout)
  assert.equal(JSON.parse(failed.stdout).blocker.failures, 1)
  assert.deepEqual(readdirSync(bot, { recursive: true }), before)
  assert.deepEqual(readdirSync(scratch), [])
})
