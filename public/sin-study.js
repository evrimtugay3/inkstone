// SIN 123 practice is kept separate from flashcard grades and handwriting.
import { units } from './sin123.js'
import { bookPath, plusDays } from './textbook.js'

export const allUnits = units.map((u) => u.id)
export const finalUnits = allUnits.slice(0, 13)
export const prepUrl = bookPath + '/final'
export const weekUrl = bookPath + '/calendar'
export const workbookUrl = bookPath + '/workbook'
export const reviewUrl = bookPath + '/review'
export const roundUrl = bookPath + '/session'
/** @param {number[]} ids @returns {string[]} */
export const material = (ids) => ids.flatMap((id) => [...units[id - 1].chars])
export const unitFor = (c) => units.find((u) => u.chars.includes(c))?.id
export const modeNames = {
  workbook: 'Workbook',
  exam: 'Exam practice',
  review: 'Smart review',
  mock: 'Mock exam',
}
export function scopeName(ids) {
  if (ids.length === 1) return 'Unit ' + ids[0]
  if (ids.length === ids.at(-1) - ids[0] + 1) return 'Units ' + ids[0] + '–' + ids.at(-1)
  return ids.length + ' units'
}
/** @param {number[]} ids @param {import('./classes.js').CourseBook} book @param {string} today */
export function stats(ids, book, today) {
  const chars = material(ids)
  const cards = book.review ?? {}
  const seen = chars.filter((c) => cards[c])
  const ready = seen.filter((c) => cards[c].streak >= 2)
  const due = seen.filter((c) => cards[c].due <= today)
  const missed = due.filter((c) => cards[c].streak === 0)
  const next = seen
    .map((c) => cards[c].due)
    .filter((s) => s > today)
    .sort()[0]
  return { chars, seen, ready, due, missed, next }
}
// Use a seeded shuffle for repeatable, balanced mock exams. Include at least
// one question per selected unit when there is room.
export function shuffled(list, seed) {
  const result = [...list]
  let x = seed >>> 0
  for (let i = result.length - 1; i > 0; i--) {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    const j = Math.floor((x / 4294967296) * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function mockItems(ids, seed, count = 20) {
  const pool = shuffled(material(ids), seed)
  const first = ids.map((id) => pool.find((c) => units[id - 1].chars.includes(c)))
  return shuffled([...new Set([...first, ...pool])].slice(0, count), seed + 9)
}

// Seen only once, due again and never seen are distinct learning states.
/** @param {string[]} pool @returns {string[]} */
export function priority(pool, book, today, seed = 0) {
  const cards = book.review ?? {}
  const score = (c) => {
    const r = cards[c]
    if (!r) return 2
    if (!r.streak) return 0
    if (r.due <= today) return 1
    return r.streak === 1 ? 3 : 4
  }
  return shuffled(pool, seed).sort(
    (a, b) =>
      score(a) - score(b) ||
      (cards[a]?.due ?? '').localeCompare(cards[b]?.due ?? '') ||
      (cards[b]?.misses || 0) - (cards[a]?.misses || 0),
  )
}

/** @param {import('./classes.js').ReviewCard | undefined} previous @param {boolean} right @param {string} date */
export function gradeReview(previous, right, date) {
  const streak = right ? (previous?.streak ?? 0) + 1 : 0
  const wait = [0, 1, 3, 7, 14, 30, 60][Math.min(streak, 6)]
  return {
    hits: (previous?.hits ?? 0) + Number(right),
    misses: (previous?.misses ?? 0) + Number(!right),
    streak,
    last: date,
    due: plusDays(date, wait),
  }
}

export function updateReview(book, round) {
  const review = { ...book.review }
  for (const ch of round.chars) {
    review[ch] = gradeReview(review[ch], !round.wrong.includes(ch), round.date)
  }
  return review
}

// Each character has a fixed slot, so a new mistake never moves the rest of
// the calendar. Short windows get multiple 12-character rounds per study day.
export function timetable(exam, book) {
  const end = exam.date
  const days = Math.max(0, Math.min(13, (Date.parse(end) - Date.parse(exam.start)) / 86400000))
  const begin = plusDays(end, -days)
  const chars = material(exam.units)
  const blocks = Math.min(chars.length, days >= 3 ? days - 1 : Math.max(1, days))
  const dates = Array.from({ length: days + 1 }, (_, i) => plusDays(begin, i))
  return dates.map((date, i) => {
    const kind =
      i === days ? 'warmup' : days >= 3 && i === days - 1 ? 'mock' : i >= blocks ? 'recap' : 'learn'
    const target =
      kind === 'learn'
        ? chars.slice(
            Math.floor((i * chars.length) / blocks),
            Math.floor(((i + 1) * chars.length) / blocks),
          )
        : chars
    const ids = [...new Set(target.map(unitFor))]
    const total =
      kind === 'learn' ? target.length : Math.min(kind === 'mock' ? 20 : 6, chars.length)
    const done =
      kind === 'learn'
        ? target.filter((c) => (book.review?.[c]?.last ?? '') >= begin).length
        : Math.min(
            total,
            new Set(
              Object.values(book.rounds ?? {})
                .filter(
                  (r) =>
                    r.date === date &&
                    (!exam.id || !r.exam || r.exam === exam.id) &&
                    (kind === 'mock' ? r.mode === 'mock' : true) &&
                    r.units.every((id) => exam.units.includes(id)),
                )
                .flatMap((r) => [...r.chars]),
            ).size,
          )
    return {
      date,
      kind,
      target,
      ids,
      total,
      done,
      title:
        kind === 'warmup'
          ? 'Exam day warm-up'
          : kind === 'mock'
            ? 'Mixed mock exam'
            : kind === 'recap'
              ? 'Character review'
              : scopeName(ids),
    }
  })
}

// Recovery catches missed days. Include a limited number of weak characters
// so frequent misses cannot starve the remaining syllabus.
export function examBatch(exam, book, today, seed, selected = today) {
  const days = timetable(exam, book)
  const slot =
    days.find((s) => s.date === selected) ?? (selected < days[0].date ? days[0] : days.at(-1))
  const pool = material(exam.units)
  const sorted = priority(pool, book, today, seed)
  if (slot.kind === 'mock') return { mode: 'mock', chars: mockItems(exam.units, seed) }
  if (slot.kind === 'warmup' || slot.kind === 'recap')
    return { mode: 'exam', chars: sorted.slice(0, 6) }
  const recent = days[0].date
  const missed = sorted
    .filter((c) => book.review?.[c]?.streak === 0 && (book.review?.[c]?.last ?? '') >= recent)
    .slice(0, 2)
  const incomplete = (targets) => targets.filter((c) => (book.review?.[c]?.last ?? '') < recent)
  const catchup =
    selected === today
      ? days
          .filter((s) => s.date < today && s.kind === 'learn')
          .flatMap((s) => incomplete(s.target))
      : []
  const needed = [...incomplete(slot.target), ...catchup]
  const chars = needed.length
    ? [...new Set([...missed, ...needed])].slice(0, 12)
    : priority(slot.target, book, today, seed).slice(0, 12)
  return { mode: 'exam', chars }
}
export function unscheduledBatch(ids, book, today, seed) {
  const pool = material(ids)
  const sequence = priority(pool, book, today, seed)
  const fresh = pool.filter((c) => !book.review?.[c])
  if (!fresh.length) return sequence.slice(0, 12)
  return [
    ...new Set([...sequence.filter((c) => book.review?.[c]?.due <= today).slice(0, 3), ...fresh]),
  ].slice(0, 12)
}
