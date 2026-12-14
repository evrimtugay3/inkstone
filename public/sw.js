// Build injects a list of packaged assets. Never cache API responses or the sign-in form.
const library = /* BUILD_LIBRARY */ null
const publicCache = 'inkstone-shell-v2'
const prefix = 'inkstone-private-v2-'
const marker = '/.inkstone-library'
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

async function downloadMedia(cache) {
  const pack = await (await get('/recordings.bin')).arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', pack)
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  if (hash !== library.audioHash) throw new Error('An update is available. Reload and try again.')
  let offset = 0
  for (const [url, size] of library.clips) {
    const body = pack.slice(offset, offset + size)
    const headers = {
      'Content-Type': url.endsWith('.webp') ? 'image/webp' : 'audio/mpeg',
      'Content-Length': size,
      'Accept-Ranges': 'bytes',
    }
    await cache.put(url, new Response(body, { headers }))
    offset += size
  }
}

async function enable() {
  if (!library) throw new Error('Offline downloads need an application build.')
  const started = Date.now()
  const page = await get('/')
  const ttl = Number(page.headers.get('X-Inkstone-Session-Seconds'))
  if (!(ttl > 0)) {
    await disable()
    throw new Error('Sign in again before downloading.')
  }
  const name = prefix + library.revision
  const prior = await selected()
  const cache = await caches.open(name)
  try {
    const complete = name === prior?.name && (await cache.keys()).length === paths.size + 1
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
      await downloadMedia(cache)
      await cache.put('/', page)
    }
    // Only publish a complete download. An interrupted upgrade leaves the old copy intact.
    const meta = await caches.open(publicCache)
    await meta.put(marker, Response.json({ name, until: started + ttl * 1000 }))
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
  if (!port || !['enable', 'disable'].includes(command)) return
  event.waitUntil(
    serialize(command === 'enable' ? enable : disable).then(
      () => port.postMessage({ ok: true }),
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

async function respond(request, path, navigation) {
  let response
  try {
    response = await fetch(request)
  } catch {
    const current = await selected()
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
  return response
}
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const navigation = request.mode === 'navigate' && ['/', '/index.html'].includes(url.pathname)
  if (navigation || paths.has(url.pathname))
    event.respondWith(respond(request, url.pathname, navigation))
})
