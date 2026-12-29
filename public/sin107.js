/** @typedef {{id:number,title:string,zh:string,start:number,end:number,notes:number,exercises:number,pattern:string,aim:string,words:[string,string,string][],items:[string,string,string,string,string,string][]}} Lesson */
import { lessons as foundation } from './sin107-1.js'
import { lessons as continuation } from './sin107-2.js'
import { plusDays } from './textbook.js'
import { shuffled } from './sin-study.js'

export const path107 = '#notebook/classes/sin107'
export const page107 = (level, page) => path107 + '/read/' + level + '/' + page
export const lessons = [...foundation, ...continuation].map((lesson, i) => ({
  ...lesson,
  key: i + 1,
  level: i < 15 ? 1 : 2,
}))
/** @typedef {(typeof lessons)[number]} Chapter */
export const lessonAt = (level, page) =>
  lessons.find((u) => u.level === level && page >= u.start && page <= u.end)
export const printed107 = (level, page) =>
  page >= 21 && page <= 148 + (level - 1) * 2 ? String(page - 18 - level) : ''
export const lessonLabel = (key) =>
  'HSK ' + (key <= 15 ? 1 : 2) + ' · L' + String(lessons[key - 1].id).padStart(2, '0')
export function label107(level, page) {
  const u = lessonAt(level, page)
  if (u) return 'Lesson ' + u.id + ' · ' + u.title
  if (page <= 20) return page === 1 ? 'Cover' : page >= 15 ? 'Contents' : 'Introduction'
  const relative = page - 2 * (level - 1)
  return relative < 147
    ? 'Vocabulary'
    : relative === 147
      ? 'Characters'
      : relative === 148
        ? 'Radicals'
        : level === 1
          ? 'Syllables'
          : 'Back cover'
}
export function scope107(ids) {
  if (!ids.length) return 'No lessons selected'
  return [1, 2]
    .flatMap((level) => {
      const keys = ids.filter((k) => lessons[k - 1].level === level)
      if (!keys.length) return []
      if (keys.length === 1) return [lessonLabel(keys[0])]
      return [
        keys.at(-1) - keys[0] + 1 === keys.length
          ? lessonLabel(keys[0]) + '–' + String(lessons[keys.at(-1) - 1].id).padStart(2, '0')
          : 'HSK ' + level + ' · ' + keys.length + ' lessons',
      ]
    })
    .join(' + ')
}

// These are suggested study pairs. Each row starts with the HSK 2 lesson
// that builds on the corresponding HSK 1 lesson, in HSK 1 course order.
const links = [
  [8, 'Turn a greeting into a suggestion with 好吗.'],
  [10, 'Move from polite replies to polite requests with 请 and 别.'],
  [6, 'Ask for a name with 什么, then for a reason with 为什么.'],
  [3, 'Use 的 to show a relationship, then leave out the noun it describes.'],
  [11, 'Give an age, then compare two ages with 比.'],
  [12, 'Explain what you can do with 会 and how well you do it with 得.'],
  [15, 'Give a date, then announce an approaching event with 快要…了.'],
  [5, 'Order a drink or choose an item and ask about its price.'],
  [7, 'Say where someone works, then describe the distance to work with 离.'],
  [13, 'Locate something with 在 or 有, then describe its state with 着.'],
  [2, 'Tell the time and put a daily routine on a timeline.'],
  [1, 'Describe the weather, then choose the best month to travel with 最.'],
  [14, 'Contrast an activity in progress with an experience marked by 过.'],
  [9, 'Compare 了 for a completed action with 完 for finishing a task.'],
  [4, 'Use 是…的 to emphasize how something happened or who did it.'],
]
/** @param {Chapter} u */
const pair = (u) => (u.level === 1 ? u.id - 1 : links.findIndex(([id]) => id === u.id))
/** @param {Chapter} u */
export const related = (u) => lessons[u.level === 1 ? 14 + Number(links[pair(u)][0]) : pair(u)]
/** @param {Chapter} u */
export const bridge = (u) => String(links[pair(u)][1])

/** @param {Chapter} lesson */
export function steps107(lesson) {
  const sounds = lesson.level === 1 && lesson.id < 3
  return [
    ['read', 'Read the dialogue', lesson.start],
    ['notes', sounds ? 'Study pinyin' : 'Study the pattern', lesson.notes],
    ['exercises', sounds ? 'Try the sound drills' : 'Printed exercises', lesson.exercises],
    ['review', 'Practice in Inkstone', lesson.notes],
  ].map(([key, name, page]) => ({
    lesson,
    name: String(name),
    page: Number(page),
    id: lesson.key + '-' + key,
  }))
}
/** @param {import('./classes.js').StandardBook} book */
export function weeks107(book) {
  const steady = book.pace === 'steady'
  const groups = steady
    ? lessons.map((u) => [u])
    : lessons
        .slice(0, 15)
        .map((u, i) => (book.pace === 'paired' ? [u, related(u)] : lessons.slice(2 * i, 2 * i + 2)))
  const date = (n) => (book.start ? plusDays(book.start, n) : '')
  return groups.map((group, i) => ({
    week: i + 1,
    start: date(i * 7),
    lessons: group,
    tasks: group.flatMap((lesson, j) =>
      steps107(lesson).map((step, k) => ({
        ...step,
        date: date(i * 7 + (steady ? [0, 1, 3, 5][k] : [0, 1, 2, 6][k] + (k === 3 ? 0 : j * 3))),
      })),
    ),
  }))
}
/** @param {import('./classes.js').ClassExam} exam */
export function slots107(exam) {
  if (exam.course !== 'SIN 107' || !exam.units?.length) return []
  const days = Math.min(
    13,
    Math.max(0, (Date.parse(exam.date) - Date.parse(exam.start)) / 86400000),
  )
  const ids = exam.units
  const blocks = Math.max(1, days - (days >= 3 ? 1 : 0))
  return Array.from({ length: days + 1 }, (_, i) => {
    const kind = i === days ? 'warmup' : i >= blocks ? 'mock' : 'practice'
    const part =
      kind === 'practice'
        ? ids.slice(
            Math.floor((i * ids.length) / blocks),
            Math.max(
              Math.floor(((i + 1) * ids.length) / blocks),
              Math.floor((i * ids.length) / blocks) + 1,
            ),
          )
        : ids
    return {
      date: plusDays(exam.date, i - days),
      kind,
      ids: part,
      title:
        kind === 'warmup'
          ? 'Exam day warm-up'
          : kind === 'mock'
            ? 'Mixed mock exam'
            : scope107(part),
    }
  })
}

// Workbook storage uses a single code unit per item. Keep stable, disjoint
// private-use slots for sentence and vocabulary questions, never shown as text.
const token = (key, index) => String.fromCharCode(0xe000 + (key - 1) * 64 + index)
const cards = lessons.map((u) => [
  ...u.items.map((_, i) => token(u.key, i)),
  ...u.words.map((_, i) => token(u.key, 32 + i)),
])
export const unit107 = new Map(
  cards.flatMap((row, i) => row.map((c) => /** @type {[string, number]} */ ([c, i + 1]))),
)
/** @param {number[]} ids */
export const material107 = (ids, filter = 'all') =>
  ids.flatMap((k) => {
    const row = cards[k - 1],
      n = lessons[k - 1].items.length
    return filter === 'sentences' ? row.slice(0, n) : filter === 'words' ? row.slice(n) : row
  })
/** @param {string[]} chars @param {number} seed @returns {import('./workbook.js').Question[]} */
export function questions107(chars, seed) {
  return chars.map((char) => {
    const unit = unit107.get(char),
      u = lessons[unit - 1],
      idx = (char.charCodeAt(0) - 0xe000) % 64
    const mix = seed + char.charCodeAt(0) * 9173
    if (idx < 32) {
      const [cue, prompt, answer, b, c, why] = u.items[idx]
      return {
        char,
        unit,
        kind: 'Complete the sentence',
        cue,
        prompt,
        answer,
        choices: shuffled([answer, b, c], mix),
        explain: cue.replace('□', answer) + ' ' + why,
        page: u.notes,
      }
    }
    const [zh, py, en] = u.words[idx - 32]
    const options = shuffled(
      u.words.filter(([word, , gloss]) => word !== zh && en !== gloss),
      mix,
    ).slice(0, 3)
    const chinese = (mix & 1) === 1
    const answer = chinese ? zh : en
    return {
      char,
      unit,
      kind: 'Vocabulary',
      prompt: chinese ? 'Choose the Chinese word' : 'Choose the meaning',
      cue: chinese ? en : zh,
      answer,
      choices: shuffled([answer, ...options.map((w) => w[chinese ? 0 : 2])], mix + 53),
      explain: zh + ' · ' + py + ' · ' + en,
      page: u.start,
    }
  })
}
export function mock107(ids, seed) {
  const pool = shuffled(material107(ids), seed)
  const first = shuffled(ids, seed + 51).map((id) => pool.find((c) => unit107.get(c) === id))
  return shuffled([...new Set([...first, ...pool])].slice(0, 20), seed + 9)
}

export const choiceCount107 = (char) => ((char.charCodeAt(0) - 0xe000) % 64 < 32 ? 3 : 4)

// Exam scope may be larger than the sampled paper. A prep session needs
// an actual response in today's selection, even if the deadline elapsed.
export function practicedSlot(rounds, examId, slot) {
  return Object.values(rounds ?? {}).some(
    (r) =>
      r.exam === examId &&
      r.date === slot.date &&
      (slot.kind !== 'mock' || r.mode === 'mock') &&
      [...r.chars].some((c, i) => slot.ids.includes(unit107.get(c)) && r.answers?.[i] !== -1),
  )
}
