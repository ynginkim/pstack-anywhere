import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'

test('check newer commands and reject unknown flags, including after a snapshot refresh', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'pstack-commands-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  execFileSync('git', ['init', '-q'], { cwd })
  mkdirSync(join(cwd, 'orca'))
  const check = (version, lines) => {
    writeFileSync(join(cwd, 'orca/VERSION'), version)
    writeFileSync(join(cwd, 'example.md'), lines.map((line) => 'orca ' + line).join('\n'))
    return spawnSync(process.execPath, [resolve('scripts/check-orca-commands.mjs')], { cwd, encoding: 'utf8' })
  }
  const commands = [{ command: 'orchestration worker-start', flags: ['agent'] }]
  writeFileSync(join(cwd, 'orca/agent-context.json'), JSON.stringify({ commands }))
  const valid = check('1.4.237', [
    'agent models --json',
    'orchestration worker-start --agent a --item 1',
    'bot item set 1 --status needs-you --ask Q',
    'automations watch-pr org/repo#1 --bot example',
  ])
  assert.equal(valid.status, 0, valid.stderr)
  assert.match(valid.stdout, /4 orca invocation/)
  const invalid = check('1.4.237', ['agent modles', 'automations watch-pr --item 1'])
  assert.match(invalid.stderr, /unknown command/)
  assert.match(invalid.stderr, /has no --item/)
  assert.match(check('1.4.319', ['orchestration worker-start --item 1']).stderr, /has no --item/)
})
