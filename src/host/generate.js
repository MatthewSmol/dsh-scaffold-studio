/**
 * HTTP surface of the generator panel.
 *
 * One exact POST route, token-gated, accepting two operations:
 *   { op: 'create', projectName, targetDirectory }
 *   { op: 'pick-directory' }
 */
import { createProject, GenerateError } from './api.js'

/** Header carrying the per-process panel token. */
export const TOKEN_HEADER = 'x-scaffold-studio-token'

/** Route path, also injected into the page global. */
export const ROUTE_PATH = '/scaffold-studio/api'

const MAX_BODY_BYTES = 64 * 1024

/**
 * Build the request handler bound to one Host context.
 * @param {object} ctx - Cordis context (logger and optional directory picker).
 * @param {string} token - per-process secret.
 * @returns {(req: object, res: object) => Promise<void>} handler.
 */
export function createHandler(ctx, token) {
  return async function handleRequest(req, res) {
    try {
      if (req.method !== 'POST') {
        send(res, 405, fail('method-not-allowed', 'Use POST'), { allow: 'POST' })
        return
      }
      if (req.headers[TOKEN_HEADER] !== token) {
        send(res, 403, fail('forbidden', 'Bad or missing token'))
        return
      }

      const payload = parseBody(await readBody(req))
      if (payload.op === 'create') {
        const created = await createProject(payload)
        send(res, 200, { ok: true, path: created.path, files: created.files })
        return
      }
      if (payload.op === 'pick-directory') {
        const picked = await pickDirectory(ctx)
        if (picked === null) send(res, 200, { ok: false, error: fail('picker-unavailable', 'No native folder picker') })
        else send(res, 200, { ok: true, path: picked })
        return
      }
      send(res, 400, fail('unknown-op', 'Unknown operation'))
    } catch (error) {
      sendStatus(res, error, ctx)
    }
  }
}

/** Ask the Host directory picker for one native folder, or null when unsupported. */
export async function pickDirectory(ctx) {
  try {
    const picker = ctx.get?.('directoryPicker')
    const capability = picker?.capability?.()
    if (capability?.kind !== 'native' || typeof capability.pick !== 'function') return null
    const picked = await capability.pick()
    return typeof picked === 'string' && picked !== '' ? picked : null
  } catch {
    return null
  }
}

/** Answer a caught error with its HTTP status. */
function sendStatus(res, error, ctx) {
  if (error instanceof GenerateError) {
    send(res, error.status, fail(error.code, error.message))
    return
  }
  ctx?.logger?.warn?.(`scaffold-studio: ${String(error)}`)
  send(res, 500, fail('internal', error instanceof Error ? error.message : String(error)))
}

/** Parse the JSON body of one request. */
function parseBody(raw) {
  let payload
  try {
    payload = JSON.parse(raw)
  } catch {
    throw new GenerateError(400, 'bad-json', 'Request body must be JSON')
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new GenerateError(400, 'bad-request', 'Request body must be an object')
  }
  return payload
}

/** Read the request body with a hard size cap. */
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', chunk => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new GenerateError(413, 'body-too-large', 'Request body is larger than 64 KiB'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

/** Shape one failure payload; `reason` is the code the panel localizes. */
function fail(code, message) {
  return { ok: false, error: { code, reason: code, message } }
}

/** Send one JSON response. */
function send(res, status, payload, extra = {}) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extra,
  })
  res.end(`${JSON.stringify(payload)}\n`)
}
