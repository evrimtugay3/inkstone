// The server issues an opaque notebook ID. It is neither a key nor enough to
// authenticate. A reset changes the ID even when the sign-in key stays the same.
const profileKey = 'inkstone.notebook.v3'
export const historyKey = 'inkstone.translations.v1'
const pendingKey = 'inkstone.pending.v3'
const offlineKey = 'inkstone.offline.v3'
const notebookHeader = 'X-Inkstone-Notebook'
const validId = (id) => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id)
const databaseName = (id) => 'inkstone-device-v3-' + id
const logoutKey = 'inkstone.logout'
let notebook = '',
  shared = true
let version = 0,
  writing,
  latest,
  target,
  defaults,
  known = '',
  status = ''
let merger,
  canMerge = true
let active = false,
  trusted = false,
  storageError = false
let disk = Promise.resolve()
let until = 0,
  expiryTimer,
  refreshId = 0

export const syncStatus = () => (storageError && status !== 'conflict' ? 'storage' : status)
export const offlineEnabled = () => trusted
// Scope tab-local tools to the same opaque notebook as the active learner.
export const currentNotebook = () => (active && current() ? notebook : '')
const checkKey = 'inkstone.library.updated'
function updatedLibrary() {
  try {
    localStorage.setItem(checkKey, JSON.stringify([notebook, Date.now()]))
  } catch {}
}
export function offlineDescription() {
  let checked = ''
  try {
    const [owner, time] = JSON.parse(localStorage.getItem(checkKey) || '[]')
    if (owner === notebook && Number.isFinite(time))
      checked =
        ' Last updated ' +
        new Date(time).toLocaleString('en-GB', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }) +
        '.'
  } catch {}
  return (
    'Available offline until your session expires.' + checked + ' Changes sync when you reconnect.'
  )
}
function signal(value = status) {
  status = value
  document.dispatchEvent(new Event('sync'))
}

function browserOwner() {
  try {
    return localStorage.getItem(profileKey) ?? ''
  } catch {
    shared = false
    return ''
  }
}
function current() {
  return !!notebook && (!shared || browserOwner() === notebook)
}
function closeStaleTab() {
  active = trusted = false
  clearTimeout(expiryTimer)
  try {
    sessionStorage.removeItem(historyKey)
  } catch {}
  if (browserOwner() !== 'locked:' + notebook) {
    try {
      sessionStorage.removeItem(pendingKey)
    } catch {}
  }
  latest = null
  known = ''
  if (target) replaceData({})
  const link = document.createElement('a')
  link.href = '/'
  link.textContent = 'Notebook changed. Reopen Inkstone.'
  window.dispatchEvent(new Event('inkstone-audio-stop'))
  document.body.replaceChildren(link)
}
function changed() {
  // A different cookie or a reset invalidates this tab. Never redirect a stale
  // tab into the new notebook or clear its offline permissions.
  if (current()) {
    try {
      localStorage.setItem(profileKey, 'locked:' + notebook)
    } catch {}
  }
  closeStaleTab()
  throw Error('Notebook changed. Reopen Inkstone.')
}
function checkOwner() {
  if (!current()) changed()
}
function bindOwner(id, previous) {
  const now = browserOwner()
  if (now !== previous && now !== id) changed()
  const old = previous.replace(/^locked:/, '')
  notebook = id
  if (!shared) return
  if (old !== id) {
    try {
      sessionStorage.removeItem(historyKey)
    } catch {}
    localStorage.removeItem(offlineKey)
    localStorage.removeItem(checkKey)
    try {
      sessionStorage.removeItem(pendingKey)
    } catch {}
    if (validId(old)) {
      try {
        indexedDB.deleteDatabase(databaseName(old))
      } catch {}
      void worker('disable').catch(() => {})
    }
  }
  localStorage.setItem(profileKey, id)
}

// One IndexedDB transaction replaces both the snapshot and its server revision.
// Serialize writes so a confirmation cannot pass an older pending edit.
function replica(value) {
  const owner = notebook
  const operation = disk.then(
    () =>
      new Promise((resolve, reject) => {
        if (!validId(owner)) return reject(Error('Invalid notebook.'))
        if (value === null) {
          const remove = indexedDB.deleteDatabase(databaseName(owner))
          remove.onsuccess = () => resolve()
          remove.onerror = () => reject(remove.error)
          return
        }
        if (!current()) return reject(Error('Notebook changed.'))
        const open = indexedDB.open(databaseName(owner), 1)
        open.onupgradeneeded = () => open.result.createObjectStore('notebook')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          if (!current()) {
            db.close()
            return reject(Error('Notebook changed.'))
          }
          const tx = db.transaction('notebook', value === undefined ? 'readonly' : 'readwrite')
          const store = tx.objectStore('notebook')
          const request =
            value === undefined
              ? store.get('current')
              : store.put({ ...value, notebook: owner }, 'current')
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
  return {
    version,
    data: JSON.parse(latest ?? known),
    dirty: !!latest,
    until,
    ...(latest && canMerge ? { base: JSON.parse(known) } : {}),
  }
}
function remember() {
  if (!active || !current()) return
  try {
    if (latest) sessionStorage.setItem(pendingKey, JSON.stringify({ notebook, ...snapshot() }))
    else sessionStorage.removeItem(pendingKey)
  } catch {
    // Large notebooks may only fit one copy in session storage.
    try {
      if (latest)
        sessionStorage.setItem(
          pendingKey,
          JSON.stringify({ notebook, version, data: JSON.parse(latest) }),
        )
    } catch {
      if (!trusted) {
        storageError = true
        signal()
      }
    }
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

/** @param {string} command @param {((n:number)=>void)=} progress */
export async function worker(command, progress = undefined, options = {}) {
  if (!navigator.serviceWorker)
    throw Error('Offline study needs a browser with service worker support.')
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration) {
    if (command === 'disable') return
    await navigator.serviceWorker.register('/sw.js')
  }
  const { active: sw } = await navigator.serviceWorker.ready
  return new Promise((resolve, reject) => {
    const pair = new MessageChannel()
    let timer = setTimeout(() => finish(false), command === 'book-status' ? 5000 : 120000)
    function finish(ok, value = undefined) {
      clearTimeout(timer)
      pair.port1.close()
      if (ok) resolve(value)
      else
        reject(
          Error('Could not update offline study. Check your connection and available storage.'),
        )
    }
    pair.port1.onmessage = (e) => {
      if (Number.isFinite(e.data.progress)) {
        clearTimeout(timer)
        timer = setTimeout(() => finish(false), 120000)
        progress?.(e.data.progress)
      } else finish(e.data.ok, e.data.value)
    }
    sw.postMessage({ ...options, inkstone: command, progress: !!progress }, [pair.port2])
  })
}

async function forgetDevice() {
  if (!current() && browserOwner()) return
  trusted = false
  storageError = false
  localStorage.removeItem(offlineKey)
  localStorage.removeItem(checkKey)
  await Promise.all([replica(null), worker('disable')])
  signal()
}
export async function setOffline(enabled, progress) {
  checkOwner()
  if (trusted === enabled) return
  if (!active || !(await flush())) throw Error('Sync your changes before updating offline study.')
  if (!enabled) return forgetDevice()
  if (!until || until <= Date.now()) throw Error('Sign in again to download a fresh copy.')
  if (!shared || !window.isSecureContext || !navigator.serviceWorker || !window.indexedDB)
    throw Error('This browser cannot store an offline copy.')
  try {
    await worker('enable', progress)
    if (!active) throw Error('Signed out')
    await replica(snapshot())
    checkOwner()
    localStorage.setItem(offlineKey, notebook)
    updatedLibrary()
    trusted = true
    remember()
    signal()
    navigator.storage?.persist?.().catch(() => {})
  } catch {
    if (current()) await forgetDevice().catch(() => {})
    throw Error('Could not download. Check your connection and available storage.')
  }
}

function lock() {
  if (!current()) return closeStaleTab()
  active = false
  clearTimeout(expiryTimer)
  // Preserve unacknowledged edits for the next successful sign-in. A network
  // failure after a 401 must not let the old download reopen the notebook.
  try {
    localStorage.setItem(profileKey, 'locked:' + notebook)
  } catch {}
  if (trusted) {
    // Hide the open notebook now. Let the worker invalidate the shell before
    // the next navigation, even if the client deadline was slightly earlier.
    window.dispatchEvent(new Event('inkstone-audio-stop'))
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
  if (notebook) lock()
  else location.replace('/')
  throw Error('Sign in again to sync your notebook.')
}
class Offline extends Error {}
async function read(initial = false) {
  const start = Date.now()
  if (!initial) checkOwner()
  const headers = initial ? { 'X-Inkstone-Client': '3' } : { [notebookHeader]: notebook }
  let response
  try {
    response = await fetch('/api/state', { cache: 'no-store', headers })
  } catch (error) {
    if (error instanceof TypeError) throw new Offline()
    throw error
  }
  if (response.status === 412) changed()
  if (response.status === 401) expired()
  if (!response.ok) throw Error('Could not load your notebook.')
  const id = response.headers.get(notebookHeader)
  if (!validId(id) || (!initial && id !== notebook)) changed()
  const seconds = response.headers.get('X-Inkstone-Session-Seconds')
  if (seconds !== null) until = start + Number(seconds) * 1000
  const copy = await response.json()
  if (!initial) checkOwner()
  checkExpiry()
  return { version: copy.version, data: copy.data, notebook: id }
}
export function studioBinding() {
  checkOwner()
  return notebook
}
export function connectLibrary() {
  // Check for a new bundled edition after sign-in or when back online.
  if (!trusted || !active || !current()) return
  const attempt = ++refreshId
  worker('enable').then(
    () => {
      if (active && trusted && attempt === refreshId && current()) {
        updatedLibrary()
        if (storageError) remember()
      }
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

// Preserve references to any open local exercise while incorporating independent edits.
function integrate(server) {
  if (!merger || !canMerge || !latest || server.version <= version || !server.data) return false
  const merged = merger(JSON.parse(known), JSON.parse(latest), server.data)
  if (!merged) return false
  for (const key of Object.keys(merged)) {
    if (JSON.stringify(merged[key]) === JSON.stringify(target[key])) merged[key] = target[key]
  }
  if (merged.extra && target.extra) {
    const existing = new Map(target.extra.map((w) => [JSON.stringify(w), w]))
    merged.extra = merged.extra.map((w) => existing.get(JSON.stringify(w)) ?? w)
  }
  replaceData(merged)
  version = server.version
  known = JSON.stringify(server.data)
  latest = JSON.stringify(target)
  remember()
  document.dispatchEvent(new Event('refresh'))
  return true
}
/** @param {any} state @param {((base:any,local:any,remote:any)=>any)=} merge */
export async function initialize(state, merge = undefined) {
  merger = merge
  target = state
  defaults = JSON.stringify(state)
  // Unlabelled v1/v2 state cannot be safely attributed, even with a matching
  // version. Never parse or migrate it into a numbered notebook.
  try {
    sessionStorage.removeItem('inkstone.pending')
  } catch {}
  try {
    localStorage.removeItem('inkstone.offline.v2')
    localStorage.removeItem('inkstone.v1')
    indexedDB.deleteDatabase('inkstone-device')
  } catch {}
  const previous = browserOwner()
  // If the very first request is denied, lock the existing download before
  // navigating. The connection may drop again before the gate page arrives.
  if (validId(previous)) notebook = previous
  let saved, pending, remote
  try {
    remote = await read(true)
    bindOwner(remote.notebook, previous)
  } catch (error) {
    // Only a transport failure can open a trusted, unexpired replica. A gate,
    // missing header, reset, denial or malformed response must fail closed.
    if (!(error instanceof Offline) || !validId(previous) || previous !== browserOwner())
      throw error
    notebook = previous
  }
  try {
    trusted = shared && localStorage.getItem(offlineKey) === notebook
  } catch {}
  if (trusted) {
    try {
      const local = await replica()
      if (local?.notebook === notebook) saved = local
    } catch {
      storageError = true
    }
  }
  checkOwner()
  try {
    const edit = JSON.parse(sessionStorage.getItem(pendingKey))
    if (edit?.notebook === notebook) pending = edit
    else sessionStorage.removeItem(pendingKey)
  } catch {}
  if (!pending?.data && saved?.dirty) pending = saved
  if (!remote) {
    if (!saved?.data || !(saved.until > Date.now())) throw Error('Reconnect to sign in.')
    until = saved.until
  }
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
    if (pending.base) known = JSON.stringify(pending.base)
    else canMerge = !!remote && version === remote.version
    if (remote && version !== remote.version && !integrate(remote)) signal('conflict')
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
    if (!e.persisted) return
    if (!current()) return closeStaleTab()
    location.reload()
  })
  window.addEventListener('storage', (e) => {
    if (e.key === profileKey && e.newValue !== notebook) return closeStaleTab()
    if (e.key === offlineKey) {
      trusted = e.newValue === notebook && current()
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
  if (!current()) return closeStaleTab()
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
  if (!current()) return closeStaleTab()
  const data = JSON.stringify(state)
  if (data === latest || (!latest && data === known)) return
  latest = data
  remember()
  void flush()
}

async function send() {
  signal('saving')
  try {
    let merges = 0
    while (latest && active) {
      checkOwner()
      const data = latest
      const body = JSON.stringify({ version, data: JSON.parse(data) })
      const r = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', [notebookHeader]: notebook },
        body,
        keepalive: new Blob([body]).size < 60000,
      })
      if (r.status === 412) changed()
      checkOwner()
      if (r.status === 409) {
        const server = await read()
        if (JSON.stringify(server.data) !== data) {
          if (++merges <= 2 && integrate(server)) continue
          signal('conflict')
          return false
        }
        version = server.version
      } else if (r.status === 401) expired()
      else if (!r.ok) {
        signal(r.status === 413 ? 'full' : 'failed')
        return false
      } else version = (await r.json()).version
      checkOwner()
      known = data
      canMerge = true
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
  if (!active || !current()) return false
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
  if (!active || !current()) return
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
  if (!active || !current() || status !== 'conflict') return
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
  checkOwner()
  try {
    response = await fetch('/api/logout', {
      method: 'POST',
      headers: { [notebookHeader]: notebook },
    })
  } catch {
    throw Error('Reconnect to sign out securely.')
  }
  if (response.status === 412) changed()
  if (response.status === 401) expired()
  if (!response.ok) throw Error('Unable to sign out. Please try again.')
  active = false
  if (browserOwner() && !current()) return closeStaleTab()
  try {
    sessionStorage.removeItem(pendingKey)
    sessionStorage.removeItem(historyKey)
    localStorage.removeItem(offlineKey)
    localStorage.removeItem(profileKey)
    localStorage.setItem(logoutKey, String(Date.now()))
    localStorage.removeItem(logoutKey)
  } catch {
    /* the server also sends a Clear-Site-Data header */
  }
  if (trusted) await forgetDevice().catch(() => {})
  location.replace('/')
}
