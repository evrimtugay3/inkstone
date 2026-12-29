// Build injects the allowed study assets. Keep login, notebook and draft data out.
const library = /* BUILD_LIBRARY */ null
const publicCache = 'inkstone-shell-v2'
const prefix = 'inkstone-private-v2-'
const marker = '/.inkstone-library'
// Each title has its own opt-in cache. Preserve the original SIN 123 keys.
// The private prefix lets disable(), logout and profile changes remove them all.
const books = new Map()
for (const [id, pages] of [
  ['sin123', 141],
  ['sin107-1', 149],
  ['sin107-2', 151],
]) {
  books.set(id, {
    pages,
    marked: id === 'sin123',
    base: '/api/textbooks/' + id + '/',
    cacheName: prefix + id + '-v1',
    marker: '/.inkstone-' + id,
  })
}
function pageBook(path) {
  const match = /^\/api\/textbooks\/([^/]+)\/([1-9]\d{0,2})(-marked)?\.webp$/.exec(path)
  if (!match) return
  const book = books.get(match[1])
  if (book && Number(match[2]) <= book.pages && (!match[3] || book.marked)) return book
}
const paths = new Set([...(library?.files ?? []), ...(library?.clips ?? []).map(([url]) => url)])

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(publicCache)
      await cache.add('/offline.html')
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([caches.delete('inkstone-offline-v1'), self.clients.claim()]))
})

async function selected() {
  const response = await caches.match(marker, { cacheName: publicCache })
  return response?.json()
}
async function prune(keep) {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== keep) await caches.delete(key)
  }
}
async function disable() {
  const cache = await caches.open(publicCache)
  await cache.delete(marker)
  await prune()
}

async function get(path) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
  })
  if (!response.ok) throw new Error('Offline resource unavailable.')
  return response
}

async function bookOwner(current) {
  if (!(current?.until > Date.now()) || !current.name?.startsWith(prefix)) return null
  const page = await caches.match('/', { cacheName: current.name })
  return page?.headers.get('X-Inkstone-Notebook')
}
async function savedFor(book, notebook) {
  const owner = await caches.match(book.marker, { cacheName: book.cacheName })
  return !!notebook && (await owner?.text()) === notebook
}
async function checkLogin(notebook) {
  const session = await get('/')
  if (
    session.headers.get('X-Inkstone-Notebook') !== notebook ||
    !(Number(session.headers.get('X-Inkstone-Session-Seconds')) > 0)
  )
    throw Error('Sign in again before downloading.')
}

async function textbook({ inkstone, notebook, book: id = 'sin123', markedPages }, progress) {
  const book = books.get(id)
  if (!book || !notebook || (await bookOwner(await selected())) !== notebook)
    throw Error('Offline study is unavailable.')
  if (inkstone === 'book-disable') {
    await caches.delete(book.cacheName)
    return
  }
  // Accept page numbers only, never a URL or the original PDF.
  if (!book.marked && markedPages === undefined) markedPages = []
  if (
    !Array.isArray(markedPages) ||
    markedPages.length > (book.marked ? book.pages : 0) ||
    new Set(markedPages).size !== markedPages.length ||
    !markedPages.every((p) => Number.isInteger(p) && p >= 1 && p <= book.pages)
  )
    throw Error('Invalid textbook index.')
  const files = [
    ...Array.from({ length: book.pages }, (_, i) => book.base + (i + 1) + '.webp'),
    ...markedPages.map((n) => book.base + n + '-marked.webp'),
  ]
  if (await savedFor(book, notebook)) {
    const cache = await caches.open(book.cacheName)
    const keys = new Set(
      (await cache.keys()).map((k) => new URL(k.url ?? k, self.location.origin).pathname),
    )
    if (files.every((f) => keys.has(f))) return true
  }
  if (inkstone === 'book-status') return false

  progress(1)
  await checkLogin(notebook)
  await caches.delete(book.cacheName)
  const cache = await caches.open(book.cacheName)
  try {
    // Bound memory and parallel requests. Finish the current batch before
    // cleanup, and publish the owner marker only after the final recheck.
    let count = 0
    for (let i = 0; i < files.length; i += 4) {
      const results = await Promise.allSettled(
        files.slice(i, i + 4).map(async (path) => {
          const response = await get(path)
          if (
            response.status !== 200 ||
            !response.headers.get('Content-Type')?.startsWith('image/webp')
          )
            throw Error('Missing textbook page.')
          await cache.put(path, response)
          progress((98 * ++count) / files.length)
        }),
      )
      if (results.some((r) => r.status === 'rejected')) throw Error('Incomplete textbook.')
    }
    await checkLogin(notebook)
    if ((await bookOwner(await selected())) !== notebook) throw Error('Offline session expired.')
    await cache.put(book.marker, new Response(notebook))
    progress(99)
  } catch (error) {
    await caches.delete(book.cacheName)
    throw error
  }
}

async function verified(pack) {
  const digest = await crypto.subtle.digest('SHA-256', pack)
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return hash === library.audioHash
}

// Older editions stored only individual clips. Rebuild in the new manifest's
// order, checking every boundary and the actual bytes before trusting them.
async function readClips(previous, pack, progress) {
  try {
    const cache = await caches.open(previous.name)
    let offset = 0
    for (let i = 0; i < library.clips.length; i += 16) {
      const batch = await Promise.all(
        library.clips.slice(i, i + 16).map(async ([path, size]) => {
          const hit = await cache.match(path)
          const bytes = hit?.ok && (await hit.arrayBuffer())
          return bytes?.byteLength === size ? new Uint8Array(bytes) : null
        }),
      )
      for (const bytes of batch) {
        if (!bytes) return false
        pack.set(bytes, offset)
        offset += bytes.length
      }
      progress(10 + (24 * offset) / pack.length)
    }
    return (await verified(pack)) && previous.until > Date.now()
  } catch {
    // A browser may evict or fail to read part of an existing cache.
    return false
  }
}

async function readPack(pack, progress, start) {
  const response = await get('/recordings.bin')
  const reader = response.body?.getReader()
  let offset = 0
  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        pack.set(value, offset)
        offset += value.length
        progress(start + ((60 - start) * offset) / pack.length)
      }
    } finally {
      reader.releaseLock()
    }
  } else {
    const bytes = new Uint8Array(await response.arrayBuffer())
    pack.set(bytes)
    offset = bytes.length
  }
  if (offset !== pack.length || !(await verified(pack)))
    throw new Error('An update is available. Reload and try again.')
}

async function downloadMedia(cache, previous, progress) {
  const pack = new Uint8Array(library.clips.reduce((n, [, size]) => n + size, 0))
  // The v2.8 marker has no audioHash. Always try its clips on the first upgrade.
  const reusable = previous && (!previous.audioHash || previous.audioHash === library.audioHash)
  if (!reusable || !(await readClips(previous, pack, progress))) {
    await readPack(pack, progress, reusable ? 34 : 10)
  }
  progress(60)
  let offset = 0,
    count = 0
  for (const [url, size] of library.clips) {
    const body = pack.subarray(offset, offset + size)
    const headers = {
      'Content-Type': url.endsWith('.webp') ? 'image/webp' : 'audio/mpeg',
      'Content-Length': size,
      'Accept-Ranges': 'bytes',
    }
    await cache.put(url, new Response(body, { headers }))
    offset += size
    progress(60 + (34 * ++count) / library.clips.length)
  }
}
// Cache only released revisions. Neither access roles, invitation tokens nor
// unpublished takes belong to the learner's offline copy.
const released = /^\/api\/studio\/approved\/(?:h2-)?p\d+-q\d+-[1-3]\/[a-f0-9]{32}$/
async function downloadTakes(cache, page, progress) {
  const notebook = page.headers.get('X-Inkstone-Notebook')
  const res = await fetch('/api/studio', {
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'X-Inkstone-Notebook': notebook },
  })
  if (!res.ok || !notebook) throw Error('Unable to check exam audio.')
  const { approved } = await res.json()
  const keep = new Set()
  const entries = Object.entries(approved)
  for (const [id, rev] of entries) {
    const path = '/api/studio/approved/' + id + '/' + rev
    if (!released.test(path)) throw Error('Unexpected exam audio path.')
    keep.add(path)
    if (!(await cache.match(path))) {
      const recording = await get(path)
      if (!recording.headers.get('Content-Type')?.startsWith('audio/wav'))
        throw Error('Missing recording.')
      await cache.put(path, recording)
    }
    progress(94 + (5 * keep.size) / entries.length)
  }
  await cache.put(
    '/api/studio',
    Response.json({ admin: false, offline: true, approved, invites: [], drafts: {}, busy: [] }),
  )
  for (const key of await cache.keys()) {
    const path = new URL(key.url ?? key, self.location.origin).pathname
    if (released.test(path) && !keep.has(path)) await cache.delete(key)
  }
}

async function enable(progress) {
  if (!library) throw new Error('Offline downloads need an application build.')
  progress(1)
  const started = Date.now()
  const page = await get('/')
  const ttl = Number(page.headers.get('X-Inkstone-Session-Seconds'))
  if (!(ttl > 0)) {
    await disable()
    throw new Error('Sign in again before downloading.')
  }
  const name = prefix + library.revision
  const notebook = page.headers.get('X-Inkstone-Notebook')
  let prior = await selected()
  if (prior) {
    const previousPage =
      prior.until > started &&
      prior.name?.startsWith(prefix) &&
      (await caches.match('/', { cacheName: prior.name }))
    // Never carry content over from a different notebook or an expired login.
    if (
      !notebook ||
      !previousPage ||
      previousPage.headers.get('X-Inkstone-Notebook') !== notebook
    ) {
      await disable()
      prior = null
    }
  }
  progress(4)
  const cache = await caches.open(name)
  try {
    const complete =
      name === prior?.name &&
      (await cache.keys()).filter((key) => {
        const path = new URL(key.url ?? key, self.location.origin).pathname
        return path === '/' || paths.has(path)
      }).length ===
        paths.size + 1
    if (!complete) {
      // An install can overlap a server upgrade. Reject a mixed set of files
      // rather than pairing old JavaScript with new styling or vice versa.
      await cache.addAll(
        library.files.map(
          (path) =>
            new Request(path, {
              cache: 'no-store',
              integrity: library.integrity[path],
            }),
        ),
      )
      progress(10)
      await downloadMedia(cache, prior, progress)
      await cache.put('/', page)
    }
    progress(94)
    if (library.studio) await downloadTakes(cache, page, progress)
    progress(99)
    // Only publish a complete download. An interrupted upgrade leaves the old copy intact.
    const until = started + ttl * 1000
    if (until <= Date.now()) throw Error('Sign in again before downloading.')
    const meta = await caches.open(publicCache)
    await meta.put(marker, Response.json({ name, until, audioHash: library.audioHash }))
  } catch (error) {
    if (name !== prior?.name) await caches.delete(name)
    throw error
  }
  if (prior?.name && prior.name !== name) await caches.delete(prior.name)
}

// Serialize opt-in and deletion across tabs, including when a download is in progress.
let update = Promise.resolve()
function serialize(task) {
  // The previous service worker can briefly remain alive during an upgrade.
  const result = update.then(() =>
    self.navigator?.locks ? self.navigator.locks.request('inkstone-library', task) : task(),
  )
  update = result.catch(() => {})
  return result
}
self.addEventListener('message', (event) => {
  const command = event.data?.inkstone
  const port = event.ports[0]
  const book = ['book-status', 'book-enable', 'book-disable'].includes(command)
  if (!port || (!book && !['enable', 'disable'].includes(command))) return
  // Older clients expect a single terminal message. Progress is opt-in.
  let last = 0
  const progress = (value) => {
    const n = Math.floor(value)
    if (!event.data.progress || n <= last || n > 99) return
    last = n
    port.postMessage({ progress: n })
  }
  event.waitUntil(
    serialize(
      book
        ? () => textbook(event.data, progress)
        : command === 'enable'
          ? () => enable(progress)
          : disable,
    ).then(
      (value) => port.postMessage({ ok: true, value }),
      () => port.postMessage({ ok: false }),
    ),
  )
})

async function audioRange(response, header) {
  const bytes = await response.arrayBuffer()
  const size = bytes.byteLength
  const match = /^bytes=(\d*)-(\d*)$/.exec(header)
  const first = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2] || 0))
  const last = match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
  if (first > last)
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } })
  const headers = new Headers(response.headers)
  headers.set('Content-Range', 'bytes ' + first + '-' + last + '/' + size)
  headers.set('Content-Length', String(last - first + 1))
  return new Response(bytes.slice(first, last + 1), { status: 206, headers })
}

async function respond(request, path, navigation, book) {
  let response
  try {
    response = await fetch(request)
  } catch {
    const current = await selected()
    if (book) {
      if (await savedFor(book, await bookOwner(current)))
        return (await caches.match(path, { cacheName: book.cacheName })) ?? Response.error()
      return Response.error()
    }
    if (current?.until > Date.now()) {
      const cached = await caches.match(navigation ? '/' : path, { cacheName: current.name })
      if (cached) {
        const range = request.headers.get('Range')
        return range && path.endsWith('.mp3') ? audioRange(cached, range) : cached
      }
    }
    if (navigation) return caches.match('/offline.html', { cacheName: publicCache })
    return Response.error()
  }
  // An online sign-in page or access denial always wins over a downloaded page.
  if (navigation && response.ok && !response.headers.has('X-Inkstone-Session-Seconds')) {
    await serialize(disable)
  }
  if (book && response.status === 401)
    await serialize(() => Promise.all([...books.values()].map((b) => caches.delete(b.cacheName))))
  return response
}
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const navigation = request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)
  const speech =
    library?.studio &&
    !request.headers.has('Authorization') &&
    (url.pathname === '/api/studio' || released.test(url.pathname))
  const book = !request.headers.has('Authorization') && pageBook(url.pathname)
  if (navigation || paths.has(url.pathname) || speech || book)
    event.respondWith(respond(request, url.pathname, navigation, book))
})
