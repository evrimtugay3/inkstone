import { catalog } from './glossary.js'
import { readings } from './readings.js'
import { wordKey, levels } from './levels.js'
import { phraseWordKeys } from './phrases.js'
import { deck, state, normalize } from './study.js'
import { shelfItem } from './collection.js'

const chapterGroups = new Map()
for (const book of readings.filter((b) => b.series).sort((a, b) => a.chapter - b.chapter)) {
  if (!chapterGroups.has(book.series))
    chapterGroups.set(book.series, { title: book.series, ids: [] })
  chapterGroups.get(book.series).ids.push(book.id)
}
export const series = [
  ...chapterGroups.values(),
  { title: 'The bookshop', ids: ['bookshop', 'seat', 'bookcat', 'readingclub'] },
  { title: 'A year at Grandma’s', ids: ['culture-newyear', 'culture-boats', 'culture-moon'] },
]
export const sequenceFor = (id) => series.find((s) => s.ids.includes(id))
export const sections = [
  ['new', 'New in 2.11'],
  ['stories', 'Short stories'],
  ['campus', 'Campus life'],
  ['letters', 'Diaries & letters'],
  ['messages', 'Messages'],
  ['heritage', 'History & traditions'],
  ['illustrated', 'Picture books'],
  ['culture', 'Chinese culture'],
  ['daily', 'Daily life'],
  ['series', 'Chapter books'],
  ['dialogues', 'Dialogues'],
  ['idioms', 'Chinese idioms'],
  ['tales', 'Traditional tales'],
  ['course', 'Graded readers'],
  ['world', 'World stories'],
]
export const isText = (token) => /\p{Script=Han}/u.test(token)
export function courseLevel(page) {
  return page.course
}
export function editionKeys(page, tokens) {
  if (courseLevel(page)) return page.lines.find((line) => line.tokens === tokens)?.keys ?? tokens
  return phraseWordKeys(tokens)
}
export function inSection(page, section) {
  switch (section) {
    case 'new':
      return /^(one|two|life|heritage)-/.test(page.id)
    case 'letters':
      return ['Letter', 'Diary'].includes(page.genre)
    case 'messages':
      return page.genre === 'Messages'
    case 'campus':
      return page.genre === 'Campus'
    case 'heritage':
      return page.id.startsWith('heritage-')
    case 'culture':
      return /^(culture|heritage)-/.test(page.id)
    case 'stories':
      return ['Story', 'Traditional tale', 'Idiom'].includes(page.genre)
    case 'dialogues':
      return page.genre === 'Dialogue'
    case 'course':
      return !!courseLevel(page)
    case 'series':
      return !!sequenceFor(page.id)
    case 'illustrated':
      return !!page.lines[0].image
    case 'idioms':
      return page.genre === 'Idiom'
    case 'tales':
      return page.genre === 'Traditional tale'
    case 'world':
    case 'daily':
      return page.id.startsWith(section + '-')
    default:
      return true
  }
}
export function readingStats(
  page,
  index = new Map(deck().map((w) => [wordKey(w), w])),
  reviews = state.reviews,
) {
  const keys = new Set()
  let chars = 0
  for (const line of page.lines) {
    editionKeys(page, line.tokens).forEach((key, i) => {
      if (!isText(line.tokens[i])) return
      keys.add(key)
      chars += line.tokens[i].length
    })
  }
  const list = [...keys].map((k) => index.get(k)).filter((w) => w !== undefined)
  const familiar = list.filter((w) => reviews['Words|' + wordKey(w)]?.level > 0)
  const reviewed = list.some((w) => !!reviews['Words|' + wordKey(w)])
  const fresh = list.filter((w) => !reviews['Words|' + wordKey(w)]?.level)
  const percent = keys.size ? Math.round((100 * familiar.length) / keys.size) : 0
  const minutes = Math.max(1, Math.ceil(chars / 70))
  const count = keys.size - familiar.length
  const difficulty =
    percent >= 90 ? 'Comfortable' : percent >= 70 ? 'Some new words' : 'More to learn'
  return {
    list,
    chars,
    fresh,
    reviewed,
    first: list.filter((w) => levels[wordKey(w)] === 1).length,
    percent,
    minutes,
    count,
    difficulty,
    known: familiar.length,
    total: keys.size,
    beyond: list.filter((w) => !levels[wordKey(w)]).length,
  }
}
export function progress(page) {
  const item = shelfItem(page.id)
  return item.finished
    ? 'Finished'
    : item.recent
      ? 'Line ' + (item.place + 1) + ' of ' + page.lines.length
      : page.lines.length + ' lines'
}
export function lastRead() {
  return readings
    .filter((r) => shelfItem(r.id).recent && !shelfItem(r.id).finished)
    .sort((a, b) => shelfItem(b.id).recent - shelfItem(a.id).recent)[0]
}
export function nextRead(page) {
  const group = sequenceFor(page.id)
  if (group) {
    const part = group.ids.indexOf(page.id) + 1
    return readings.find((r) => r.id === group.ids[part])
  }
  const kind = page.id.split('-')[0]
  return readings
    .slice(readings.indexOf(page) + 1)
    .find(
      (r) =>
        !sequenceFor(r.id) &&
        (courseLevel(page) ? courseLevel(page) === courseLevel(r) : r.id.startsWith(kind + '-')),
    )
}
// Start at the next unread chapter, and avoid spoilers in personal picks.
export function suggestions(books, stats, level, omit = '', get = shelfItem) {
  const candidates = books.filter((page) => {
    if (page.id === omit || get(page.id).finished) return false
    const group = sequenceFor(page.id)
    return !group || group.ids.slice(0, group.ids.indexOf(page.id)).every((id) => get(id).finished)
  })
  const pool = candidates.filter((b) => b.course === level)
  const ranked = pool.length ? pool : candidates
  function cost(page) {
    const info = stats.get(page.id)
    const prev = sequenceFor(page.id)?.ids.indexOf(page.id) > 0
    // Prefer a small step beyond current knowledge when possible.
    return (
      Math.abs(info.percent - 90) +
      Math.max(0, info.count - 5) * 0.8 +
      info.minutes * 0.5 -
      (get(page.id).bookmarked ? 5 : 0) -
      (prev ? 9 : 0)
    )
  }
  return ranked.sort((a, b) => cost(a) - cost(b))
}
export function warmupWords(fresh, saved = state.saved, reviews = state.reviews) {
  const marked = new Set(saved)
  const priority = (w) => Number(marked.has(wordKey(w))) + (reviews['Words|' + wordKey(w)] ? 2 : 0)
  return [...fresh].sort((a, b) => priority(b) - priority(a)).slice(0, 8)
}

const trad = new Map(catalog.filter((w) => !w.entryKey).map((w) => [w.hanzi, w.traditional]))
const traditional = (tokens) => tokens.map((t) => trad.get(t) || t).join('')
const keywords = new Map(
  readings.map((p) => [
    p.id,
    normalize(
      [
        p.title,
        p.zhTitle,
        p.topic,
        p.genre,
        p.level,
        courseLevel(p),
        p.intro,
        sequenceFor(p.id)?.title,
        ...p.lines.flatMap((l) => [l.tokens.join(''), traditional(l.tokens), l.py, l.en]),
      ]
        .filter(Boolean)
        .join(' '),
    ),
  ]),
)
export function findBooks(
  { query = '', section = '', level = '', status = '', order = '' },
  stats,
) {
  const grade = /^hsk\s*([12])\b/i.exec(query.trim())
  const q = normalize(query.trim().slice(grade?.[0].length || 0))
  const matches = readings.filter((page) => {
    const item = shelfItem(page.id)
    return (
      (!grade || courseLevel(page) === 'HSK ' + grade[1]) &&
      inSection(page, section) &&
      (!level || level === page.level || level === courseLevel(page)) &&
      (!q || keywords.get(page.id).includes(q)) &&
      (!status ||
        (status === 'saved' && item.bookmarked) ||
        (status === 'reading' && item.recent && !item.finished) ||
        (status === 'finished' && item.finished))
    )
  })
  if (order === 'familiar')
    return matches.sort(
      (a, b) =>
        stats.get(b.id).percent - stats.get(a.id).percent ||
        stats.get(a.id).count - stats.get(b.id).count,
    )
  if (order === 'short')
    return matches.sort(
      (a, b) =>
        stats.get(a.id).minutes - stats.get(b.id).minutes || a.lines.length - b.lines.length,
    )
  if (order === 'title') return matches.sort((a, b) => a.title.localeCompare(b.title, 'en'))
  if (status) return matches.sort((a, b) => shelfItem(b.id).recent - shelfItem(a.id).recent)
  if (section === 'series') {
    const ids = series.flatMap((s) => s.ids)
    return matches.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
  }
  return matches
}
