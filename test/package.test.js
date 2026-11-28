import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')

const read = relative => readFile(path.join(root, relative), 'utf8')

test('manifest declares an installable bundle with the template folder', async () => {
  const pkg = JSON.parse(await read('package.json'))
  assert.equal(pkg.name, 'dsh-scaffold-studio')
  assert.equal(pkg.private, undefined)
  assert.equal(pkg.main, './dist/index.js')
  assert.equal(pkg.exports['./client'], './dist/client.js')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.ok(pkg.files.includes('templates'), 'templates must ship with the package')
  assert.ok(pkg.files.includes('dist'))
  assert.ok(pkg.engines.dsh)
})

test('the patch row points at this package', async () => {
  const patch = await read('cordis.patch.yml')
  assert.match(patch, /id: scaffold-studio/)
  assert.match(patch, /name: 'dsh-scaffold-studio'/)
})

test('the source has no leftover scaffold-validator operations', async () => {
  const sources = ['src/host/api.js', 'src/host/generate.js', 'src/host/index.js', 'src/client/index.js']
  for (const file of sources) {
    const text = await read(file)
    for (const forbidden of ['savePassport', 'repairScaffold', 'updateGatekeeper', 'runGate', "'clean'"]) {
      assert.equal(text.includes(forbidden), false, `${file} still mentions ${forbidden}`)
    }
  }
})

test('the generator only exposes create and pick-directory', async () => {
  const handler = await read('src/host/generate.js')
  assert.match(handler, /payload\.op === 'create'/)
  assert.match(handler, /payload\.op === 'pick-directory'/)
  assert.equal(/op === '(state|save|init|repair|gate|clean)'/.test(handler), false)
})

test('no shell or Python helper files exist', async () => {
  const found = await readdir(root, { recursive: true, withFileTypes: true })
  const scripts = found.filter(entry => entry.isFile() && /\.(sh|py)$/i.test(entry.name))
  assert.deepEqual(scripts.map(entry => entry.name), [])
})
