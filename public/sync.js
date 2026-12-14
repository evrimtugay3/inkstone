// A single versioned snapshot is shared by this learner's devices.
// Keep a pending edit in this tab only until the server acknowledges it.
const pendingKey = 'inkstone.pending'
let version = 0,
  writing,
  latest,
  status = '',
  active = false,
  target,
  known = ''
export const syncStatus = () => status
function signal(value) {
  if (status === value) return
  status = value
  document.dispatchEvent(new Event('sync'))
}
function remember(data) {
  try {
    if (data) sessionStorage.setItem(pendingKey, JSON.stringify({ version, data }))
    else sessionStorage.removeItem(pendingKey)
  } catch {
    /* save in memory while this tab is open */
  }
}
async function read() {
  const r = await fetch('/api/state', { cache: 'no-store' })
  if (r.status === 401) {
    location.reload()
    throw Error('Session ended')
  }
  if (!r.ok) throw Error('Could not load your notebook.')
  return r.json()
}
export async function initialize(state) {
  target = state
  const snapshot = await read()
  version = snapshot.version
  if (snapshot.data) Object.assign(target, snapshot.data)
  known = JSON.stringify(target)
  let pending
  try {
    pending = JSON.parse(sessionStorage.getItem(pendingKey))
  } catch {}
  active = true
  if (pending?.data && JSON.stringify(pending.data) !== known) {
    Object.assign(target, pending.data)
    latest = JSON.stringify(target)
    if (version === pending.version) await flush()
    else signal('conflict')
  } else remember(null)
  window.addEventListener('online', () => flush())
  window.addEventListener('focus', async () => {
    if (latest || writing || document.querySelector('dialog')?.open) return
    try {
      const snapshot = await read()
      if (
        !writing &&
        !latest &&
        snapshot.version > version &&
        snapshot.data &&
        !document.querySelector('dialog')?.open
      ) {
        version = snapshot.version
        Object.assign(target, snapshot.data)
        known = JSON.stringify(target)
        document.dispatchEvent(new Event('refresh'))
      }
    } catch {
      /* retry on next focus */
    }
  })
}
export function enqueue(state) {
  if (!active) return
  const data = JSON.stringify(state)
  if (data === latest || (!latest && data === known)) return
  latest = data
  if (status !== 'conflict') remember(state)
  void flush()
}
export async function flush() {
  if (writing) return writing
  if (!latest) return true
  if (status === 'conflict') return false
  writing = (async () => {
    signal('saving')
    try {
      while (latest) {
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
        } else if (r.status === 401) {
          location.reload()
          return false
        } else if (!r.ok) {
          signal(r.status === 413 ? 'full' : 'failed')
          return false
        } else version = (await r.json()).version
        known = data
        if (latest === data) latest = null
        remember(latest ? JSON.parse(latest) : null)
      }
      signal('')
      return true
    } catch {
      signal('failed')
      return false
    }
  })()
  try {
    return await writing
  } finally {
    writing = null
  }
}
export function useServerCopy() {
  remember(null)
  location.reload()
}
