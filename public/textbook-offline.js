import { currentNotebook, offlineEnabled, worker } from './sync.js'
import { markedPages } from './textbook-pages.js'

export async function textbookOffline() {
  const notebook = currentNotebook()
  if (!offlineEnabled() || !notebook) return false
  try {
    const saved = await worker('book-status', undefined, { notebook, markedPages })
    return !!saved && notebook === currentNotebook() && offlineEnabled()
  } catch {
    return false
  }
}

/** @param {boolean} enabled @param {((n:number)=>void)=} progress */
export async function setTextbookOffline(enabled, progress) {
  const notebook = currentNotebook()
  if (!offlineEnabled() || !notebook)
    throw Error('Open Settings and choose “Download for offline use” first.')
  if (enabled && !navigator.onLine) throw Error('Reconnect to download this textbook.')
  await worker(enabled ? 'book-enable' : 'book-disable', progress, { notebook, markedPages })
  if (currentNotebook() !== notebook || !offlineEnabled())
    throw Error('Your notebook changed. Reopen Inkstone.')
  progress?.(100)
}
