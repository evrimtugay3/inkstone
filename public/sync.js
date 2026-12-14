// The server owns one versioned notebook. A private browser can opt in to a
// persistent replica. Access keys, cookies and network responses never enter it.
const pendingKey = 'inkstone.pending'
const offlineKey = 'inkstone.offline.v2'
const logoutKey = 'inkstone.logout'
let version = 0,
  writing,
  latest,
  target,
  defaults,
  known = '',
  status = ''
let active = false,
  trusted = false,
  storageError = false
let disk = Promise.resolve()
let until = 0,
  expiryTimer,
  refreshId = 0

export const syncStatus = () => (storageError && status !== 'conflict' ? 'storage' : status)
export const offlineEnabled = () => trusted
function signal(value = status) {
  status = value
  document.dispatchEvent(new Event('sync'))
}

// One IndexedDB transaction replaces both the snapshot and its server revision.
// Serialize writes so a confirmation cannot pass an older pending edit.
function replica(value) {
  const operation = disk.then(
    () =>
      new Promise((resolve, reject) => {
        if (value === null) {
          const remove = indexedDB.deleteDatabase('inkstone-device')
          remove.onsuccess = () => resolve()
          remove.onerror = () => reject(remove.error)
          return
        }
        const open = indexedDB.open('inkstone-device', 1)
        open.onupgradeneeded = () => open.result.createObjectStore('notebook')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const tx = db.transaction('notebook', value === undefined ? 'readonly' : 'readwrite')
          const store = tx.objectStore('notebook')
          const request = value === undefined ? store.get('current') : store.put(value, 'current')
          tx.oncomplete = () => resolve(request.result)
          tx.onabort = () => reject(tx.error)
          db.close()
        }
      }),
  )
  disk = operation.catch(() => {})
  return operation
}

function snapshot() {
  return { version, data: JSON.parse(latest ?? known), dirty: !!latest, until }
}
function remember() {
  if (!active) return
  try {
    if (latest)
      sessionStorage.setItem(pendingKey, JSON.stringify({ version, data: JSON.parse(latest) }))
    else sessionStorage.removeItem(pendingKey)
  } catch {
    /* an opted-in device also has IndexedDB */
  }
  if (!trusted) return
  replica(snapshot()).then(
    () => {
      if (storageError) {
        storageError = false
        signal()
      }
    },
    () => {
      storageError = true
      signal()
    },
  )
}

async function worker(command) {
  if (!navigator.serviceWorker)
    throw Error('Offline study needs a browser with service worker support.')
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration) {
    if (command === 'disable') return
    await navigator.serviceWorker.register('/sw.js')
  }
  const { active: sw } = await navigator.serviceWorker.ready
  await new Promise((resolve, reject) => {
    const pair = new MessageChannel()
    const timer = setTimeout(() => finish(false), 120000)
    function finish(ok) {
      clearTimeout(timer)
      pair.port1.close()
      if (ok) resolve()
      else
        reject(
          Error('Could not update offline study. Check your connection and available storage.'),
        )
    }
    pair.port1.onmessage = (e) => finish(e.data.ok)
    sw.postMessage({ inkstone: command }, [pair.port2])
  })
}

async function forgetDevice() {
  trusted = false
  storageError = false
  localStorage.removeItem(offlineKey)
  await Promise.all([replica(null), worker('disable')])
  signal()
}
export async function setOffline(enabled) {
  if (trusted === enabled) return
  if (!active || !(await flush())) throw Error('Sync your changes before updating offline study.')
  if (!enabled) return forgetDevice()
  if (!until || until <= Date.now()) throw Error('Sign in again to download a fresh copy.')
  if (!window.isSecureContext || !navigator.serviceWorker || !window.indexedDB)
    throw Error('This browser cannot store an offline copy.')
  try {
    await worker('enable')
    if (!active) throw Error('Signed out')
    await replica(snapshot())
    localStorage.setItem(offlineKey, '1')
    trusted = true
    remember()
    signal()
    navigator.storage?.persist?.().catch(() => {})
  } catch {
    await forgetDevice().catch(() => {})
    throw Error('Could not download. Check your connection and available storage.')
  }
}

function lock() {
  active = false
  clearTimeout(expiryTimer)
  // Preserve unacknowledged edits for the next successful sign-in. A network
  // failure after a 401 must not let the old download reopen the notebook.
  if (trusted) {
    try {
      localStorage.setItem(offlineKey, 'locked')
    } catch {}
    // Hide the open notebook now. Let the worker invalidate the shell before
    // the next navigation, even if the client deadline was slightly earlier.
    document.body.replaceChildren()
    const reopen = () => location.replace('/')
    Promise.race([worker('disable'), new Promise((resolve) => setTimeout(resolve, 1500))]).then(
      reopen,
      reopen,
    )
    return
  }
  location.replace('/')
}
function checkExpiry() {
  clearTimeout(expiryTimer)
  if (!active || !until) return
  const remaining = until - Date.now()
  if (remaining <= 0) return lock()
  // Browser timers cannot span an entire 30-day session in one call.
  expiryTimer = setTimeout(checkExpiry, Math.min(remaining, 86_400_000))
}
function expired() {
  lock()
  throw Error('Sign in again to sync your notebook.')
}
async function read() {
  const start = Date.now()
  const response = await fetch('/api/state', { cache: 'no-store' })
  if (response.status === 401) expired()
  if (!response.ok) throw Error('Could not load your notebook.')
  const seconds = response.headers.get('X-Inkstone-Session-Seconds')
  if (seconds !== null) until = start + Number(seconds) * 1000
  checkExpiry()
  return response.json()
}
function connectLibrary() {
  // Check for a new bundled edition after sign-in or when back online.
  if (!trusted || !active) return
  const attempt = ++refreshId
  worker('enable').then(
    () => {
      if (active && trusted && attempt === refreshId && storageError) remember()
    },
    () => {
      if (active && trusted && attempt === refreshId && navigator.onLine) {
        storageError = true
        signal()
      }
    },
  )
}

function replaceData(data) {
  const fresh = { ...JSON.parse(defaults), ...data }
  for (const key of Object.keys(target)) {
    if (!Object.hasOwn(fresh, key)) delete target[key]
  }
  for (const [key, value] of Object.entries(fresh)) {
    if (key !== '__proto__') target[key] = value
  }
}

export async function initialize(state) {
  target = state
  defaults = JSON.stringify(state)
  let saved, pending, permission
  try {
    permission = localStorage.getItem(offlineKey)
    trusted = permission === '1' || permission === 'locked'
  } catch {}
  if (trusted) {
    try {
      saved = await replica()
    } catch {
      storageError = true
    }
  }
  try {
    pending = JSON.parse(sessionStorage.getItem(pendingKey))
  } catch {}
  if (!pending?.data && saved?.dirty) pending = saved
  let remote
  try {
    remote = await read()
  } catch (error) {
    // Refusals, an expired session and malformed server responses never fall
    // back to the notebook. Only a transport failure on an opted-in device can.
    if (
      !(error instanceof TypeError) ||
      permission !== '1' ||
      !saved?.data ||
      !(saved.until > Date.now())
    )
      throw error
    until = saved.until
  }
  if (remote && trusted && permission === 'locked') localStorage.setItem(offlineKey, '1')
  // A restored server backup may be older than our last acknowledged edit.
  // Keep both copies available instead of replacing the newer device record.
  if (remote && !pending?.data && saved?.version > remote.version) pending = saved
  const base = remote ?? saved ?? pending
  version = base.version
  if (base.data) replaceData(base.data)
  known = JSON.stringify(target)
  active = true
  checkExpiry()
  if (pending?.data && (!remote || JSON.stringify(pending.data) !== known)) {
    replaceData(pending.data)
    latest = JSON.stringify(target)
    version = pending.version
    if (remote && version !== remote.version) signal('conflict')
  }
  remember()
  if (!remote) signal('offline')
  else {
    connectLibrary()
    if (latest && status !== 'conflict') await flush()
  }
  window.addEventListener('offline', () => {
    if (status !== 'conflict') signal(trusted ? 'offline' : 'failed')
  })
  window.addEventListener('online', () => {
    connectLibrary()
    void reconnect()
  })
  navigator.serviceWorker?.addEventListener('controllerchange', connectLibrary)
  window.addEventListener('focus', reconnect)
  document.addEventListener('visibilitychange', checkExpiry)
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
  window.addEventListener('storage', (e) => {
    if (e.key === offlineKey && e.newValue === 'locked') {
      lock()
      return
    }
    if (e.key === offlineKey) {
      trusted = e.newValue === '1'
      signal()
    }
    if ((e.key === logoutKey && e.newValue) || e.key === null) {
      active = trusted = false
      sessionStorage.removeItem(pendingKey)
      location.replace('/')
    }
  })
}

async function reconnect() {
  checkExpiry()
  if (!active) return
  if (status !== 'conflict' && (latest || writing)) return flush()
  try {
    const copy = await read()
    if (!active || writing || latest) return
    if (document.querySelector('dialog')?.open) return signal('')
    if (copy.version > version && copy.data) {
      version = copy.version
      replaceData(copy.data)
      known = JSON.stringify(target)
      remember()
      document.dispatchEvent(new Event('refresh'))
    }
    signal('')
  } catch {
    if (status !== 'conflict') signal(trusted ? 'offline' : 'failed')
  }
}

export function enqueue(state) {
  if (!active) return
  const data = JSON.stringify(state)
  if (data === latest || (!latest && data === known)) return
  latest = data
  remember()
  void flush()
}

async function send() {
  signal('saving')
  try {
    while (latest && active) {
      const data = latest
      const body = JSON.stringify({ version, data: JSON.parse(data) })
      const r = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: new Blob([body]).size < 60000,
      })
      if (r.status === 409) {
        const server = await read()
        if (JSON.stringify(server.data) !== data) {
          signal('conflict')
          return false
        }
        version = server.version
      } else if (r.status === 401) expired()
      else if (!r.ok) {
        signal(r.status === 413 ? 'full' : 'failed')
        return false
      } else version = (await r.json()).version
      known = data
      if (latest === data) latest = null
      remember()
    }
    signal('')
    return true
  } catch (error) {
    signal(trusted && error instanceof TypeError ? 'offline' : 'failed')
    return false
  }
}
export async function flush() {
  if (writing) return writing
  if (status === 'conflict') return false
  if (!latest) {
    if (storageError) connectLibrary()
    return true
  }
  if (navigator.onLine === false) {
    signal(trusted ? 'offline' : 'failed')
    return false
  }
  writing = send()
  try {
    return await writing
  } finally {
    writing = null
  }
}

export function downloadLocalCopy() {
  const file = new Blob([JSON.stringify({ ...target, format: 'inkstone.v1' })], {
    type: 'application/json',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'inkstone-local-' + Date.now() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
export async function useServerCopy() {
  if (status !== 'conflict') return
  downloadLocalCopy()
  try {
    const server = await read()
    if (trusted)
      await replica({ ...server, data: server.data ?? JSON.parse(defaults), dirty: false, until })
    sessionStorage.removeItem(pendingKey)
    active = false
    location.reload()
  } catch {
    signal('conflict')
  }
}

export async function signOut() {
  if (!(await flush())) throw Error('Finish syncing your changes before signing out.')
  if (!navigator.onLine) throw Error('Reconnect to sign out securely.')
  let response
  try {
    response = await fetch('/api/logout', { method: 'POST' })
  } catch {
    throw Error('Reconnect to sign out securely.')
  }
  if (!response.ok) throw Error('Unable to sign out. Please try again.')
  active = false
  try {
    sessionStorage.removeItem(pendingKey)
    localStorage.removeItem(offlineKey)
    localStorage.setItem(logoutKey, String(Date.now()))
    localStorage.removeItem(logoutKey)
  } catch {
    /* the server also sends a Clear-Site-Data header */
  }
  if (trusted) await forgetDevice().catch(() => {})
  location.replace('/')
}
