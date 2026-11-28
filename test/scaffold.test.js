import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {
  initScaffold,
  readState,
  repairScaffold,
  savePassport,
  updateGatekeeper,
} from '../src/host/lib/scaffold.js'

const SETTINGS = {
  name: 'Demo',
  mvp: 'Demo project',
  stack: 'Rust',
  build: 'cargo build',
  test: 'cargo test',
  run: 'cargo run',
}

async function makeTemp(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'scaffold-studio-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test('initScaffold writes every required file and refuses a second init', async t => {
  const dir = await makeTemp(t)
  const created = await initScaffold(dir, SETTINGS)
  assert.equal(created.length, 8)
  assert.deepEqual(
    [...created].sort(),
    [
      '.aiignore',
      '.cursorignore',
      '.gitignore',
      'AGENTS.md',
      'WORKFLOW.md',
      'docs/HISTORY.md',
      'tools/xtask/Cargo.toml',
      'tools/xtask/src/main.rs',
    ].sort(),
  )
  const agents = await readFile(path.join(dir, 'AGENTS.md'), 'utf8')
  assert.match(agents, /- \*\*Name:\*\* `Demo`/)
  assert.match(agents, /Hard limit: 120 lines/)
  await assert.rejects(initScaffold(dir, SETTINGS), error => error.code === 'already-initialized')
})

test('initScaffold refuses to trample an existing unrelated file', async t => {
  const dir = await makeTemp(t)
  await writeFile(path.join(dir, 'WORKFLOW.md'), '# existing\n')
  await assert.rejects(initScaffold(dir, SETTINGS), error => error.code === 'files-exist')
})

test('savePassport patches the passport and keeps the file length', async t => {
  const dir = await makeTemp(t)
  await initScaffold(dir, SETTINGS)
  const before = await readFile(path.join(dir, 'AGENTS.md'), 'utf8')
  const changed = await savePassport(dir, { ...SETTINGS, name: 'Renamed', build: 'cargo build --release' })
  assert.deepEqual(changed, ['AGENTS.md'])
  const after = await readFile(path.join(dir, 'AGENTS.md'), 'utf8')
  assert.match(after, /- \*\*Name:\*\* `Renamed`/)
  assert.match(after, /- \*\*Build:\*\* `cargo build --release`/)
  assert.match(after, /Hard limit: 120 lines/)
  assert.equal(after.split('\n').length, before.split('\n').length)
})

test('savePassport explains missing AGENTS and missing passport lines', async t => {
  const dir = await makeTemp(t)
  await assert.rejects(savePassport(dir, SETTINGS), error => error.code === 'agents-missing')
  await writeFile(path.join(dir, 'AGENTS.md'), '# AGENTS\n\nno passport here\n')
  await assert.rejects(savePassport(dir, SETTINGS), error => error.code === 'passport-missing')
})

test('readState reports files, scripts, and the current gatekeeper', async t => {
  const dir = await makeTemp(t)
  await initScaffold(dir, SETTINGS)
  let state = await readState(dir)
  assert.equal(state.files.every(file => file.exists), true)
  assert.ok(state.agents.lines > 0 && state.agents.lines <= 120)
  assert.equal(state.agents.limit, 120)
  assert.equal(state.scripts.count, 0)
  assert.equal(state.gatekeeper.current, true)
  assert.equal(state.ignoresIdentical, true)
  assert.equal(state.passport.name, 'Demo')

  await writeFile(path.join(dir, 'bad.sh'), '#!/bin/sh\n')
  await mkdir(path.join(dir, 'node_modules'), { recursive: true })
  await writeFile(path.join(dir, 'node_modules', 'ignored.sh'), '#!/bin/sh\n')
  state = await readState(dir)
  assert.equal(state.scripts.count, 1)
  assert.deepEqual(state.scripts.files, ['bad.sh'])
})

test('repairScaffold creates only missing files and never rewrites AGENTS', async t => {
  const dir = await makeTemp(t)
  await initScaffold(dir, SETTINGS)
  await unlink(path.join(dir, 'WORKFLOW.md'))
  const created = await repairScaffold(dir)
  assert.deepEqual(created, ['WORKFLOW.md'])
  const agentsBefore = await readFile(path.join(dir, 'AGENTS.md'), 'utf8')
  assert.deepEqual(await repairScaffold(dir), [])
  assert.equal(await readFile(path.join(dir, 'AGENTS.md'), 'utf8'), agentsBefore)
})

test('repairScaffold refuses a directory without AGENTS', async t => {
  const dir = await makeTemp(t)
  await assert.rejects(repairScaffold(dir), error => error.code === 'agents-missing')
})

test('updateGatekeeper installs the 120-line gate with clean', async t => {
  const dir = await makeTemp(t)
  await initScaffold(dir, SETTINGS)
  await writeFile(path.join(dir, 'tools/xtask/src/main.rs'), 'fn main() {}\n')
  const changed = await updateGatekeeper(dir)
  assert.deepEqual([...changed].sort(), ['tools/xtask/Cargo.toml', 'tools/xtask/src/main.rs'])
  const source = await readFile(path.join(dir, 'tools/xtask/src/main.rs'), 'utf8')
  assert.match(source, /AGENTS_LIMIT: usize = 120/)
  assert.match(source, /fn clean\(/)
})
