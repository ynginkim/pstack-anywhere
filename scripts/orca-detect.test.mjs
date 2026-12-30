import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const detect = (env, surface = true) => spawnSync('sh', surface
  ? ['skills/resolve-capability/adapters/orca/detect.sh', '--surface']
  : ['skills/resolve-capability/scripts/detect.sh'], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8', timeout: 8000 })

test('a plain shell has no environment, even with an installed CLI', () => {
  assert.equal(detect({}).status, 1)
  assert.equal(detect({}, false).stdout, '')
})

test('the same CLI variables can occur in terminals, chats and bot chats', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pstack-surface-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const cli = join(dir, 'test cli')
  writeFileSync(cli, `#!/bin/sh
echo private
echo private >&2
[ "$*" = "bot asks --environment local --json" ] || exit 2
[ "$BOT" = yes ] && exit 0
echo "a bot lists only its own asks"
exit 1
`, { mode: 0o700 })
  const terminal = { ORCA_CLI_COMMAND: cli, ORCA_CLI_BIN_DIR: dir, ORCA_TERMINAL_HANDLE: 'handle' }
  const chat = { ...terminal, ORCA_STRUCTURED_SESSION: '1', ORCA_AGENT_SESSION_ID: 'id' }
  const bot = { ...chat, BOT: 'yes' }
  assert.equal(detect(terminal).stdout, 'terminal\n')
  assert.equal(detect(chat).stdout, 'chat\n')
  assert.equal(detect(bot).stdout, 'bot\n')
  assert.equal(detect(bot).stderr, '')
  assert.equal(detect(bot, false).stdout, 'orca\n')
})

test('only a confirmed non-bot can fall back to chat or terminal', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pstack-surface-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const cli = join(dir, 'cli')
  const env = { ORCA_CLI_COMMAND: cli, ORCA_STRUCTURED_SESSION: '1', ORCA_TERMINAL_HANDLE: 'handle' }
  assert.equal(detect(env).stdout, 'unknown\n')
  writeFileSync(cli, '#!/bin/sh\necho runtime_unavailable >&2\nexit 1\n', { mode: 0o700 })
  const failure = detect(env)
  assert.equal(failure.stdout, 'unknown\n')
  assert.equal(failure.stderr, '')
  assert.equal(detect({ ...env, ORCA_STRUCTURED_SESSION: '' }).stdout, 'unknown\n')
  writeFileSync(cli, '#!/bin/sh\nexec sleep 20\n')
  const slow = detect(env)
  assert.equal(slow.status, 0)
  assert.equal(slow.stdout, 'unknown\n')
})
