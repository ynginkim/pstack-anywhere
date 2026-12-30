import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'vp-test-'))
  t.after(() => rmSync(home, { recursive: true, force: true }))
  const cli = join(home, 'fake-orca')
  writeFileSync(cli, `#!/bin/sh
printf '%s\\n' "$@" > "$HOME/args"
echo '{"ok":true,"result":{"outcome":{"kind":"structured","handle":"test"}}}'
`, { mode: 0o700 })
  const env = { HOME: home, PATH: process.env.PATH, ORCA_CLI_COMMAND: cli, VP_OWNER: 'test', VP_TESTBED: home, VP_EVIDENCE: home }
  const vp = (...args) => spawnSync(process.execPath, ['.agents/skills/verify-pstack/scripts/vp.mjs', ...args], { env, encoding: 'utf8' })
  return { home, vp }
}

test('vp forwards a Grok model and rejects an effort without a model', (t) => {
  const { home, vp } = fixture(t)
  const launch = (...args) => vp('launch', 'probe', '--agent', 'grok', '--surface', 'chat', '--prompt', 'probe', ...args)
  const result = launch('--model', 'test-model', '--effort', 'low')
  assert.equal(result.status, 0, result.stderr)
  assert.match(readFileSync(join(home, 'args'), 'utf8'), /--model\ntest-model\n--effort\nlow\n/)
  assert.match(launch('--effort', 'low').stderr, /only with --model/)
})

test('vp finds a managed Linux account rollout without account environment variables', { skip: process.platform !== 'linux' }, (t) => {
  const { home, vp } = fixture(t)
  const now = new Date()
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0'))
  const dir = join(home, '.config/orca/codex-accounts/example/home/sessions', ...day)
  mkdirSync(dir, { recursive: true })
  mkdirSync(join(home, 'probe'))
  writeFileSync(join(home, 'probe/run.json'), JSON.stringify({ id: 'probe', agent: 'codex', marker: '[probe]', started_at: now }))
  const events = [
    { type: 'session_meta', payload: { cwd: home, id: 'example' } },
    { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ text: '[probe]' }] } },
    { type: 'event_msg', payload: { type: 'task_complete' } },
  ]
  writeFileSync(join(dir, 'rollout-example.jsonl'), events.map(e => JSON.stringify(e)).join('\n'))
  const result = vp('wait', 'probe', '--quiet', '0', '--timeout', '0')
  assert.equal(result.status, 0, result.stderr + result.stdout)
})
