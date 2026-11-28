/**
 * Read and render the scaffold template files that ship inside this package.
 *
 * Templates stay as files (not JavaScript strings) so the generated
 * `tools/xtask/src/main.rs` is exactly reviewable. The directory is located by
 * walking up from this module, which works both in `src/` tests and in the
 * Vite-built `dist/` bundle.
 */
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

let cachedRoot

/** Locate the package's `templates/` directory from the current module. */
async function templateRoot() {
  if (cachedRoot !== undefined) return cachedRoot
  let directory = path.dirname(fileURLToPath(import.meta.url))
  for (let depth = 0; depth < 8; depth += 1) {
    const candidate = path.join(directory, 'templates')
    try {
      if ((await stat(path.join(candidate, 'AGENTS.md.tpl'))).isFile()) {
        cachedRoot = candidate
        return cachedRoot
      }
    } catch {
      // Keep walking toward the package root.
    }
    const parent = path.dirname(directory)
    if (parent === directory) break
    directory = parent
  }
  throw new Error('Scaffold templates directory not found')
}

/**
 * Read one template relative to `templates/`.
 * @param {string} relative - path such as `AGENTS.md.tpl` or `tools/xtask/src/main.rs`.
 * @returns {Promise<string>} template text.
 */
export async function readTemplate(relative) {
  return readFile(path.join(await templateRoot(), relative), 'utf8')
}

/**
 * Fill the passport placeholders of `AGENTS.md.tpl`.
 * @param {string} template - template text.
 * @param {{ name: string, mvp: string, stack: string, build: string, test: string, run: string }} settings
 * @returns {string} rendered AGENTS.md.
 */
export function renderAgents(template, settings) {
  const values = {
    NAME: clean(settings.name),
    MVP: clean(settings.mvp),
    STACK: clean(settings.stack),
    BUILD: clean(settings.build),
    TEST: clean(settings.test),
    RUN: clean(settings.run),
  }
  return template.replace(/{{(NAME|MVP|STACK|BUILD|TEST|RUN)}}/g, (_, key) => values[key])
}

/**
 * Fill the date placeholder of `docs/HISTORY.md`.
 * @param {string} template - template text.
 * @param {string} date - ISO date (`YYYY-MM-DD`).
 * @returns {string} rendered history file.
 */
export function renderHistory(template, date) {
  return template.replace(/{{DATE}}/g, date)
}

/** Normalize one passport value for a backtick-quoted Markdown line. */
function clean(value) {
  if (typeof value !== 'string') return '—'
  const text = value.replace(/[\r\n]+/g, ' ').replace(/`/g, "'").trim()
  return text === '' ? '—' : text
}
