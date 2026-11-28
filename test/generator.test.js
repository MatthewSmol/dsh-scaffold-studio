import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createProject, placeholderValues, substitute } from '../src/host/api.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const templateDirectory = path.resolve(here, '..', 'templates')

/** One throwaway parent directory per test. */
async function sandbox(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'scaffold-'))
  t.after(async () => {
    const { rm } = await import('node:fs/promises')
    await rm(directory, { recursive: true, force: true })
  })
  return directory
}

/** Every relative path under a directory. */
async function listTree(root, prefix = '') {
  const found = []
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`
    if (entry.isDirectory()) found.push(`${relative}/`, ...(await listTree(path.join(root, entry.name), relative)))
    else found.push(relative)
  }
  return found.sort()
}

test('empty project name is rejected', async t => {
  const root = await sandbox(t)
  await assert.rejects(createProject({ projectName: '   ', targetDirectory: root }), { code: 'empty-field' })
})

test('empty target directory is rejected', async t => {
  await assert.rejects(createProject({ projectName: 'demo', targetDirectory: '' }), { code: 'empty-field' })
})

test('a name with path separators is rejected', async t => {
  const root = await sandbox(t)
  for (const name of ['../escape', 'nested/child', 'a\\b', '..']) {
    await assert.rejects(createProject({ projectName: name, targetDirectory: root }), { code: 'invalid-name' })
  }
})

test('a non-empty destination is refused and left untouched', async t => {
  const root = await sandbox(t)
  const destination = path.join(root, 'demo')
  await mkdir(destination)
  await writeFile(path.join(destination, 'keep.txt'), 'keep')
  await assert.rejects(createProject({ projectName: 'demo', targetDirectory: root }), { code: 'target-not-empty' })
  assert.deepEqual(await readdir(destination), ['keep.txt'])
  assert.equal(await readFile(path.join(destination, 'keep.txt'), 'utf8'), 'keep')
})

test('an existing empty destination is filled', async t => {
  const root = await sandbox(t)
  await mkdir(path.join(root, 'demo'))
  const result = await createProject({ projectName: 'demo', targetDirectory: root })
  assert.equal(result.path, path.join(root, 'demo'))
  assert.ok(result.files > 0)
})

test('the whole template is copied with placeholders replaced', async t => {
  const root = await sandbox(t)
  const result = await createProject({ projectName: 'my-app', targetDirectory: root })

  assert.deepEqual(await listTree(result.path), await listTree(templateDirectory))

  const agents = await readFile(path.join(result.path, 'AGENTS.md.tpl'), 'utf8')
  assert.match(agents, /my-app/)
  assert.doesNotMatch(agents, /\{\{NAME\}\}|\{\{PROJECT_NAME\}\}/)
  assert.equal(agents.includes('{{DATE}}'), false)

  const history = await readFile(path.join(result.path, 'docs/HISTORY.md'), 'utf8')
  assert.doesNotMatch(history, /\{\{DATE\}\}/)
  assert.match(history, new RegExp(new Date().toISOString().slice(0, 10)))

  for (const relative of ['WORKFLOW.md', 'tools/xtask/src/main.rs']) {
    const text = await readFile(path.join(result.path, relative), 'utf8')
    assert.doesNotMatch(text, /\{\{[A-Z][A-Z0-9_]*\}\}/, `${relative} keeps a placeholder`)
  }
})

test('binary files are copied byte for byte', async t => {
  const root = await sandbox(t)
  const template = path.join(root, 'template')
  await mkdir(template)
  const bytes = Buffer.from([0x00, 0x89, 0x50, 0x4e, 0x47, 0xff, 0x00])
  await writeFile(path.join(template, 'logo.png'), bytes)
  await writeFile(path.join(template, 'README.md'), 'Project {{NAME}}\n')

  const source = path.join(root, 'source')
  await mkdir(source)
  const result = await createProject({ projectName: 'bin', targetDirectory: source, templateDirectory: template })

  assert.deepEqual(await readFile(path.join(result.path, 'logo.png')), bytes)
  assert.equal(await readFile(path.join(result.path, 'README.md'), 'utf8'), 'Project bin\n')
  assert.equal((await stat(result.path)).isDirectory(), true)
})

test('substitute replaces known keys and keeps unknown ones', () => {
  const values = placeholderValues('demo')
  assert.equal(values.NAME, 'demo')
  assert.equal(substitute('{{NAME}} / {{PROJECT_NAME}}', values), 'demo / demo')
  assert.equal(substitute('{{UNKNOWN}}', values), '{{UNKNOWN}}')
})
