import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

// Exercise the worker with a tiny authenticated download and no browser dependencies.
const script = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
const origin = 'https://study.example'
const clip = new Uint8Array([10, 20, 30, 40])
const library = {
  revision: 'test',
  integrity: {},
  files: ['/app.js'],
  clips: [['/audio/test.mp3', clip.length]],
  audioHash: createHash('sha256').update(clip).digest('hex'),
}

function worker(collections = new Map(), build = library) {
  const listeners = {}
  const connection = { online: true, session: true, broken: false }
  let now = 0
  const caches = {
    async keys() {
      return [...collections.keys()]
    },
    async delete(name) {
      return collections.delete(name)
    },
    async match(key, { cacheName }) {
      return collections.get(cacheName)?.get(key)?.clone()
    },
    async open(name) {
      if (!collections.has(name)) collections.set(name, new Map())
      const entries = collections.get(name)
      return {
        async keys() {
          return [...entries.keys()]
        },
        async match(key) {
          return entries.get(key)?.clone()
        },
        async delete(key) {
          entries.delete(key)
        },
        async put(key, value) {
          entries.set(key, value)
        },
        async add(key) {
          entries.set(key, await fetch(key))
        },
        async addAll(requests) {
          for (const req of requests) entries.set(new URL(req.url).pathname, await fetch(req))
        },
      }
    },
  }
  async function fetch(request) {
    if (!connection.online) throw TypeError('Offline')
    const path = typeof request === 'string' ? request : new URL(request.url).pathname
    if (path === '/offline.html') return new Response('Offline notice')
    if (!connection.session) return new Response('Sign in')
    if (path === '/')
      return new Response('Notebook', { headers: { 'X-Inkstone-Session-Seconds': '60' } })
    if (path === '/recordings.bin') return new Response(connection.broken ? 'broken' : clip)
    return new Response(path)
  }
  vm.runInNewContext(script.replace('/* BUILD_LIBRARY */ null', JSON.stringify(build)), {
    self: {
      location: { origin },
      addEventListener(type, handler) {
        listeners[type] = handler
      },
      skipWaiting() {},
    },
    Date: { now: () => now },
    fetch,
    crypto,
    caches,
    Headers,
    Response,
    URL,
    Request: class extends Request {
      constructor(path, options) {
        super(new URL(path, origin), options)
      }
    },
  })
  function trigger(type, event) {
    let result
    const respondWith = (promise) => {
      result = promise
    }
    listeners[type]({ ...event, respondWith, waitUntil: respondWith })
    return result
  }
  return {
    connection,
    collections,
    expire() {
      now = 61000
    },
    install: () => trigger('install', {}),
    async command(inkstone) {
      let ok
      await trigger('message', {
        data: { inkstone },
        ports: [
          {
            postMessage: (data) => {
              ok = data.ok
            },
          },
        ],
      })
      return ok
    },
    get(path, range) {
      const request = {
        method: 'GET',
        mode: path === '/' ? 'navigate' : 'same-origin',
        url: new URL(path, origin).href,
        headers: new Headers(range ? { Range: range } : {}),
      }
      return trigger('fetch', { request })
    },
  }
}

test('default offline fallback contains no protected content and API requests always bypass the cache', async () => {
  const w = worker()
  await w.install()
  w.connection.online = false
  assert.equal(await (await w.get('/')).text(), 'Offline notice')
  assert.equal(w.get('/api/state'), undefined)
  assert.equal(w.get('/api/session'), undefined)
  assert.equal(w.get('https://other.example/app.js'), undefined)
  assert.equal((await w.get('/app.js')).type, 'error')
})

test('a gated or incomplete download never publishes a private cache', async () => {
  const w = worker()
  await w.install()
  w.connection.session = false
  assert.equal(await w.command('enable'), false)
  w.connection.session = true
  w.connection.broken = true
  assert.equal(await w.command('enable'), false)
  assert.equal(w.collections.size, 1)
  w.connection.online = false
  assert.equal(await (await w.get('/')).text(), 'Offline notice')
})

test('opted-in browser can read the downloaded app and request audio ranges until expiry', async () => {
  const w = worker()
  await w.install()
  assert.equal(await w.command('enable'), true)
  w.connection.online = false
  assert.equal(await (await w.get('/')).text(), 'Notebook')
  assert.equal(await (await w.get('/app.js')).text(), '/app.js')
  const mp3 = await w.get('/audio/test.mp3', 'bytes=1-2')
  assert.equal(mp3.status, 206)
  assert.equal(mp3.headers.get('Content-Range'), 'bytes 1-2/4')
  assert.deepEqual([...new Uint8Array(await mp3.arrayBuffer())], [20, 30])
  assert.equal((await w.get('/audio/test.mp3', 'bytes=5-')).status, 416)
  w.expire()
  assert.equal(await (await w.get('/')).text(), 'Offline notice')
  assert.equal((await w.get('/app.js')).type, 'error')
})

test('online sign-in page and explicit opt-out both revoke cached access', async () => {
  const w = worker()
  await w.install()
  assert.equal(await w.command('enable'), true)
  assert.equal(await w.command('disable'), true)
  assert.equal(w.collections.size, 1)
  assert.equal(await w.command('enable'), true)
  w.connection.session = false
  assert.equal(await (await w.get('/')).text(), 'Sign in')
  w.connection.online = false
  assert.equal(await (await w.get('/')).text(), 'Offline notice')
  assert.equal(w.collections.size, 1)
})

test('an interrupted upgrade retains the previous edition, then replaces it on a successful retry', async () => {
  const old = worker()
  await old.install()
  assert.equal(await old.command('enable'), true)
  const current = worker(old.collections, { ...library, revision: 'new' })
  await current.install()
  current.connection.broken = true
  assert.equal(await current.command('enable'), false)
  current.connection.online = false
  assert.equal(await (await current.get('/')).text(), 'Notebook')
  assert.ok(current.collections.has('inkstone-private-v2-test'))
  current.connection.online = true
  current.connection.broken = false
  assert.equal(await current.command('enable'), true)
  assert.equal(current.collections.has('inkstone-private-v2-test'), false)
  const downloaded = current.collections.get('inkstone-private-v2-new')
  downloaded.delete('/app.js')
  assert.equal(await current.command('enable'), true)
  assert.ok(downloaded.has('/app.js'))
  current.connection.session = false
  assert.equal(await current.command('enable'), false)
  current.connection.online = false
  assert.equal(await (await current.get('/')).text(), 'Offline notice')
})

test('illustrations and narration retain their types and boundaries in a mixed offline pack', async () => {
  const w = worker(new Map(), {
    ...library,
    clips: [
      ['/books/page.webp', 1],
      ['/books/page.mp3', 2],
      ['/daily/food.webp', 1],
    ],
  })
  await w.install()
  assert.equal(await w.command('enable'), true)
  w.connection.online = false
  for (const [name, type, bytes] of [
    ['/books/page.webp', 'image/webp', [10]],
    ['/books/page.mp3', 'audio/mpeg', [20, 30]],
    ['/daily/food.webp', 'image/webp', [40]],
  ]) {
    const res = await w.get(name)
    assert.equal(res.headers.get('content-type'), type)
    assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], bytes)
  }
})
