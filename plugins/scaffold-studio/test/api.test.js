import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { createApi } from '../src/host/lib/api.js'

const SETTINGS = {
  name: 'Demo',
  mvp: 'Demo project',
  stack: 'Rust',
  build: 'cargo build',
  test: 'cargo test',
  run: 'cargo run',
}

async function makeApi(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'scaffold-api-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const ctx = {
    get(name) {
      if (name === 'workspaceRegistry') {
        return { list: () => [{ id: 'w1', path: dir, title: 'Test workspace', updatedAt: '' }] }
      }
      if (name === 'workingDirectory') return { defaultDirectory: dir }
      return undefined
    },
    logger: { info() {}, warn() {} },
  }
  return { api: createApi(ctx), dir }
}

function fakeRequest(body, token) {
  const request = Readable.from([Buffer.from(JSON.stringify(body))])
  request.method = 'POST'
  request.headers = { 'x-scaffold-studio-token': token }
  return request
}

function fakeResponse() {
  return {
    status: 0,
    headers: null,
    body: '',
    writableEnded: false,
    on() {},
    writeHead(status, headers) {
      this.status = status
      this.headers = headers
    },
    end(body) {
      this.body = body ?? ''
      this.writableEnded = true
    },
  }
}

test('state, init, and save work through the API', async t => {
  const { api, dir } = await makeApi(t)
  const state = await api.execute('state', { dir })
  assert.equal(state.ok, true)
  assert.equal(state.files.length, 8)
  assert.equal(state.dir, dir)

  const init = await api.execute('init', { dir, settings: SETTINGS })
  assert.equal(init.ok, true)
  assert.equal(init.created.length, 8)

  const save = await api.execute('save', { dir, settings: { ...SETTINGS, name: 'Changed' } })
  assert.equal(save.ok, true)
  assert.equal(save.state.passport.name, 'Changed')
})

test('unknown operations and outside targets are rejected', async t => {
  const { api, dir } = await makeApi(t)
  await assert.rejects(api.execute('nope', { dir }), error => error.code === 'unknown-op')
  await assert.rejects(api.execute('state', { dir: path.dirname(dir) }), error => error.code === 'outside-workspace')
  await assert.rejects(api.execute('state', { dir: path.join(dir, 'missing') }), error => error.code === 'missing-directory')
})

test('the HTTP handler rejects a bad token and accepts the right one', async t => {
  const { api, dir } = await makeApi(t)

  const denied = fakeResponse()
  await api.handleRequest(fakeRequest({ op: 'state', dir }, 'wrong'), denied, 'good')
  assert.equal(denied.status, 403)

  const accepted = fakeResponse()
  await api.handleRequest(fakeRequest({ op: 'state', dir }, 'good'), accepted, 'good')
  assert.equal(accepted.status, 200)
  const payload = JSON.parse(accepted.body)
  assert.equal(payload.ok, true)
  assert.equal(payload.dir, dir)
})

test('the HTTP handler rejects non-POST requests', async t => {
  const { api, dir } = await makeApi(t)
  const request = fakeRequest({ op: 'state', dir }, 'good')
  request.method = 'GET'
  const response = fakeResponse()
  await api.handleRequest(request, response, 'good')
  assert.equal(response.status, 405)
})
