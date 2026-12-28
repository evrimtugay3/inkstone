// Keep only deliberate lookups in the current tab. Never send the text to
// notebook sync or leave a second, unscoped copy behind on a profile switch.
import { historyKey as key } from './sync.js'
export function readHistory(owner) {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (!owner || owner !== data?.owner || !Array.isArray(data.entries)) return []
    return data.entries.filter(valid).slice(0, 20)
  } catch {
    return []
  }
}
const valid = (e) =>
  typeof e?.text === 'string' &&
  e.text.length > 0 &&
  e.text.length <= 500 &&
  typeof e.preview === 'string' &&
  e.preview.length <= 120 &&
  typeof e.pinyin === 'boolean' &&
  ['zh', 'en'].includes(e.from)

export function remember(entries, entry) {
  if (!valid(entry)) return entries
  return [
    entry,
    ...entries.filter(
      (e) => !(e.text === entry.text && e.pinyin === entry.pinyin && e.from === entry.from),
    ),
  ].slice(0, 20)
}
export function writeHistory(owner, entries) {
  if (!owner) return false
  try {
    if (entries.length) sessionStorage.setItem(key, JSON.stringify({ owner, entries }))
    else sessionStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function readingOf(pieces) {
  const marks = { '。': '.', '，': ',', '？': '?', '！': '!', '、': ',', '：': ':' }
  return pieces
    .map(
      ({ text, entries }) =>
        entries[0]?.pinyin || text.replace(/[。，？！、：]/gu, (c) => marks[c]),
    )
    .join(' ')
    .replace(/\s+([.,?!:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

// CC-CEDICT stores classifiers inside the gloss as CL:Traditional|Simplified[reading].
/** @param {string} gloss */
export function glossParts(gloss) {
  const meanings = [],
    counters = []
  for (const piece of gloss.split('; ')) {
    if (!piece.startsWith('CL:')) {
      meanings.push(piece)
      continue
    }
    for (const item of piece.slice(3).split(/[,，]/)) {
      const [word, reading] = item.trim().split('[')
      const simple = word.split('|').at(-1)
      if (simple) counters.push(simple + (reading ? ' ' + reading.replace(']', '') : ''))
    }
  }
  return { meaning: meanings.join('; ') || gloss, counters }
}
