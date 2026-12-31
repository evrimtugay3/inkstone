// Keep only deliberate lookups in the current tab. Never send the text to
// notebook sync or leave a second, unscoped copy behind on a profile switch.
import { historyKey as key } from './sync.js'
import { lookup, lookupLatin, segment } from './dictionary.js'
import { courseName, phraseContext, phraseWordKeys, translatePhrase } from './phrases.js'
import { wordKey } from './levels.js'
import { deck } from './study.js'
export function readHistory(owner) {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (!owner || owner !== data?.owner || !Array.isArray(data.entries)) return []
    return data.entries
      .filter(valid)
      .slice(0, 20)
      .map((e) => {
        // Earlier versions stored the default "zh" even for English queries.
        if (!e.pinyin && e.from === 'zh' && !han.test(e.text) && /^\p{Script=Han}/u.test(e.preview))
          return { ...e, from: 'en' }
        return e
      })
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
  ['auto', 'zh', 'en'].includes(e.from)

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

const han = /\p{Script=Han}/u
const sameReading = (py) =>
  py
    .toLowerCase()
    .replace(/[\s'’]/g, '')
    .normalize('NFC')
function courseFirst(course, entries) {
  return [
    ...course,
    ...entries.filter(
      (e) =>
        !course.some((w) => e.hanzi === w.hanzi && sameReading(e.pinyin) === sameReading(w.pinyin)),
    ),
  ]
}

// Rebuild the lesson's boundaries from exact entries. Splitting on space
// alone can fragment personal names, or make 小林 a Japanese surname.
function wordBreakdown(local, phrase, pieces) {
  const context = phrase && phraseContext(phrase)
  if (context) {
    const entriesByText = new Map(pieces.map(({ text, entries }) => [text, entries]))
    if (
      context.every(
        ({ text, meaning }) =>
          meaning || entriesByText.get(text)?.length || local.some((w) => w.hanzi === text),
      )
    ) {
      pieces = context.map((part) => ({ ...part, entries: entriesByText.get(part.text) ?? [] }))
    }
  }
  const keys = phraseWordKeys(pieces.map((p) => p.text))
  return pieces.map(({ entries, text, reading, meaning }, i) => {
    const senses = local.filter((w) => w.hanzi === text || w.traditional === text)
    senses.sort((a, b) => Number(wordKey(b) === keys[i]) - Number(wordKey(a) === keys[i]))
    const other = entries.filter((e) => !senses.some((w) => e.english === w.english))
    const matches = [...senses, ...other]
    if (meaning && reading && !senses.length) {
      matches.unshift({
        hanzi: text,
        traditional: text,
        pinyin: reading,
        english: meaning,
        contextual: true,
      })
    }
    return { text, entries: matches, reading, meaning }
  })
}

/**
 * Detect Latin text using evidence from both indexes. Explicit choices stay
 * in effect even when the other language has a higher-scoring match.
 * @param {string} text
 * @param {string} [from]
 */
export async function interpret(text, from = 'auto') {
  const q = text.trim().normalize('NFC')
  const chinese = han.test(q)
  const local = deck()
  const source = chinese ? 'zh' : 'en'
  const phrase = translatePhrase(q, source)
  const result = {
    phrase: from === 'auto' || from === source ? phrase : null,
    source: from === 'auto' ? source : from,
    pieces: [],
    matches: [],
    alternate: '',
    failed: false,
  }
  if (!q || q.length > 500) return result
  if (chinese && from === 'en') return { ...result, alternate: 'zh' }
  if (!chinese && !result.phrase) {
    const term = q.replace(/[.!?。！？]+$/u, '').trim()
    const exact = local.filter((w) => w.english.toLowerCase() === term.toLowerCase())
    const name = courseName(term)
    if (from === 'zh' && phrase) result.alternate = 'en'
    try {
      const { en, zh, exactEnglish, preferEnglish } = await lookupLatin(term)
      if (from === 'auto') result.source = exact.length || name || preferEnglish ? 'en' : 'zh'
      if (result.source === 'en') {
        result.matches = courseFirst(exact, en)
        if (
          name &&
          !result.matches.some((w) => w.hanzi === name.hanzi && w.english.startsWith(name.english))
        )
          result.matches.unshift(name)
        if (zh.length) result.alternate = 'zh'
      } else {
        result.matches = zh
        if (exact.length || name || exactEnglish) result.alternate = 'en'
      }
    } catch {
      result.failed = true
      if (result.source === 'en') result.matches = exact.length || !name ? exact : [name]
    }
    return result
  }
  const exact = local.filter((w) => w.hanzi === q || w.traditional === q)
  let pieces = []
  try {
    if (chinese && !result.phrase) {
      pieces = await segment(q)
      const simplified = pieces.map((p) => p.entries[0]?.hanzi ?? p.text).join('')
      if (simplified !== q) result.phrase = translatePhrase(simplified, 'zh')
    }
    if (result.phrase) {
      pieces = (await segment(result.phrase.tokens.join(' '))).filter((p) => p.text.trim())
    } else if (pieces.length === 1) {
      result.matches = await lookup(q, 12)
    }
  } catch {
    result.failed = true
  }
  if (!result.phrase && exact.length) result.matches = courseFirst(exact, result.matches)
  if (!result.phrase && !exact.length) {
    const name = courseName(q)
    if (
      name &&
      !result.matches.some((w) => w.hanzi === name.hanzi && w.english.startsWith(name.english))
    )
      result.matches.unshift(name)
  }
  result.pieces = wordBreakdown(local, result.phrase, pieces)
  return result
}
