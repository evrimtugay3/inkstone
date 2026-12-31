import { validSimulator, validTimedRound } from './syntax-final.js'
import { answeredCount } from './course-activity.js'
import { unit107, choiceCount107 } from './sin107.js'
import { units } from './sin123.js'

// A folder links to notebook keys, not copies of the card or its review history.
/** @typedef {{title:string,course:string,week:string,book:string,unit:string,notes:string,words:string[]}} ClassFolder */
/** @typedef {{title:string,course:string,date:string,time?:string,kind:string,folders:string[],start:string,units?:number[]}} ClassExam */
/** @typedef {{hits:number,misses:number,streak:number,last:string,due:string}} ReviewCard */
/** @typedef {{mode:'workbook'|'review'|'exam'|'mock',units:number[],chars:string,exam?:string}} PracticeScope */
/** @typedef {PracticeScope & {seed:number,answers:number[],id?:string,elapsed?:number}} WorkbookSession */
/** @typedef {PracticeScope & {date:string,correct:number,wrong:string,seed?:number,answers?:number[],timed?:{duration:number,elapsed:number,split:number}}} StudyRound */
/** @typedef {{page?:number,start?:string,bookmarks?:Record<string,string>,tasks?:Record<string,boolean>,review?:Record<string,ReviewCard>,rounds?:Record<string,StudyRound>,session?:WorkbookSession,activity?:import('./course-activity.js').CourseActivity}} CourseBook */
/** @typedef {{hits:number,misses:number,streak:number,last:string}} LabResult */
/** @typedef {CourseBook & {simulator?:import('./syntax-final.js').TimedAttempt,lab?:Record<string,LabResult>,volume?:number,pages?:Record<number,number>,pace?:'steady'|'intensive'|'paired',selected?:Record<number,number>}} StandardBook */
/** @typedef {{sin123?:CourseBook,sin107?:StandardBook}} CourseBooks */

export const courseNames = new Map([
  ['SIN 107', 'Chinese syntax'],
  ['SIN 113', 'Sentence patterns I'],
  ['SIN 115', 'Introduction to Sinology'],
  ['SIN 121', 'Chinese phonetics'],
  ['SIN 123', 'Chinese writing'],
])
export const examKinds = ['Quiz', 'Midterm', 'Final', 'Other']
export const noteLimit = 16000

// Times are local wall-clock values. Leave exams without a time at the end of each day.
/** @param {ClassExam} a @param {ClassExam} b */
export function compareExams(a, b) {
  return (
    a.date.localeCompare(b.date) ||
    (a.time ?? '24:00').localeCompare(b.time ?? '24:00') ||
    a.title.localeCompare(b.title, 'en') ||
    a.course.localeCompare(b.course, 'en')
  )
}

export function courseOptions(state) {
  return [
    ...new Set([
      ...courseNames.keys(),
      ...Object.values(state.classFolders || {}).map((f) => f.course),
      ...Object.values(state.classExams || {}).map((e) => e.course),
      ...state.extra.map((w) => w.course).filter(Boolean),
    ]),
  ]
}
const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
const text = (v, n) => typeof v === 'string' && v.length <= n
const present = (v, n) => text(v, n) && v.trim().length > 0
const validDate = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d
const uuid = (id) => typeof id === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(id)
const records = (map, valid) =>
  object(map) &&
  Object.entries(map).every(
    ([id, v]) =>
      uuid(id) && object(v) && present(v.course, 60) && present(v.title, 100) && valid(v),
  )
const list = (items, valid) =>
  Array.isArray(items) &&
  new Set(items).size === items.length &&
  items.every((k) => typeof k === 'string' && valid(k))

// Positions refer to the PDF scan, including the front matter. An empty
// bookmark note is a saved page. Only completed tasks are stored.
const bookPage = (n) => Number.isInteger(n) && n >= 1 && n <= 141
const bookTask = /^(?:0-read|(?:[1-9]|1[0-5])-(?:read|practice|write|review))$/
const unitOf = new Map(units.flatMap((u) => [...u.chars].map((char) => [char, u.id])))
const validUnits = (ids, max = units.length) =>
  Array.isArray(ids) &&
  ids.length > 0 &&
  ids.length <= max &&
  ids.every((n, i) => Number.isInteger(n) && n >= 1 && n <= max && (!i || ids[i - 1] < n))
const count = (n) => Number.isSafeInteger(n) && n >= 0
function validReview(card) {
  if (!object(card)) return false
  const { hits, misses, streak, last, due } = card
  return (
    Object.keys(card).every((k) => ['hits', 'misses', 'streak', 'last', 'due'].includes(k)) &&
    [hits, misses, streak].every(count) &&
    count(hits + misses) &&
    hits + misses > 0 &&
    streak <= hits &&
    validDate(last) &&
    validDate(due) &&
    due >= last &&
    (streak > 0 || due === last)
  )
}

// Exam references remain valid if the student later removes or reschedules the exam.
function validScope(item, fields, source) {
  if (
    !object(item) ||
    !validUnits(item.units, source === unit107 ? 30 : units.length) ||
    !present(item.chars, source.size)
  )
    return false
  const chars = new Set(item.chars)
  return (
    Object.keys(item).every((k) => ['mode', 'chars', 'units', 'exam', ...fields].includes(k)) &&
    ['workbook', 'review', 'exam', 'mock'].includes(item.mode) &&
    (item.exam === undefined || uuid(item.exam)) &&
    chars.size === item.chars.length &&
    [...chars].every((c) => item.units.includes(source.get(c)))
  )
}
function validLab(lab) {
  return (
    object(lab) &&
    Object.entries(lab).every(([id, card]) => {
      if (!/^(builder|translate)-([1-9]|[12]\d|30)-[0-4]$/.test(id) || !object(card)) return false
      const { hits, misses, streak, last } = card
      return (
        Object.keys(card).length === 4 &&
        [hits, misses, streak, hits + misses].every(count) &&
        hits + misses > 0 &&
        streak <= hits &&
        validDate(last)
      )
    })
  )
}
function validAnswers(item, source) {
  return (
    count(item.seed) &&
    item.seed <= 2147483647 &&
    Array.isArray(item.answers) &&
    item.answers.length <= item.chars.length &&
    item.answers.every(
      (n, i) =>
        (item.timed && n === -1) ||
        (count(n) && n < (source === unit107 ? choiceCount107(item.chars[i]) : 4)),
    )
  )
}
function validSession(item, source) {
  return (
    validScope(item, ['seed', 'answers', 'id', 'elapsed'], source) &&
    validAnswers(item, source) &&
    (item.id === undefined || uuid(item.id)) &&
    (item.elapsed === undefined ||
      (item.mode === 'mock' && count(item.elapsed) && item.elapsed <= 300 * item.answers.length))
  )
}
function validActivity({ activity, rounds = {}, session, simulator }, standard) {
  if (activity === undefined) return true
  if (!object(activity)) return false
  let attempts = 0,
    seconds = 0
  for (const [id, days] of Object.entries(activity)) {
    if ((id !== 'previous' && !uuid(id)) || !object(days) || !Object.keys(days).length) return false
    let total = 0,
      correct = 0,
      time = 0
    for (const [date, row] of Object.entries(days)) {
      if (!validDate(date) || !Array.isArray(row) || row.length !== 3 || !row.every(count))
        return false
      const [n, r, s] = row
      // A final can run for the full 30 minutes with just one answer.
      if (!n || r > n || s > Math.max(standard ? 1800 : 0, n * 300)) return false
      total += n
      correct += r
      time += s
    }
    if (id === simulator?.id) return false
    if (id === session?.id && (session.mode === 'mock' || total > session.answers.length))
      return false
    const round = rounds[id]
    if (round && (total !== answeredCount(round) || correct !== round.correct)) return false
    if (round?.timed && time !== round.timed.elapsed) return false
    attempts += total
    seconds += time
  }
  return (
    count(attempts) &&
    count(seconds) &&
    Object.entries(rounds).every(([id, round]) => !answeredCount(round) || activity[id])
  )
}
function validRound(item, source) {
  return (
    validScope(
      item,
      ['date', 'correct', 'wrong', 'seed', 'answers', ...(source === unit107 ? ['timed'] : [])],
      source,
    ) &&
    (item.timed === undefined ||
      (object(item.timed) && Array.isArray(item.answers) && validTimedRound(item))) &&
    ((item.seed === undefined && item.answers === undefined) ||
      (validAnswers(item, source) && item.answers.length === item.chars.length)) &&
    validDate(item.date) &&
    count(item.correct) &&
    text(item.wrong, item.chars.length) &&
    item.correct + item.wrong.length === item.chars.length &&
    new Set(item.wrong).size === item.wrong.length &&
    [...item.wrong].every((c) => item.chars.includes(c))
  )
}
const roundLimit = 120
// The insertion order breaks ties for multiple practice sessions on the same day.
/** @param {Record<string,StudyRound>} rounds */
export function recentRounds(rounds) {
  return Object.fromEntries(
    Object.entries(rounds)
      .sort(([, a], [, b]) => a.date.localeCompare(b.date))
      .slice(-roundLimit),
  )
}

export function validCourseBooks(books) {
  if (books === undefined) return true
  return (
    object(books) &&
    Object.entries(books).every(
      ([id, book]) => (id === 'sin123' || id === 'sin107') && validBook(book, id === 'sin107'),
    )
  )
}
function validBook(book, standard) {
  if (!object(book)) return false
  const source = standard ? unit107 : unitOf
  const fields = ['start', 'bookmarks', 'tasks', 'review', 'rounds', 'session', 'activity']
  const cursors = (map, lesson) =>
    object(map) &&
    Object.entries(map).every(
      ([level, n]) =>
        ['1', '2'].includes(level) &&
        Number.isInteger(n) &&
        n >= 1 &&
        n <= (lesson ? 15 : 147 + Number(level) * 2),
    )
  if (standard) {
    fields.push('volume', 'pages', 'selected', 'pace', 'lab', 'simulator')
    if (
      (book.lab !== undefined && !validLab(book.lab)) ||
      (book.simulator !== undefined && !validSimulator(book.simulator)) ||
      ![undefined, 1, 2].includes(book.volume) ||
      ![undefined, 'steady', 'paired', 'intensive'].includes(book.pace) ||
      !cursors(book.pages === undefined ? {} : book.pages, false) ||
      !cursors(book.selected === undefined ? {} : book.selected, true)
    )
      return false
  } else fields.push('page')
  const validBookmark = (p) =>
    standard
      ? /^[12]-[1-9]\d{0,2}$/.test(p) && cursors({ [p[0]]: Number(p.slice(2)) }, false)
      : String(Number(p)) === p && bookPage(Number(p))
  const task = standard ? /^(?:[1-9]|[12]\d|30)-(?:read|notes|exercises|review)$/ : bookTask
  const { page, start, bookmarks = {}, tasks = {}, review = {}, rounds = {}, session } = book
  return (
    Object.keys(book).every((k) => fields.includes(k)) &&
    (session === undefined || validSession(session, source)) &&
    object(rounds) &&
    (!session?.id || (!Object.hasOwn(rounds, session.id) && session.id !== book.simulator?.id)) &&
    (!book.simulator || !Object.hasOwn(rounds, book.simulator.id)) &&
    Object.keys(rounds).length <= roundLimit &&
    Object.entries(rounds).every(([id, r]) => uuid(id) && validRound(r, source)) &&
    validActivity(book, standard) &&
    object(review) &&
    Object.entries(review).every(([c, card]) => source.has(c) && validReview(card)) &&
    (page === undefined || bookPage(page)) &&
    (start === undefined || validDate(start)) &&
    object(bookmarks) &&
    Object.entries(bookmarks).every(([p, note]) => validBookmark(p) && text(note, 300)) &&
    object(tasks) &&
    Object.entries(tasks).every(([key, done]) => task.test(key) && done === true)
  )
}

export function validClasses(
  { classFolders: folders = {}, classExams: exams = {}, courseBooks = {} },
  knownWords = undefined,
) {
  return (
    validCourseBooks(courseBooks) &&
    records(
      folders,
      (f) =>
        typeof f.week === 'string' &&
        /^([1-9]|[1-4]\d|5[0-2])$/.test(f.week) &&
        text(f.book, 100) &&
        text(f.unit, 80) &&
        text(f.notes, noteLimit) &&
        list(f.words, (k) => (knownWords ? knownWords.has(k) : !!k)),
    ) &&
    records(
      exams,
      (e) =>
        examKinds.includes(e.kind) &&
        (e.units === undefined ||
          (e.course === 'SIN 123' && validUnits(e.units)) ||
          (e.course === 'SIN 107' && validUnits(e.units, 30))) &&
        validDate(e.date) &&
        (e.time === undefined ||
          (typeof e.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(e.time))) &&
        validDate(e.start) &&
        e.start <= e.date &&
        list(e.folders, (k) => Object.hasOwn(folders, k) && folders[k].course === e.course),
    )
  )
}

export function rescopeExams(exams, id, course) {
  // An empty selection means the whole course. Retain the other explicit
  // selections when a folder moves to another course or is removed.
  const next = { ...exams }
  for (const [key, exam] of Object.entries(exams ?? {})) {
    if (exam.course !== course && exam.folders.includes(id))
      next[key] = { ...exam, folders: exam.folders.filter((k) => k !== id) }
  }
  return next
}

// Recheck the preview against the current notebook. A different tab may
// have added a card, or a replacement backup may have changed the folder.
export function prepareImport(notebook, id, keys, additions, known) {
  const f = notebook.classFolders?.[id]
  if (!f) throw Error('This folder has changed. Reopen it to continue.')
  const extras = additions.map(({ hanzi, pinyin, english, example, translation, note }) => {
    if (known.has(hanzi) || !keys.includes(hanzi))
      throw Error('The vocabulary changed. Preview this list again.')
    return {
      hanzi,
      pinyin,
      english,
      example,
      translation,
      note,
      course: f.course,
      week: f.week,
      topic: f.course + ' · Week ' + f.week,
    }
  })
  const fresh = new Set(extras.map((w) => w.hanzi))
  if (fresh.size !== extras.length || keys.some((k) => !known.has(k) && !fresh.has(k)))
    throw Error('Preview this list again to check the words.')
  const words = [...new Set([...f.words, ...keys])]
  return {
    classFolders: { ...notebook.classFolders, [id]: { ...f, words } },
    extra: [...extras, ...notebook.extra],
  }
}

// Allow for the sync envelope as well as the format field in JSON backups.
export function fitsNotebook(notebook, patch) {
  return (
    new Blob([
      JSON.stringify({
        version: Number.MAX_SAFE_INTEGER,
        data: { ...notebook, ...patch },
      }),
    ]).size <=
    4 * 1024 * 1024
  )
}
