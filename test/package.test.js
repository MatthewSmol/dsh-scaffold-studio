import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')

test('manifest, patch, and build outputs are installable', async () => {
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
  assert.equal(pkg.name, '@local/dsh-scaffold-studio')
  assert.equal(pkg.main, './dist/index.js')
  assert.equal(pkg.exports['.'], './dist/index.js')
  assert.equal(pkg.exports['./client'], './dist/client.js')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.dsh.client.immediately, true)

  const patch = await readFile(path.join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /id: scaffold-studio/)
  assert.match(patch, /@local\/dsh-scaffold-studio/)

  for (const file of [
    'dist/client.js',
    'dist/index.js',
    'src/client/index.js',
    'src/host/index.js',
    'src/host/lib/api.js',
    'src/host/lib/scaffold.js',
    'src/host/lib/runner.js',
    'src/host/lib/templates.js',
    'templates/AGENTS.md.tpl',
    'templates/tools/xtask/src/main.rs',
    'vite.client.config.js',
    'vite.host.config.js',
    'locale/en.json',
    'locale/ru.json',
    'icon.svg',
    'README.md',
  ]) {
    await readFile(path.join(root, file))
  }
})

test('built client registers the loader factory and exports apply', async () => {
  const source = await readFile(path.join(root, 'dist/client.js'), 'utf8')
  assert.ok(source.length < 250_000, 'client bundle is unexpectedly large')
  assert.ok(source.split('\n').length < 120, 'client bundle does not look minified')

  const registrations = []
  const sandbox = {
    window: { __ModuleLoader__: { load: definition => registrations.push(definition) } },
    console,
  }
  vm.runInNewContext(source, sandbox)

  assert.equal(registrations.length, 1)
  const definition = registrations[0]
  assert.equal(definition.id, '@local/dsh-scaffold-studio')
  const react = {
    createElement() {},
    Fragment: Symbol('Fragment'),
    useEffect() {},
    useRef() {},
    useState() {},
  }
  const module = definition.factory(name => {
    if (name === 'react') return react
    throw new Error(`Unexpected require: ${name}`)
  })
  assert.deepEqual(Array.from(module.inject), ['slots', 'locale'])
  assert.equal(typeof module.apply, 'function')
})

test('built Host module imports and exports the plugin entry', async () => {
  const source = await readFile(path.join(root, 'dist/index.js'), 'utf8')
  assert.ok(source.length < 250_000, 'Host bundle is unexpectedly large')
  assert.ok(source.split('\n').length < 120, 'Host bundle does not look minified')

  const module = await import(pathToFileURL(path.join(root, 'dist', 'index.js')).href)
  assert.equal(module.name, 'scaffold-studio')
  assert.equal(typeof module.apply, 'function')
})

test('locales contain only Russian and English metadata', async () => {
  for (const locale of ['en', 'ru']) {
    const data = JSON.parse(await readFile(path.join(root, 'locale', `${locale}.json`), 'utf8'))
    assert.equal(typeof data.meta.title, 'string')
    assert.equal(typeof data.meta.description, 'string')
    assert.equal(typeof data.nav, 'string')
    assert.equal(data.meta.detail, undefined)
  }
})

test('icon is a self-contained 36x36 SVG', async () => {
  const icon = await readFile(path.join(root, 'icon.svg'), 'utf8')
  assert.match(icon, /width="36"/)
  assert.match(icon, /height="36"/)
  assert.doesNotMatch(icon, /<script/)
  assert.doesNotMatch(icon, /<text/)
})
