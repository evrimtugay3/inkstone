// A folder links to notebook keys, not copies of the card or its review history.
/** @typedef {{title:string,course:string,week:string,book:string,unit:string,notes:string,words:string[]}} ClassFolder */
/** @typedef {{title:string,course:string,date:string,time?:string,kind:string,folders:string[],start:string}} ClassExam */
/** @typedef {{page?:number,start?:string,bookmarks?:Record<string,string>,tasks?:Record<string,boolean>}} CourseBook */
/** @typedef {{sin123?:CourseBook}} CourseBooks */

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
const records = (map, valid) =>
  object(map) &&
  Object.entries(map).every(
    ([id, v]) =>
      /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(id) &&
      object(v) &&
      present(v.course, 60) &&
      present(v.title, 100) &&
      valid(v),
  )
const list = (items, valid) =>
  Array.isArray(items) &&
  new Set(items).size === items.length &&
  items.every((k) => typeof k === 'string' && valid(k))

// Positions refer to the PDF scan, including the front matter. An empty
// bookmark note is a saved page. Only completed tasks are stored.
const bookPage = (n) => Number.isInteger(n) && n >= 1 && n <= 141
const bookTask = /^(?:0-read|(?:[1-9]|1[0-5])-(?:read|practice|write|review))$/
export function validCourseBooks(books) {
  if (books === undefined) return true
  if (!object(books) || Object.keys(books).some((k) => k !== 'sin123')) return false
  if (books.sin123 === undefined) return true
  const book = books.sin123
  if (!object(book)) return false
  const { page, start, bookmarks = {}, tasks = {} } = book
  return (
    Object.keys(book).every((k) => ['page', 'start', 'bookmarks', 'tasks'].includes(k)) &&
    (page === undefined || bookPage(page)) &&
    (start === undefined || validDate(start)) &&
    object(bookmarks) &&
    Object.entries(bookmarks).every(
      ([p, note]) => String(Number(p)) === p && bookPage(Number(p)) && text(note, 300),
    ) &&
    object(tasks) &&
    Object.entries(tasks).every(([key, done]) => bookTask.test(key) && done === true)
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
      JSON.stringify({ version: Number.MAX_SAFE_INTEGER, data: { ...notebook, ...patch } }),
    ]).size <=
    4 * 1024 * 1024
  )
}
