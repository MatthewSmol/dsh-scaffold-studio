/**
 * Spawn the project's Rust gatekeeper (`tools/xtask`) for `verify` or `clean`.
 *
 * The runner never keeps a child alive after the caller aborts or the timeout
 * expires, and it caps the returned output to keep the panel compact.
 */
import { spawn } from 'node:child_process'
import { access } from 'node:fs/promises'
import path from 'node:path'

const TIMEOUT_MS = 600_000
const MAX_LINES = 200
const MAX_BUFFERED_LINES = 2_000

/**
 * Run `cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- <command>`.
 * @param {string} dir - project directory.
 * @param {'verify'|'clean'} command - gatekeeper command.
 * @param {AbortSignal} [signal] - abort when the browser disconnects.
 * @returns {Promise<object>} compact command result.
 */
export async function runGate(dir, command, signal = undefined) {
  const manifest = path.join(dir, 'tools', 'xtask', 'Cargo.toml')
  try {
    await access(manifest)
  } catch {
    return {
      ok: false,
      code: 'gatekeeper-missing',
      command,
      exitCode: null,
      durationMs: 0,
      lines: [`tools/xtask/Cargo.toml not found in ${dir}`],
    }
  }

  const started = Date.now()
  return await new Promise((resolve) => {
    let settled = false
    let timedOut = false
    let aborted = false
    let lines = []
    let buffered = ''

    const child = spawn(
      'cargo',
      ['run', '--quiet', '--manifest-path', 'tools/xtask/Cargo.toml', '--', command],
      {
        cwd: dir,
        env: { ...process.env, NO_COLOR: '1', CARGO_TERM_COLOR: 'never', RUST_BACKTRACE: '0' },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    )

    const finish = result => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener?.('abort', onAbort)
      resolve(result)
    }

    const flush = () => {
      if (buffered.trim() !== '') {
        lines.push(buffered)
        buffered = ''
      }
    }

    const push = chunk => {
      buffered += chunk.toString()
      const parts = buffered.split('\n')
      buffered = parts.pop() ?? ''
      for (const line of parts) {
        if (line !== '') lines.push(line)
        if (lines.length > MAX_BUFFERED_LINES) lines = lines.slice(-MAX_BUFFERED_LINES)
      }
    }

    const onAbort = () => {
      aborted = true
      child.kill('SIGKILL')
    }

    child.stdout.on('data', push)
    child.stderr.on('data', push)

    if (signal !== undefined) {
      if (signal.aborted) onAbort()
      else signal.addEventListener('abort', onAbort, { once: true })
    }

    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGKILL')
    }, TIMEOUT_MS)

    child.on('error', error => {
      finish({
        ok: false,
        code: 'spawn-failed',
        command,
        exitCode: null,
        durationMs: Date.now() - started,
        lines: [`Could not start cargo: ${error.message}`],
      })
    })

    child.on('close', code => {
      flush()
      finish({
        ok: code === 0 && !timedOut && !aborted,
        code: timedOut ? 'timed-out' : aborted ? 'aborted' : code === 0 ? undefined : 'command-failed',
        command,
        exitCode: code,
        durationMs: Date.now() - started,
        lines: lines.slice(-MAX_LINES),
      })
    })
  })
}
