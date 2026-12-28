import { addRead, validReadingDays } from './reading-log.js'
import { state, save, deck, day } from './study.js'
import { readings } from './readings.js'
import { patterns } from './lessons.js'

export function readingChecks(page) {
  // The original check keeps its key so older practice history still resolves.
  return page.questions.map((_, i) => (i ? page.id + '~' + i : page.id))
}

export function shelfItem(id) {
  return state.shelf?.[id] ?? { place: 0, bookmarked: false, finished: false, recent: 0 }
}

function changed() {
  save()
  document.dispatchEvent(new Event('refresh'))
}
export function updateStory(id, patch) {
  const item = shelfItem(id)
  state.shelf ??= {}
  state.shelf[id] = { ...item, ...patch }
  changed()
}

export function canKeep(hanzi) {
  return typeof hanzi === 'string' && /^\p{Script=Han}{1,12}$/u.test(hanzi)
}
export function keepWord(entry) {
  if (!canKeep(entry.hanzi)) return
  const { hanzi, pinyin, english, traditional } = entry
  if (!deck().some((w) => w.hanzi === hanzi))
    state.extra.push({
      hanzi,
      traditional: traditional || hanzi,
      pinyin,
      english,
      note: 'CC-CEDICT contributors via MDBG · CC BY-SA 4.0',
      topic: 'Dictionary',
      example: '',
      translation: '',
      pos: '',
      usage: '',
    })
  if (!state.saved.includes(hanzi)) state.saved.push(hanzi)
  changed()
}

export function sentences() {
  return state.clips ?? []
}
export function toggleSentence({ hanzi, pinyin, english, tokens }) {
  if (sentences().some((c) => c.hanzi === hanzi)) {
    state.clips = sentences().filter((c) => c.hanzi !== hanzi)
  } else {
    const id = 'saved-' + crypto.randomUUID()
    state.clips = [{ id, hanzi, pinyin, english, tokens }, ...sentences()]
  }
  changed()
}
export function practiceSentence(id) {
  if (typeof id === 'number') return patterns[id]
  const clip = sentences().find((c) => c.id === id)
  if (!clip) return
  const tokens = clip.tokens.filter((t) => /\p{Script=Han}/u.test(t))
  if (tokens.length < 2 || new Set(tokens).size < 2) return
  return {
    tokens,
    en: clip.english,
    end: clip.hanzi.match(/([。！？])[”’」』]*$/u)?.[1] ?? '',
    hint: clip.pinyin,
  }
}

export function completeReading(page, ms = 0, now = new Date()) {
  state.readingDays = addRead(state.readingDays, day(now), page.id, ms)
  updateStory(page.id, { place: page.lines.length - 1, finished: true, recent: now.getTime() })
}
export function validCollection({ shelf, clips, readingDays }) {
  if (!validReadingDays(readingDays)) return false
  if (
    shelf != null &&
    (typeof shelf !== 'object' ||
      Array.isArray(shelf) ||
      !Object.entries(shelf).every(([id, item]) => {
        const page = readings.find((r) => r.id === id)
        return (
          page &&
          item &&
          Number.isInteger(item.place) &&
          item.place >= 0 &&
          item.place < page.lines.length &&
          Number.isSafeInteger(item.recent) &&
          item.recent >= 0 &&
          typeof item.bookmarked === 'boolean' &&
          typeof item.finished === 'boolean'
        )
      }))
  )
    return false
  if (clips == null) return true
  return (
    Array.isArray(clips) &&
    clips.every(
      (c) =>
        c &&
        typeof c.id === 'string' &&
        /^saved-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(c.id) &&
        [c.hanzi, c.pinyin, c.english].every(
          (v) => typeof v === 'string' && v.length > 0 && v.length <= 1500,
        ) &&
        /\p{Script=Han}/u.test(c.hanzi) &&
        Array.isArray(c.tokens) &&
        c.tokens.length > 0 &&
        c.tokens.length <= 300 &&
        c.tokens.every((t) => typeof t === 'string' && t.length > 0 && t.length <= 100) &&
        c.tokens.join('').replace(/[^\p{Script=Han}]/gu, '') ===
          c.hanzi.replace(/[^\p{Script=Han}]/gu, ''),
    ) &&
    new Set(clips.map((c) => c.id)).size === clips.length &&
    new Set(clips.map((c) => c.hanzi)).size === clips.length
  )
}
