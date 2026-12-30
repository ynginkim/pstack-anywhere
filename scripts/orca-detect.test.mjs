import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const detect = (env, surface = true) => spawnSync('sh', surface
  ? ['skills/resolve-capability/adapters/orca/detect.sh', '--surface']
  : ['skills/resolve-capability/scripts/detect.sh'], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' })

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
[ "$*" = "bot asks --json" ] && [ "$BOT" = yes ]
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
