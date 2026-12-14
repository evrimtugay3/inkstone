import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const script = readFileSync(new URL('../public/sync.js', import.meta.url), 'utf8')
const owner = 'inkstone.notebook.v3'
const permission = 'inkstone.offline.v3'
const pending = 'inkstone.pending.v3'
const header = 'X-Inkstone-Notebook'
const a = 'a'.repeat(32)
const b = 'b'.repeat(32)
const dbName = (id) => 'inkstone-device-v3-' + id
const snapshot = (notebook) => ({
  notebook,
  version: 0,
  data: { saved: ['茶'] },
  until: Date.now() + 60_000,
  dirty: true,
})

function storage() {
  const map = new Map()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  }
}

// One isolated tab. The mock server uses the cookie's current notebook, never
// the notebook supplied by a request, when choosing which data to return.
function tab(cookie = a) {
  const browser = { cookie, requests: [], databases: new Map(), body: '' }
  const window = new EventTarget()
  const document = Object.assign(new EventTarget(), {
    querySelector: () => null,
    createElement: () => ({}),
    body: { replaceChildren: (link) => (browser.body = link?.textContent ?? '') },
  })
  const local = storage()
  const session = storage()
  const indexedDB = {
    deleteDatabase(name) {
      browser.databases.delete(name)
      const request = {}
      queueMicrotask(() => request.onsuccess?.())
      return request
    },
    open(name) {
      const request = {}
      request.result = {
        close() {},
        transaction() {
          const tx = {
            objectStore: () => ({
              get: () => ({ result: browser.databases.get(name) }),
              put: (value) => browser.databases.set(name, value),
            }),
          }
          queueMicrotask(() => tx.oncomplete())
          return tx
        },
      }
      queueMicrotask(() => request.onsuccess())
      return request
    },
  }
  const navigator = { onLine: true }
  async function fetch(url, { method = 'GET', headers, body }) {
    browser.requests.push({ url, method, headers, body })
    if (!navigator.onLine) throw TypeError('Offline')
    if (browser.unauthorized) return new Response(null, { status: 401 })
    if (headers[header] && headers[header] !== browser.cookie)
      return new Response(null, { status: 412 })
    if (method === 'PUT') return Response.json({ version: 1 })
    return Response.json(
      { version: 0, data: null },
      { headers: { [header]: browser.cookie, 'X-Inkstone-Session-Seconds': '300' } },
    )
  }
  const context = {
    window,
    document,
    localStorage: local,
    sessionStorage: session,
    location: { replace: () => (browser.redirected = true) },
    indexedDB,
    navigator,
    fetch,
    Event,
    TypeError,
    Blob,
    setTimeout() {},
    clearTimeout() {},
  }
  const api = vm.runInNewContext(
    script.replace(/^export /gm, '') +
      '\n;({initialize, enqueue, flush, offlineEnabled, syncStatus, signOut})',
    context,
  )
  const state = { saved: [] }
  return {
    browser,
    window,
    navigator,
    local,
    session,
    state,
    api,
    start: () => api.initialize(state),
  }
}

test('a new notebook cannot inherit legacy or differently labelled pending work', async () => {
  const { browser, local, session, state, api, start } = tab(b)
  local.setItem(owner, 'locked:' + a)
  local.setItem(permission, a)
  local.setItem('inkstone.offline.v2', 'true')
  const edit = JSON.stringify(snapshot(a))
  session.setItem('inkstone.pending', edit)
  session.setItem(pending, edit)
  browser.databases.set('inkstone-device', snapshot(a))
  browser.databases.set(dbName(a), snapshot(a))
  await start()
  assert.equal(local.getItem(owner), b)
  assert.equal(local.getItem(permission), null)
  assert.equal(local.getItem('inkstone.offline.v2'), null)
  assert.equal(session.getItem('inkstone.pending'), null)
  assert.equal(session.getItem(pending), null)
  assert.equal(api.offlineEnabled(), false)
  assert.equal(browser.databases.size, 0)
  assert.equal(state.saved.length, 0)
  assert.equal(browser.requests.length, 1)
  assert.equal(browser.requests[0].headers['X-Inkstone-Client'], '3')
})

test('same-notebook reauthentication recovers edits and binds every later request', async () => {
  const { browser, window, local, session, state, api, start } = tab()
  local.setItem(owner, 'locked:' + a)
  session.setItem(pending, JSON.stringify(snapshot(a)))
  await start()
  assert.equal(state.saved[0], '茶')
  assert.equal(session.getItem(pending), null)
  window.dispatchEvent(new Event('focus'))
  await new Promise((resolve) => setImmediate(resolve))
  await api.signOut()
  assert.deepEqual(
    browser.requests.map((r) => [r.method, r.headers[header]]),
    [
      ['GET', undefined],
      ['PUT', a],
      ['GET', a],
      ['POST', a],
    ],
  )
  assert.equal(JSON.parse(browser.requests[1].body).version, 0)
  assert.equal(browser.requests[3].url, '/api/logout')
  assert.equal(local.getItem(owner), null)
})

test('a profile switch locks an old tab before it can save or sign out', async () => {
  const { browser, window, local, state, api, start } = tab()
  await start()
  local.setItem(owner, b)
  local.setItem(permission, b)
  window.dispatchEvent(Object.assign(new Event('storage'), { key: owner, newValue: b }))
  assert.match(browser.body, /Notebook changed/)
  state.saved.push('水')
  api.enqueue(state)
  assert.equal(await api.flush(), false)
  await assert.rejects(api.signOut())
  assert.equal(browser.requests.length, 1)
  assert.equal(local.getItem(permission), b)
})

test('a 412 from a cookie change or reset locks the form without reading a new notebook', async () => {
  const { browser, local, state, api, start } = tab()
  await start()
  browser.cookie = b
  state.saved.push('水')
  api.enqueue(state)
  assert.equal(await api.flush(), false)
  assert.equal(local.getItem(owner), 'locked:' + a)
  assert.equal(browser.requests.length, 2)
  assert.equal(browser.requests[1].headers[header], a)
  assert.match(browser.body, /Notebook changed/)
  assert.equal(state.saved.length, 0)
})

test('offline reading requires a matching notebook, consent and unexpired local record', async () => {
  for (const [profile, consent, copy, allowed] of [
    [a, a, snapshot(a), true],
    ['locked:' + a, a, snapshot(a), false],
    [a, b, snapshot(a), false],
    [a, a, snapshot(b), false],
    [a, a, { ...snapshot(a), until: 1 }, false],
  ]) {
    const { browser, navigator, local, state, api, start } = tab()
    local.setItem(owner, profile)
    local.setItem(permission, consent)
    browser.databases.set(dbName(a), copy)
    navigator.onLine = false
    if (allowed) {
      await start()
      assert.equal(state.saved[0], '茶')
      assert.equal(api.syncStatus(), 'offline')
    } else {
      await assert.rejects(start())
      assert.equal(state.saved.length, 0)
    }
  }
})

test('a missing notebook ID or a denied session cannot unlock the offline snapshot', async () => {
  for (const unauthorized of [true, false]) {
    const { browser, local, state, start } = tab('')
    browser.unauthorized = unauthorized
    local.setItem(owner, a)
    local.setItem(permission, a)
    browser.databases.set(dbName(a), snapshot(a))
    await assert.rejects(start())
    assert.equal(local.getItem(owner), 'locked:' + a)
    assert.equal(state.saved.length, 0)
    assert.equal(browser.requests.length, 1)
  }
})
