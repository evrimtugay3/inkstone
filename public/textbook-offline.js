import { currentNotebook, offlineEnabled, worker } from './sync.js'
import { markedPages } from './textbook-pages.js'

/** @param {string} book */
async function saved(book) {
  const notebook = currentNotebook()
  if (!offlineEnabled() || !notebook) return false
  try {
    const available = await worker('book-status', undefined, {
      notebook,
      book,
      markedPages: book === 'sin123' ? markedPages : undefined,
    })
    return !!available && notebook === currentNotebook() && offlineEnabled()
  } catch {
    return false
  }
}

/** @param {string} book @param {boolean} enabled @param {((n:number)=>void)=} progress */
async function setSaved(book, enabled, progress) {
  const notebook = currentNotebook()
  if (!offlineEnabled() || !notebook)
    throw Error('Open Settings and choose “Download for offline use” first.')
  if (enabled && !navigator.onLine) throw Error('Reconnect to download this textbook.')
  await worker(enabled ? 'book-enable' : 'book-disable', progress, {
    notebook,
    book,
    markedPages: book === 'sin123' ? markedPages : undefined,
  })
  if (currentNotebook() !== notebook || !offlineEnabled())
    throw Error('Your notebook changed. Reopen Inkstone.')
  progress?.(100)
}

export function textbookOffline() {
  return saved('sin123')
}

/** @param {boolean} enabled @param {((n:number)=>void)=} progress */
export function setTextbookOffline(enabled, progress) {
  return setSaved('sin123', enabled, progress)
}

/** @param {number} level */
export async function standardOffline(level) {
  if (level !== 1 && level !== 2) return false
  return saved('sin107-' + level)
}

/** @param {number} level @param {boolean} enabled @param {(n:number)=>void} progress */
export async function setStandardOffline(level, enabled, progress) {
  if (level !== 1 && level !== 2) throw Error('Unknown textbook level.')
  return setSaved('sin107-' + level, enabled, progress)
}
