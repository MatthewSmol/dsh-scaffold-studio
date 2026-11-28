/**
 * HTTP API for the Scaffold Studio panel.
 *
 * The route is exact, POST-only, and token-gated. It accepts only targets
 * inside a registered workspace and serializes operations per directory.
 */
import { promises as fs } from 'node:fs'
import path from 'node:path'
import {
  ScaffoldError,
  initScaffold,
  readState,
  repairScaffold,
  savePassport,
  updateGatekeeper,
} from './scaffold.js'
import { runGate } from './runner.js'

/** Header carrying the per-process panel token. */
export const TOKEN_HEADER = 'x-scaffold-studio-token'

/** Route path, also injected into the page global. */
export const ROUTE_PATH = '/scaffold-studio/api'

const MAX_BODY_BYTES = 64 * 1024
const OPS = new Set(['state', 'save', 'init', 'repair', 'updateGate', 'gate', 'clean'])

/** An API-level failure with an HTTP status. */
class ApiError extends Error {
  /**
   * @param {number} status - HTTP status.
   * @param {string} code - stable error code.
   * @param {string} message - human-readable message.
   */
  constructor(status, code, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/**
 * Create the API bound to one Host context.
 * @param {object} ctx - Cordis context with optional workspace services.
 * @returns {{ execute: Function, handleRequest: Function }} API surface.
 */
export function createApi(ctx) {
  const locks = new Set()

  const workspaces = () => {
    const registry = ctx.get?.('workspaceRegistry')
    if (registry === undefined || registry === null || typeof registry.list !== 'function') return []
    try {
      return registry.list().map(workspace => ({
        id: String(workspace.id),
        path: String(workspace.path),
        title: typeof workspace.title === 'string' ? workspace.title : String(workspace.path),
        updatedAt: typeof workspace.updatedAt === 'string' ? workspace.updatedAt : '',
      }))
    } catch {
      return []
    }
  }

  const fallbackDirectory = () => {
    const service = ctx.get?.('workingDirectory')
    return typeof service?.defaultDirectory === 'string' && service.defaultDirectory !== ''
      ? service.defaultDirectory
      : undefined
  }

  async function resolveTarget(requested) {
    const list = workspaces()
    const roots = []
    for (const workspace of list) {
      try {
        roots.push({ ...workspace, real: await fs.realpath(workspace.path) })
      } catch {
        // A workspace whose directory is currently missing cannot be a target.
      }
    }

    let candidate
    if (typeof requested === 'string' && requested.trim() !== '') {
      if (!path.isAbsolute(requested)) throw new ApiError(400, 'invalid-dir', 'Target directory must be absolute')
      candidate = requested
    } else {
      const fallback = fallbackDirectory()
      if (fallback !== undefined) {
        try {
          const realFallback = await fs.realpath(fallback)
          if (roots.some(root => realFallback === root.real || realFallback.startsWith(root.real + path.sep))) {
            candidate = fallback
          }
        } catch {
          // Fall back to the first registered workspace.
        }
      }
      if (candidate === undefined) candidate = roots[0]?.path
    }
    if (candidate === undefined) throw new ApiError(400, 'no-workspace', 'No registered workspace is available')

    let real
    try {
      real = await fs.realpath(candidate)
    } catch {
      throw new ApiError(400, 'missing-directory', `Directory does not exist: ${candidate}`)
    }
    const stat = await fs.stat(real)
    if (!stat.isDirectory()) throw new ApiError(400, 'not-a-directory', `Not a directory: ${real}`)

    const allowed = roots.some(root => real === root.real || real.startsWith(root.real + path.sep))
    if (!allowed) {
      throw new ApiError(403, 'outside-workspace', 'Target directory is outside every registered workspace')
    }
    return { dir: real, list }
  }

  async function execute(op, payload = {}, signal = undefined) {
    if (typeof op !== 'string' || !OPS.has(op)) {
      throw new ApiError(400, 'unknown-op', `Unknown operation: ${String(op)}`)
    }
    const target = await resolveTarget(payload?.dir)
    const dir = target.dir

    if (op === 'state') {
      return { ok: true, ...(await readState(dir)), workspaces: target.list, dir }
    }

    if (locks.has(dir)) {
      throw new ApiError(409, 'busy', 'Another scaffolding operation is already running for this directory')
    }
    locks.add(dir)
    try {
      if (op === 'gate' || op === 'clean') {
        const result = await runGate(dir, op, signal)
        let state = null
        try {
          state = { ...(await readState(dir)), workspaces: target.list, dir }
        } catch {
          // The command result is still useful when the status read fails.
        }
        return { ok: true, result, state }
      }

      if (op === 'save') {
        const changed = await savePassport(dir, payload?.settings)
        return { ok: true, changed, state: { ...(await readState(dir)), workspaces: target.list, dir } }
      }
      if (op === 'init') {
        const created = await initScaffold(dir, payload?.settings)
        return { ok: true, created, state: { ...(await readState(dir)), workspaces: target.list, dir } }
      }
      if (op === 'repair') {
        const created = await repairScaffold(dir)
        return { ok: true, created, state: { ...(await readState(dir)), workspaces: target.list, dir } }
      }
      const changed = await updateGatekeeper(dir)
      return { ok: true, changed, state: { ...(await readState(dir)), workspaces: target.list, dir } }
    } finally {
      locks.delete(dir)
    }
  }

  async function handleRequest(req, res, token) {
    const controller = new AbortController()
    res.on('close', () => {
      if (!res.writableEnded) controller.abort()
    })

    try {
      if (req.method !== 'POST') {
        send(res, 405, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST' } }, { allow: 'POST' })
        return
      }
      const provided = req.headers[TOKEN_HEADER]
      if (typeof provided !== 'string' || provided !== token) {
        send(res, 403, { ok: false, error: { code: 'forbidden', message: 'Bad or missing token' } })
        return
      }

      const raw = await readBody(req)
      let payload
      try {
        payload = JSON.parse(raw)
      } catch {
        throw new ApiError(400, 'bad-json', 'Request body must be JSON')
      }
      if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
        throw new ApiError(400, 'bad-request', 'Request body must be an object')
      }

      const result = await execute(payload.op, payload, controller.signal)
      if (!res.writableEnded && !res.destroyed) send(res, 200, result)
    } catch (error) {
      if (res.writableEnded || res.destroyed) return
      if (error instanceof ApiError) {
        send(res, error.status, { ok: false, error: { code: error.code, message: error.message } })
        return
      }
      if (error instanceof ScaffoldError) {
        send(res, scaffoldStatus(error.code), {
          ok: false,
          error: { code: error.code, message: error.message, details: error.details },
        })
        return
      }
      ctx.logger?.warn?.(`scaffold-studio: ${String(error)}`)
      send(res, 500, {
        ok: false,
        error: { code: 'internal', message: error instanceof Error ? error.message : String(error) },
      })
    }
  }

  return { execute, handleRequest }
}

/** Map a scaffold failure code to an HTTP status. */
function scaffoldStatus(code) {
  switch (code) {
    case 'already-initialized':
    case 'files-exist':
      return 409
    case 'settings-invalid':
    case 'passport-missing':
    case 'agents-missing':
    case 'not-a-directory':
    case 'not-a-file':
    case 'missing-directory':
    case 'invalid-dir':
    case 'no-workspace':
      return 400
    case 'file-too-large':
      return 413
    default:
      return 500
  }
}

/** Read the request body with a hard cap. */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let failed = false
    req.on('data', chunk => {
      if (failed) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        failed = true
        reject(new ApiError(413, 'body-too-large', 'Request body is larger than 64 KiB'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!failed) resolve(Buffer.concat(chunks).toString('utf8'))
    })
    req.on('error', error => {
      if (!failed) reject(error)
    })
  })
}

/** Send one JSON response. */
function send(res, status, payload, extra = {}) {
  if (res.writableEnded || res.destroyed) return
  const body = `${JSON.stringify(payload)}\n`
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extra,
  })
  res.end(body)
}
