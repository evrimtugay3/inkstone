import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { markedPages } from '../public/textbook-pages.js'
import {
  setStandardOffline,
  setTextbookOffline,
  standardOffline,
  textbookOffline,
} from '../public/textbook-offline.js'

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
  const connection = {
    online: true,
    session: true,
    broken: false,
    pack: clip,
    downloads: 0,
    notebook: 'a'.repeat(32),
    progress: [],
    approved: {},
    pages: [],
  }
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
    if (path.startsWith('/api/textbooks/')) {
      connection.pages.push(path)
      if (!connection.session) return new Response(null, { status: 401 })
      if (path === connection.interrupt) return new Response('Missing page')
      if (path === connection.switchAt) connection.notebook = 'b'.repeat(32)
      return new Response(path, { headers: { 'Content-Type': 'image/webp' } })
    }
    if (!connection.session) return new Response('Sign in')
    if (path === '/') {
      const headers = { 'X-Inkstone-Session-Seconds': '60' }
      if (connection.notebook) headers['X-Inkstone-Notebook'] = connection.notebook
      return new Response('Notebook', { headers })
    }
    if (path === '/recordings.bin') {
      connection.downloads++
      return new Response(connection.broken ? 'broken' : connection.pack)
    }
    if (path === '/api/studio') return Response.json({ approved: connection.approved })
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
    async command(inkstone, progress = false, options = {}) {
      let ok
      await trigger('message', {
        data: { inkstone, progress, markedPages, notebook: connection.notebook, ...options },
        ports: [
          {
            postMessage: (data) => {
              if ('progress' in data) connection.progress.push(data.progress)
              else ok = data.ok && (data.value ?? true)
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

const book = '/api/textbooks/sin123/'
const first = book + '1.webp'
const marked = book + markedPages[0] + '-marked.webp'
const standards = [
  { book: 'sin107-1', pages: 149 },
  { book: 'sin107-2', pages: 151 },
]
const standardPage = (id, n = 1) => '/api/textbooks/' + id + '/' + n + '.webp'

test('SIN 107 books need separate consent and use only their own unmarked scans', async () => {
  const w = worker()
  await w.install()
  assert.equal(await standardOffline(1), false)
  await assert.rejects(
    setStandardOffline(2, true, () => {}),
    /Download for offline use/,
  )
  await assert.rejects(
    setStandardOffline(3, false, () => {}),
    /Unknown textbook/,
  )
  assert.equal(await w.command('enable'), true)
  assert.equal(await w.command('book-enable', false, { book: 'sin107-3', markedPages: [] }), false)
  assert.deepEqual(w.connection.pages, [])
  for (const { book, pages } of standards) {
    const options = { book, markedPages: undefined }
    assert.equal(await w.command('book-status', false, options), false)
    assert.equal(await w.command('book-enable', false, { book, markedPages: [1] }), false)
    assert.equal(w.get('/api/textbooks/' + book + '/book.pdf', 'bytes=20-'), undefined)
    for (const page of [0, '01', '1-marked', pages + 1]) {
      assert.equal(w.get(standardPage(book, page)), undefined)
    }
    assert.deepEqual(w.connection.pages, [])
    assert.equal(await w.command('book-enable', true, options), true)
    assert.equal(await w.command('book-status', false, options), true)
    assert.equal(await w.command('book-enable', false, options), true)
    assert.deepEqual(
      w.connection.pages,
      Array.from({ length: pages }, (_, i) => standardPage(book, i + 1)),
    )
    assert.equal(w.connection.progress.at(-1), 99)
    w.connection.pages.length = 0
    w.connection.progress.length = 0
  }
  assert.equal(await w.command('book-status'), false)
  assert.equal(await w.command('book-enable'), true)
  w.connection.online = false
  for (const { book, pages } of standards) {
    const url = standardPage(book, pages)
    assert.equal(await (await w.get(url)).text(), url)
    assert.equal(await w.command('book-disable', false, { book }), true)
    assert.equal((await w.get(standardPage(book))).type, 'error')
    assert.equal(await (await w.get(marked)).text(), marked)
  }
})

test('a failed SIN 107 download leaves only the completed title readable', async () => {
  const w = worker()
  await w.install()
  await w.command('enable')
  const one = { book: 'sin107-1', markedPages: undefined }
  const two = { book: 'sin107-2', markedPages: undefined }
  await w.command('book-enable', false, one)
  w.connection.interrupt = standardPage(two.book, 151)
  assert.equal(await w.command('book-enable', false, two), false)
  w.connection.online = false
  assert.equal(await w.command('book-status', false, one), true)
  assert.equal(await w.command('book-status', false, two), false)
  assert.equal((await w.get(standardPage(two.book))).type, 'error')
})

test('SIN 123 needs independent consent and downloads exactly the plain and marked scans', async () => {
  const w = worker()
  await w.install()
  assert.equal(await textbookOffline(), false)
  await assert.rejects(setTextbookOffline(true), /Download for offline use/)
  assert.equal(await w.command('book-enable'), false)
  assert.equal(await w.command('enable'), true)
  assert.equal(await w.command('book-status'), false)
  assert.equal(await w.command('book-enable', false, { markedPages: ['book.pdf'] }), false)
  assert.equal(await w.command('book-enable', false, { notebook: 'b'.repeat(32) }), false)
  assert.deepEqual(w.connection.pages, [])
  w.connection.online = false
  assert.equal((await w.get(first)).type, 'error')
  assert.equal(w.get(book + 'book.pdf'), undefined)
  assert.equal(w.get(book + '142.webp'), undefined)
  w.connection.online = true
  assert.equal(await w.command('book-enable', true), true)
  assert.equal(await w.command('book-status'), true)
  assert.equal(await w.command('book-enable'), true)
  assert.deepEqual(w.connection.pages, [
    ...Array.from({ length: 141 }, (_, i) => book + (i + 1) + '.webp'),
    ...markedPages.map((p) => book + p + '-marked.webp'),
  ])
  const points = w.connection.progress
  assert.equal(points[0], 1)
  assert.equal(points.at(-1), 99)
  assert.ok(points.every((n, i) => Number.isInteger(n) && (!i || n > points[i - 1])))
  w.connection.online = false
  for (const url of [first, book + '141.webp', marked]) {
    assert.equal(await (await w.get(url)).text(), url)
  }
  assert.equal(await w.command('book-disable'), true)
  assert.equal((await w.get(first)).type, 'error')
  assert.equal(await (await w.get('/')).text(), 'Notebook')
})

test('interrupted or switched SIN 123 downloads never publish partial content', async () => {
  for (const mode of ['interrupt', 'switchAt']) {
    const w = worker()
    await w.install()
    await w.command('enable')
    w.connection[mode] = marked
    assert.equal(await w.command('book-enable'), false)
    assert.equal(w.collections.size, 2)
    w.connection.online = false
    assert.equal((await w.get(first)).type, 'error')
  }
})

test('upgrades preserve the current notebook’s textbook, sign-out and denial remove it', async () => {
  for (const mode of ['denied', 'disable', 'signin', 'different', 'expired']) {
    const w = worker()
    await w.install()
    await w.command('enable')
    await w.command('book-enable')
    for (const { book } of standards) {
      assert.equal(await w.command('book-enable', false, { book, markedPages: undefined }), true)
    }
    const newer = worker(w.collections, { ...library, revision: 'newer' })
    await newer.install()
    assert.equal(await newer.command('enable'), true)
    assert.equal(await newer.command('book-status'), true)
    for (const { book } of standards) {
      assert.equal(
        await newer.command('book-status', false, { book, markedPages: undefined }),
        true,
      )
    }
    assert.deepEqual(newer.connection.pages, [])
    if (mode === 'disable') await newer.command('disable')
    if (mode === 'expired') newer.expire()
    if (mode === 'different') {
      newer.connection.notebook = 'b'.repeat(32)
      await newer.command('enable')
    }
    if (mode === 'signin' || mode === 'denied') {
      newer.connection.session = false
      if (mode === 'signin') await newer.get('/')
      else assert.equal((await newer.get(first)).status, 401)
    }
    newer.connection.online = false
    assert.equal(await newer.command('book-status'), false, mode)
    assert.equal((await newer.get(marked)).type, 'error', mode)
    for (const { book } of standards) {
      assert.equal((await newer.get(standardPage(book))).type, 'error', mode)
      assert.equal(
        await newer.command('book-status', false, { book, markedPages: undefined }),
        false,
      )
    }
  }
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
  const pack = new Uint8Array([11, 22, 33, 44])
  const current = worker(old.collections, {
    ...library,
    revision: 'new',
    audioHash: createHash('sha256').update(pack).digest('hex'),
  })
  current.connection.pack = pack
  await current.install()
  current.connection.broken = true
  assert.equal(await current.command('enable'), false)
  current.connection.online = false
  assert.equal(await (await current.get('/')).text(), 'Notebook')
  assert.ok(current.collections.has('inkstone-private-v2-test'))
  current.connection.online = true
  current.connection.broken = false
  assert.equal(await current.command('enable'), true)
  assert.equal(current.connection.downloads, 2)
  assert.equal(current.collections.has('inkstone-private-v2-test'), false)
  const downloaded = current.collections.get('inkstone-private-v2-new')
  downloaded.delete('/app.js')
  assert.equal(await current.command('enable'), true)
  assert.ok(downloaded.has('/app.js'))
  assert.equal(current.connection.downloads, 2)
  current.connection.session = false
  assert.equal(await current.command('enable'), false)
  current.connection.online = false
  assert.equal(await (await current.get('/')).text(), 'Offline notice')
})

test('code-only upgrades reuse verified v2.8 clips, then subsequent editions without a pack request', async () => {
  const mixed = {
    ...library,
    studio: true,
    clips: [
      ['/books/pic.webp', 1],
      ['/exam-voices/line.mp3', 3],
    ],
  }
  const old = worker(new Map(), mixed)
  await old.install()
  assert.equal(await old.command('enable'), true)
  assert.equal(old.connection.downloads, 1)
  assert.deepEqual(old.connection.progress, [])
  const shell = old.collections.get('inkstone-shell-v2')
  const marker = '/.inkstone-library'
  const { name, until } = await shell.get(marker).clone().json()
  shell.set(marker, Response.json({ name, until }))
  for (const revision of ['next', 'newer']) {
    const current = worker(old.collections, { ...mixed, revision })
    await current.install()
    current.connection.broken = true
    assert.equal(await current.command('enable', true), true)
    assert.equal(current.connection.downloads, 0)
    const points = current.connection.progress
    assert.equal(points[0], 1)
    assert.equal(points.at(-1), 99)
    assert.ok(points.every((n, i) => Number.isInteger(n) && (!i || n > points[i - 1])))
    current.connection.online = false
    const image = await current.get('/books/pic.webp')
    assert.equal(image.headers.get('content-type'), 'image/webp')
    assert.deepEqual([...new Uint8Array(await image.arrayBuffer())], [10])
    const audio = await current.get('/exam-voices/line.mp3', 'bytes=0-1')
    assert.equal(audio.status, 206)
    assert.deepEqual([...new Uint8Array(await audio.arrayBuffer())], [20, 30])
  }
})

test('corrupt, missing, expired or differently owned cached clips require a fresh media pack', async () => {
  for (const change of ['corrupt', 'short', 'evicted', 'expired', 'profile', 'unknown']) {
    const old = worker()
    if (change === 'unknown') old.connection.notebook = ''
    await old.install()
    await old.command('enable')
    const previous = old.collections.get('inkstone-private-v2-test')
    if (change === 'corrupt')
      previous.set('/audio/test.mp3', new Response(new Uint8Array([1, 2, 3, 4])))
    if (change === 'short') previous.set('/audio/test.mp3', new Response('X'))
    if (change === 'evicted') previous.delete('/audio/test.mp3')
    const w = worker(old.collections, { ...library, revision: 'new' })
    await w.install()
    if (change === 'profile') w.connection.notebook = 'b'.repeat(32)
    if (change === 'expired') w.expire()
    assert.equal(await w.command('enable', true), true, change)
    assert.equal(w.connection.downloads, 1, change)
    assert.ok(w.connection.progress.includes(60))
    w.connection.online = false
    assert.deepEqual(new Uint8Array(await (await w.get('/audio/test.mp3')).arrayBuffer()), clip)
  }
})

test('when a studio fetch fails after local media reuse, the prior release remains available', async () => {
  const old = worker()
  await old.install()
  await old.command('enable')
  const w = worker(old.collections, { ...library, studio: true, revision: 'new' })
  await w.install()
  w.connection.approved = { 'p1-q1-1': 'a'.repeat(32) }
  // The mock returns text instead of a WAV for this newly released take.
  assert.equal(await w.command('enable', true), false)
  assert.equal(w.connection.downloads, 0)
  assert.ok(!w.collections.has('inkstone-private-v2-new'))
  w.connection.online = false
  assert.equal(await (await w.get('/')).text(), 'Notebook')
  assert.deepEqual(new Uint8Array(await (await w.get('/audio/test.mp3')).arrayBuffer()), clip)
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
