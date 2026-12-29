import { units } from './sin123.js'

export const bookPath = '#notebook/classes/books'
export const bookBase = '/api/textbooks/sin123/'
export const pageCount = 141
export const bookTitle = 'Chinese with Me'
export const unitLabel = (id) => (id === 0 ? 'Introduction' : 'Unit ' + id)
export const unitUrl = (id) => bookPath + '/' + id
/** @param {number} p @param {number=} from */
export const readPage = (p, from = undefined) =>
  bookPath + '/read/' + p + (from == null ? '' : '/' + from)
export const sectionAt = (p) => units.find((u) => p >= u.start && p <= u.end)
export const printed = (p) =>
  p >= 18 ? String(p - 17) : p >= 7 && p <= 16 ? 'Intro ' + (p - 6) : ''
export const pageName = (p) => {
  if (p <= 6) return p === 1 ? 'Cover' : 'Front matter'
  if (p <= 16) return 'Introduction'
  if (p === 17) return 'Contents'
  if (p >= 137) return 'Character index'
  if (p >= 134) return 'Unit lists'
  if (p >= 130) return 'Answer key'
  const u = sectionAt(p)
  return !u
    ? 'Textbook'
    : unitLabel(u.id) +
        ' · ' +
        (p >= u.writing ? 'Writing' : p >= u.exercise ? 'Exercises' : u.title)
}

// Map sessions to the printed sections. The answer key is shared by several units.
export function taskAt(page, from) {
  const u = sectionAt(page)
  if (u) return weekTasks(u)[page >= u.writing ? 2 : page >= u.exercise ? 1 : 0]
  if (page >= 7 && page <= 16) return { id: '0-read', name: 'Writing basics' }
  if (from && (from.answers === page || (from.id === 13 && page === 133))) return weekTasks(from)[3]
}
export const sections = [
  { title: 'Cover & preface', page: 1 },
  { title: 'Introduction', page: 7 },
  { title: 'Strokes & stroke order', page: 11 },
  { title: 'Contents', page: 17 },
  ...units.map((u) => ({
    title: unitLabel(u.id) + ' · ' + u.title,
    page: u.start,
    radicals: u.radicals,
  })),
  { title: 'Answer key', page: 130 },
  { title: 'Unit lists', page: 134 },
  { title: 'Character index', page: 137 },
]

export const studySteps = [
  { key: 'read', name: 'Meet the radicals', field: 'start', icon: 'BookOpen', offset: 0 },
  { key: 'practice', name: 'Try the exercises', field: 'exercise', icon: 'PenLine', offset: 2 },
  { key: 'write', name: 'Practice stroke order', field: 'writing', icon: 'Brush', offset: 4 },
  { key: 'review', name: 'Check your answers', field: 'answers', icon: 'CircleCheck', offset: 6 },
]
export function weekTasks(unit) {
  return studySteps.map((step) => ({
    ...step,
    id: unit.id + '-' + step.key,
    page: unit[step.field],
  }))
}
export const doneCount = (id, book) =>
  studySteps.filter((step) => book.tasks?.[id + '-' + step.key]).length
export function plusDays(date, n) {
  const d = new Date(date + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().split('T')[0]
}
export function weekDate(start, id, offset = 0) {
  return plusDays(start, (id - 1) * 7 + offset)
}
export function currentWeek(start, today) {
  if (!start) return 0
  const d = Math.floor((Date.parse(today) - Date.parse(start)) / 604800000) + 1
  return d > 0 && d <= units.length ? d : 0
}
export function suggestedWeek(book, today) {
  const unfinished = units.filter((u) => doneCount(u.id, book) < 4)
  const current = currentWeek(book.start, today)
  const past = unfinished.find((u) => u.id <= current)
  return (unfinished.find((u) => u.id === current) || past || unfinished[0])?.id || units.length
}
export function nextTask(book, today) {
  if (!book.start || today < book.start) return
  const pending = units.flatMap((u) =>
    weekTasks(u)
      .filter((task) => !book.tasks?.[task.id])
      .map((task) => ({ ...task, unit: u.id, date: weekDate(book.start, u.id, task.offset) })),
  )
  return pending.find((step) => step.date === today) || pending.find((step) => step.date < today)
}
export const normalize = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
