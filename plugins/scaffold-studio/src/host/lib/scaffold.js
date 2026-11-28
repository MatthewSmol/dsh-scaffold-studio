/**
 * Scaffold file operations: state, passport editing, init/repair, gatekeeper.
 *
 * This module knows nothing about HTTP. It throws `ScaffoldError` with a
 * stable `code`; `lib/api.js` maps codes to HTTP statuses.
 */
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { readTemplate, renderAgents, renderHistory } from './templates.js'

/** Hard AGENTS.md line budget from the scaffold brief. */
export const AGENTS_LIMIT = 120

/** Files every complete scaffold must contain. */
export const REQUIRED_FILES = [
  'AGENTS.md',
  'WORKFLOW.md',
  '.aiignore',
  '.cursorignore',
  '.gitignore',
  'docs/HISTORY.md',
  'tools/xtask/Cargo.toml',
  'tools/xtask/src/main.rs',
]

/** Template path, target path, and whether the target gets a `{{DATE}}`. */
const STATIC_TEMPLATES = [
  ['WORKFLOW.md', 'WORKFLOW.md', false],
  ['.aiignore', 'aiignore', false],
  ['.cursorignore', 'aiignore', false],
  ['.gitignore', 'gitignore', false],
  ['docs/HISTORY.md', 'docs/HISTORY.md', true],
  ['tools/xtask/Cargo.toml', 'tools/xtask/Cargo.toml', false],
  ['tools/xtask/src/main.rs', 'tools/xtask/src/main.rs', false],
]

const IGNORED_DIRS = new Set([
  'target', 'build', 'dist', 'out', 'node_modules', '.venv', 'venv',
  '__pycache__', '.git', '.idea', '.vscode', 'coverage', '.next', '.nuxt',
  'vendor', '.gradle',
])

const MAX_SCAN_VISITED = 20_000
const MAX_SCRIPT_FILES = 200
const MAX_TEXT_BYTES = 1024 * 1024

/** A file-operation failure with a machine-readable code. */
export class ScaffoldError extends Error {
  /**
   * @param {string} code - stable error code.
   * @param {string} message - human-readable message.
   * @param {unknown} [details] - optional payload for the panel.
   */
  constructor(code, message, details = undefined) {
    super(message)
    this.name = 'ScaffoldError'
    this.code = code
    this.details = details
  }
}

/**
 * Read the scaffold status of one directory.
 * @param {string} dir - absolute, existing project directory.
 * @returns {Promise<object>} status payload for the panel.
 */
export async function readState(dir) {
  if (!(await isDirectory(dir))) throw new ScaffoldError('not-a-directory', `Not a directory: ${dir}`)

  const files = []
  for (const relative of REQUIRED_FILES) {
    const absolute = path.join(dir, relative)
    try {
      const stat = await fs.stat(absolute)
      files.push({ path: relative, exists: stat.isFile(), bytes: stat.size })
    } catch {
      files.push({ path: relative, exists: false, bytes: 0 })
    }
  }

  let agentsText = null
  try {
    agentsText = await readText(path.join(dir, 'AGENTS.md'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const agentsLines = agentsText === null ? 0 : countLines(agentsText)
  const passport = agentsText === null ? emptyPassport() : parsePassport(agentsText)
  const placeholders = Object.values(passport).filter(isPlaceholder).length

  const stacks = []
  if (await exists(path.join(dir, 'Cargo.toml'))) stacks.push('rust')
  if (await exists(path.join(dir, 'package.json'))) stacks.push('web')
  if (await exists(path.join(dir, 'build.gradle.kts')) || await exists(path.join(dir, 'build.gradle'))) {
    stacks.push('android')
  }

  const aiignore = await readOptional(path.join(dir, '.aiignore'))
  const cursorignore = await readOptional(path.join(dir, '.cursorignore'))

  return {
    files,
    agents: {
      exists: agentsText !== null,
      lines: agentsLines,
      limit: AGENTS_LIMIT,
      ok: agentsText !== null && agentsLines <= AGENTS_LIMIT,
      placeholders,
    },
    scripts: await scanScripts(dir),
    stacks,
    web: await detectWeb(dir),
    gatekeeper: await detectGatekeeper(dir),
    passport,
    ignoresIdentical: aiignore !== null && cursorignore !== null && aiignore === cursorignore,
  }
}

/**
 * Patch the passport and hard-limit lines of an existing AGENTS.md.
 * @param {string} dir - project directory.
 * @param {object} settings - six passport fields.
 * @returns {Promise<string[]>} changed paths.
 */
export async function savePassport(dir, settings) {
  const values = normalizeSettings(settings)
  const agentsPath = path.join(dir, 'AGENTS.md')
  let text
  try {
    text = await readText(agentsPath)
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new ScaffoldError('agents-missing', 'AGENTS.md is missing; initialize the scaffold first')
    }
    throw error
  }

  const lines = text.split('\n')
  const fields = [
    ['name', 'Name'],
    ['mvp', 'MVP'],
    ['stack', 'Stack'],
    ['build', 'Build'],
    ['test', 'Test'],
    ['run', 'Run'],
  ]
  const missing = []
  for (const [key, label] of fields) {
    const pattern = new RegExp(`^\\s*-\\s+\\*\\*${label}:\\*\\*`)
    const index = lines.findIndex(line => pattern.test(line))
    if (index === -1) {
      missing.push(label)
      continue
    }
    lines[index] = `- **${label}:** \`${cleanValue(values[key])}\``
  }
  if (missing.length > 0) {
    throw new ScaffoldError('passport-missing', `AGENTS.md has no passport line(s): ${missing.join(', ')}`)
  }

  const header = lines.findIndex(line => line.includes('Hard limit:'))
  if (header !== -1) {
    lines[header] = '> Hard limit: 120 lines (gatekeeper-enforced). Keep the target below 100.'
  }

  await writeAtomic(agentsPath, lines.join('\n'))
  return ['AGENTS.md']
}

/**
 * Create the full scaffold in a clean directory.
 * @param {string} dir - project directory.
 * @param {object} settings - six passport fields.
 * @returns {Promise<string[]>} created paths.
 */
export async function initScaffold(dir, settings) {
  const values = normalizeSettings(settings)
  const agentsPath = path.join(dir, 'AGENTS.md')
  if (await exists(agentsPath)) {
    throw new ScaffoldError('already-initialized', 'AGENTS.md already exists; use Repair or Save passport')
  }
  for (const [relative] of STATIC_TEMPLATES) {
    if (await exists(path.join(dir, relative))) {
      throw new ScaffoldError('files-exist', `Target file already exists: ${relative}`)
    }
  }

  const created = []
  const agents = renderAgents(await readTemplate('AGENTS.md.tpl'), values)
  await writeNew(agentsPath, agents)
  created.push('AGENTS.md')

  for (const [relative, template, dated] of STATIC_TEMPLATES) {
    let content = await readTemplate(template)
    if (dated) content = renderHistory(content, isoDate())
    await writeNew(path.join(dir, relative), content)
    created.push(relative)
  }
  return created
}

/**
 * Create only the missing scaffold files; never overwrite.
 * @param {string} dir - project directory.
 * @returns {Promise<string[]>} created paths.
 */
export async function repairScaffold(dir) {
  if (!(await exists(path.join(dir, 'AGENTS.md')))) {
    throw new ScaffoldError('agents-missing', 'AGENTS.md is missing; use Initialize scaffold')
  }

  const created = []
  for (const [relative, template, dated] of STATIC_TEMPLATES) {
    const absolute = path.join(dir, relative)
    if (await exists(absolute)) continue
    let content = await readTemplate(template)
    if (dated) content = renderHistory(content, isoDate())
    await writeNew(absolute, content)
    created.push(relative)
  }
  return created
}

/**
 * Overwrite the gatekeeper with this package's std-only implementation.
 * @param {string} dir - project directory.
 * @returns {Promise<string[]>} changed paths.
 */
export async function updateGatekeeper(dir) {
  const changed = []
  for (const relative of ['tools/xtask/Cargo.toml', 'tools/xtask/src/main.rs']) {
    await writeAtomic(path.join(dir, relative), await readTemplate(relative))
    changed.push(relative)
  }
  return changed
}

/** Validate and normalize the six passport fields. */
function normalizeSettings(settings) {
  if (typeof settings !== 'object' || settings === null) {
    throw new ScaffoldError('settings-invalid', 'Passport settings are required')
  }
  const pick = key => (typeof settings[key] === 'string' ? settings[key].trim() : '')
  const name = pick('name')
  const mvp = pick('mvp')
  const stack = pick('stack')
  if (name === '' || mvp === '' || stack === '') {
    throw new ScaffoldError('settings-invalid', 'Name, MVP and Stack are required')
  }
  return {
    name,
    mvp,
    stack,
    build: pick('build') || '—',
    test: pick('test') || '—',
    run: pick('run') || '—',
  }
}

/** One backtick-safe value for a Markdown line. */
function cleanValue(value) {
  return String(value).replace(/[\r\n]+/g, ' ').replace(/`/g, "'").trim()
}

/** Extract the six passport values from AGENTS.md. */
function parsePassport(text) {
  return {
    name: passportValue(text, 'Name'),
    mvp: passportValue(text, 'MVP'),
    stack: passportValue(text, 'Stack'),
    build: passportValue(text, 'Build'),
    test: passportValue(text, 'Test'),
    run: passportValue(text, 'Run'),
  }
}

/** Read one passport line, stripping surrounding backticks. */
function passportValue(text, label) {
  const pattern = new RegExp(`^\\s*-\\s+\\*\\*${label}:\\*\\*\\s+(.*)$`, 'm')
  const match = pattern.exec(text)
  if (match === null) return ''
  let value = match[1].trim()
  if (value.length >= 2 && value.startsWith('`') && value.endsWith('`')) {
    value = value.slice(1, -1).trim()
  }
  return value
}

/** Whether a passport value is still a bracketed template placeholder. */
function isPlaceholder(value) {
  return /^\[[^\]]*\]$/.test(value)
}

/** Empty passport for a project without AGENTS.md. */
function emptyPassport() {
  return { name: '', mvp: '', stack: '', build: '', test: '', run: '' }
}

/** Match Rust `str::lines().count()` (no extra trailing line). */
function countLines(text) {
  if (text === '') return 0
  const lines = text.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines.length
}

/** Scan for forbidden `.sh` / `.py` files, skipping generated areas. */
async function scanScripts(dir) {
  const state = { visited: 0, files: [], truncated: false }
  await walkScripts(dir, dir, state, 0)
  return {
    count: state.files.length,
    files: state.files.slice(0, 20),
    truncated: state.truncated,
  }
}

/** Recursive helper for `scanScripts`. */
async function walkScripts(base, directory, state, depth) {
  if (depth > 32 || state.files.length >= MAX_SCRIPT_FILES) {
    if (state.files.length >= MAX_SCRIPT_FILES) state.truncated = true
    return
  }
  let entries
  try {
    entries = await fs.readdir(directory, { withFileTypes: true })
  } catch {
    return
  }
  entries.sort((left, right) => left.name.localeCompare(right.name))
  for (const entry of entries) {
    if (state.visited >= MAX_SCAN_VISITED) {
      state.truncated = true
      return
    }
    state.visited += 1
    if (entry.isSymbolicLink()) continue
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) await walkScripts(base, absolute, state, depth + 1)
    } else if (entry.isFile()) {
      const extension = path.extname(entry.name).toLowerCase()
      if (extension === '.sh' || extension === '.py') {
        state.files.push(path.relative(base, absolute).replace(/\\/g, '/'))
        if (state.files.length >= MAX_SCRIPT_FILES) state.truncated = true
      }
    }
  }
}

/** Inspect the project's gatekeeper source for the expected contract. */
async function detectGatekeeper(dir) {
  const text = await readOptional(path.join(dir, 'tools/xtask/src/main.rs'))
  if (text === null) {
    return { present: false, current: false, agentsLimit: null, supportsClean: false }
  }
  const limit = /AGENTS_LIMIT\s*:\s*usize\s*=\s*(\d+)/.exec(text)
  const agentsLimit = limit === null ? null : Number(limit[1])
  const supportsClean = /["']clean["']/.test(text)
  return {
    present: true,
    agentsLimit,
    supportsClean,
    current: agentsLimit === AGENTS_LIMIT && supportsClean,
  }
}

/** Check the Web stack standard: Vite + TypeScript strict + Vitest. */
async function detectWeb(dir) {
  const packagePath = path.join(dir, 'package.json')
  if (!(await exists(packagePath))) return { applicable: false }
  let pkg
  try {
    pkg = JSON.parse(await fs.readFile(packagePath, 'utf8'))
  } catch (error) {
    return {
      applicable: true,
      ok: false,
      error: `package.json: ${error instanceof Error ? error.message : String(error)}`,
      hasVite: false,
      hasTypescript: false,
      hasVitest: false,
      strict: false,
    }
  }
  const dependencies = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ])
  const hasVite = dependencies.has('vite')
  const hasTypescript = dependencies.has('typescript')
  const hasVitest = dependencies.has('vitest')
  const tsconfig = await readOptional(path.join(dir, 'tsconfig.json'))
  const strict = tsconfig !== null && /["']strict["']\s*:\s*true/.test(tsconfig)
  return {
    applicable: true,
    hasVite,
    hasTypescript,
    hasVitest,
    strict,
    ok: hasVite && hasTypescript && hasVitest && strict,
  }
}

/** Create a new file and its parent directories, refusing to overwrite. */
async function writeNew(absolute, content) {
  await fs.mkdir(path.dirname(absolute), { recursive: true })
  await fs.writeFile(absolute, content, { encoding: 'utf8', flag: 'wx' })
}

/** Write at a temporary path and rename it over the target. */
async function writeAtomic(absolute, content) {
  await fs.mkdir(path.dirname(absolute), { recursive: true })
  const temp = `${absolute}.scaffold-studio-${process.pid}-${Date.now()}.tmp`
  try {
    await fs.writeFile(temp, content, 'utf8')
    try {
      await fs.rename(temp, absolute)
    } catch (error) {
      if (error.code === 'EEXIST' || error.code === 'EPERM' || error.code === 'EACCES') {
        await fs.rm(absolute, { force: true })
        await fs.rename(temp, absolute)
      } else {
        throw error
      }
    }
  } catch (error) {
    await fs.rm(temp, { force: true }).catch(() => {})
    throw error
  }
}

/** Read a UTF-8 text file with a size cap. */
async function readText(absolute) {
  const stat = await fs.stat(absolute)
  if (!stat.isFile()) throw new ScaffoldError('not-a-file', `Not a file: ${absolute}`)
  if (stat.size > MAX_TEXT_BYTES) {
    throw new ScaffoldError('file-too-large', `File is larger than 1 MiB: ${absolute}`)
  }
  return fs.readFile(absolute, 'utf8')
}

/** Read a text file, or `null` when it is absent. */
async function readOptional(absolute) {
  try {
    return await readText(absolute)
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

/** Whether a path exists (any file type). */
async function exists(absolute) {
  try {
    await fs.stat(absolute)
    return true
  } catch {
    return false
  }
}

/** Whether a path exists and is a directory. */
async function isDirectory(absolute) {
  try {
    return (await fs.stat(absolute)).isDirectory()
  } catch {
    return false
  }
}

/** Current UTC date as `YYYY-MM-DD`. */
function isoDate() {
  return new Date().toISOString().slice(0, 10)
}
