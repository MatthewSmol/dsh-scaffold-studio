/**
 * Project generator: copy `templates/` into `<target>/<name>`.
 *
 * The template ships unchanged; only the placeholders below are replaced.
 * Nothing is ever overwritten: an existing non-empty destination is refused.
 */
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** A generation failure with an HTTP status and a stable code. */
export class GenerateError extends Error {
  /**
   * @param {number} status - HTTP status to answer with.
   * @param {string} code - stable machine-readable code.
   * @param {string} message - human-readable message.
   */
  constructor(status, code, message) {
    super(message)
    this.name = 'GenerateError'
    this.status = status
    this.code = code
  }
}

/** Extensions copied byte-for-byte instead of being substituted as text. */
const BINARY_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.onnx', '.pdf'])

/** Resolve the package's `templates/` directory from this module. */
export async function templateRoot() {
  let directory = path.dirname(fileURLToPath(import.meta.url))
  for (let depth = 0; depth < 8; depth += 1) {
    const candidate = path.join(directory, 'templates')
    if (await isDirectory(candidate)) return candidate
    const parent = path.dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  throw new GenerateError(500, 'template-missing', 'The package templates directory was not found')
}

/**
 * Create one project from the shipped template.
 * @param {object} input - raw request payload.
 * @param {string} input.projectName - new folder name.
 * @param {string} input.targetDirectory - parent directory.
 * @param {string} [input.templateDirectory] - override, used by tests.
 * @returns {Promise<{ path: string, files: number }>} created project.
 */
export async function createProject(input) {
  const name = requireText(input?.projectName, 'projectName', 'Project name')
  const target = requireText(input?.targetDirectory, 'targetDirectory', 'Target directory')
  assertSafeName(name)

  const parent = path.resolve(target)
  const destination = path.join(parent, name)
  if (!isInside(parent, destination)) {
    throw new GenerateError(400, 'invalid-name', 'Project name must stay inside the target directory')
  }

  const template = input?.templateDirectory ? path.resolve(input.templateDirectory) : await templateRoot()
  if (!(await isDirectory(template))) {
    throw new GenerateError(500, 'template-missing', `Template directory not found: ${template}`)
  }
  if (await hasEntries(destination)) {
    throw new GenerateError(409, 'target-not-empty', `Directory is not empty: ${destination}`)
  }

  const values = placeholderValues(name)
  await fs.mkdir(parent, { recursive: true })
  // Creating the leaf ourselves makes two concurrent runs race safely: the
  // loser gets EEXIST instead of interleaving files into one directory.
  let owned = false
  try {
    await fs.mkdir(destination)
    owned = true
  } catch (error) {
    if (error?.code !== 'EEXIST') throw error
  }
  const files = await copyTree(template, destination, values)
  return { path: destination, files, owned }
}

/** Check the name and target for emptiness before touching the disk. */
function requireText(value, field, label) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new GenerateError(400, 'empty-field', `${label} is required`)
  }
  return value.trim()
}

/** Reject names that would escape the target directory or create nested paths. */
function assertSafeName(name) {
  if (name === '.' || name === '..' || /[\\/]/.test(name) || name.includes('\0')) {
    throw new GenerateError(400, 'invalid-name', 'Project name must be a single folder name')
  }
}

/** True when `child` resolves inside `parent`. */
function isInside(parent, child) {
  const relative = path.relative(parent, child)
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative)
}

/** Recursively copy `source` into `destination`, counting written files. */
async function copyTree(source, destination, values, depth = 0) {
  if (depth > 16) throw new GenerateError(500, 'template-too-deep', 'Template nesting is too deep')
  let written = 0
  const entries = await fs.readdir(source, { withFileTypes: true })
  for (const entry of entries) {
    const from = path.join(source, entry.name)
    const to = path.join(destination, entry.name)
    if (entry.isDirectory()) {
      await fs.mkdir(to)
      written += await copyTree(from, to, values, depth + 1)
      continue
    }
    if (!entry.isFile()) continue
    await writeOneFile(from, to, values)
    written += 1
  }
  return written
}

/** Copy one file, substituting placeholders in text files only. */
async function writeOneFile(from, to, values) {
  const extension = path.extname(from).toLowerCase()
  if (BINARY_EXTENSIONS.has(extension)) {
    await fs.copyFile(from, to)
    return
  }
  const text = await fs.readFile(from, 'utf8')
  await fs.writeFile(to, substitute(text, values), 'utf8')
}

/** Replace every known placeholder (`{{NAME}}` and friends) in one text. */
export function substitute(text, values) {
  return text.replace(/\{\{([A-Z][A-Z0-9_]*)\}\}/g, (match, key) => values[key] ?? match)
}

/** Placeholder values for one project name and today's date. */
export function placeholderValues(name) {
  const empty = '—'
  return {
    NAME: name,
    PROJECT_NAME: name,
    DATE: new Date().toISOString().slice(0, 10),
    MVP: empty,
    STACK: empty,
    BUILD: empty,
    TEST: empty,
    RUN: empty,
  }
}

/** True when the path is an existing directory. */
async function isDirectory(candidate) {
  try {
    return (await fs.stat(candidate)).isDirectory()
  } catch {
    return false
  }
}

/** True when the path exists and already contains at least one entry. */
export async function hasEntries(candidate) {
  try {
    return (await fs.readdir(candidate)).length > 0
  } catch {
    return false
  }
}
