import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readTemplate, renderAgents } from '../src/host/lib/templates.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')

const IGNORED = new Set(['node_modules', '.git', 'target'])

async function walk(directory, found, depth = 0) {
  if (depth > 12) return
  const entries = await readdir(directory, { withFileTypes: true })
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      if (!IGNORED.has(entry.name)) await walk(absolute, found, depth + 1)
    } else if (entry.isFile()) {
      found.push(absolute)
    }
  }
}

test('AGENTS template stays inside the 120-line budget', async () => {
  const template = await readTemplate('AGENTS.md.tpl')
  const lines = template.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  assert.ok(lines.length <= 120, `AGENTS template has ${lines.length} lines`)
  const rendered = renderAgents(template, {
    name: 'Name',
    mvp: 'MVP',
    stack: 'Stack',
    build: 'Build',
    test: 'Test',
    run: 'Run',
  })
  assert.match(rendered, /- \*\*Name:\*\* `Name`/)
  assert.match(rendered, /- \*\*Run:\*\* `Run`/)
  assert.doesNotMatch(rendered, /\{\{[A-Z]+\}\}/)
})

test('gatekeeper template is dependency-free and covers every gate', async () => {
  const source = await readTemplate('tools/xtask/src/main.rs')
  assert.match(source, /AGENTS_LIMIT: usize = 120/)
  assert.match(source, /fn clean\(/)
  assert.match(source, /fn gate_scripts\(/)
  assert.match(source, /fn gate_stubs\(/)
  assert.match(source, /fn gate_agents\(/)
  assert.match(source, /stub_markers/)
  assert.match(source, /is_empty_onclick/)
  assert.match(source, /npx/)
  assert.match(source, /vitest/)
  assert.match(source, /vite/)
  assert.match(source, /tsc/)

  const cargo = await readTemplate('tools/xtask/Cargo.toml')
  const afterDependencies = cargo.split('[dependencies]')[1] ?? ''
  assert.equal(afterDependencies.trim(), '')
})

test('WORKFLOW template documents the subagent protocol', async () => {
  const workflow = await readTemplate('WORKFLOW.md')
  const lines = workflow.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  assert.ok(lines.length <= 120, `WORKFLOW template has ${lines.length} lines`)
  for (const step of ['## 1. PLAN', '## 2. ISOLATED PATCH', '## 3. GATEKEEPER', '## 4. CHECKPOINT']) {
    assert.ok(workflow.includes(step), `missing ${step}`)
  }
  assert.match(workflow, /## 5\. SUBAGENTS/)
  assert.match(workflow, /Zero File Overlap/)
  assert.match(workflow, /Thin context/)
  assert.match(workflow, /Reviewer subagent/)
})

test('AGENTS template links the subagent protocol', async () => {
  const template = await readTemplate('AGENTS.md.tpl')
  assert.match(template, /\*\*Subagents\*\*/)
  assert.match(template, /WORKFLOW\.md` §5/)
  assert.match(template, /Vite \+ TypeScript/)
})

test('the package contains no shell or Python helper files', async () => {
  const found = []
  await walk(root, found)
  const scripts = found.filter(file => /\.(sh|py)$/i.test(file))
  assert.deepEqual(scripts, [])
})
