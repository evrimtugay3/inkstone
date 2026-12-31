import { words } from './lessons.js'
import { editions, extraVocabulary, onlyAdverb } from './editions.js'
import { wordKey } from './levels.js'
import { courseWords } from './course-words.js'

// Keep the syllabus decks unchanged. Shared words use the same stable card
// across editions, class notes, flashcards and difficulty estimates.
const additionalUsage = {
  词: 'In 一首词, 词 is a lyric poem written to a tune.',
  头: 'Also counts large animals, as in 一头大象 (one elephant).',
  家: 'Also counts families and businesses, as in 一家人 (a family).',
  片: 'Also a fragment, as in 碎成小片 (break into small pieces).',
}
const entries = new Map(words.map((w) => [wordKey(w), w]))
const alternatives = [
  {
    hanzi: '只',
    traditional: '只',
    pinyin: 'zhǐ',
    english: 'only, just',
    pos: 'Adverb',
    entryKey: '只~only',
  },
]
for (const w of [...alternatives, ...extraVocabulary]) {
  if (entries.has(wordKey(w))) continue
  entries.set(wordKey(w), {
    pos: '',
    usage: '',
    example: '',
    translation: '',
    traditional: w.hanzi,
    ...w,
    topic: 'Library',
  })
}
// Prefer a short, complete example from a reading. Keep the study form’s
// length limits, and keep longer passages available in the book itself.
export const examples = new Map()
for (const { id, title, lines } of editions)
  for (const [line, [cn, py, en]] of lines.entries()) {
    const tokens = cn.split(/\s+/u)
    const example = tokens.join('')
    for (const [i, t] of tokens.entries()) {
      const key = onlyAdverb(tokens, i) ? '只~only' : t
      const entry = entries.get(key)
      if (entry?.topic !== 'Library' || (entry.example && entry.example.length <= example.length))
        continue
      if (!examples.has(key)) examples.set(key, { id, title, line })
      if (example.length > 48 || en.length > 160) continue
      examples.set(key, { id, title, line })
      Object.assign(entry, { example, examplePy: py, translation: en })
    }
  }
export const catalog = [...entries.values(), ...courseWords].map((w) =>
  additionalUsage[w.hanzi]
    ? { ...w, usage: [w.usage, additionalUsage[w.hanzi]].filter(Boolean).join(' ') }
    : w,
)
