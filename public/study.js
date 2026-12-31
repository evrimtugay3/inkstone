import { appendAttempts } from './skill-history.js'
import { courseDays } from './course-activity.js'
import { catalog } from './glossary.js'
import { hasRecording } from './audio.js'
import { buildPlan } from './adaptive.js'
import {
  cardMap,
  gradeCard,
  asExercise,
  issueKey,
  fromLog,
  trackIssue,
  directionLabels,
} from './memory.js'
export { cardSchedule, retrievability, directionLabels } from './memory.js'
import { wordKey, levels } from './levels.js'
import { words } from './lessons.js'
import { recognition, recognitionTwo, handwriting } from './chars.js'
import { enqueue } from './sync.js'
export function day(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((v) => String(v).padStart(2, '0'))
    .join('-')
}
/** @typedef {{date:string,index:number,plan:[string,string|number,string?][],score:number,settings?:Preferences}} StudyPlan */
/** @type {{guided?:import('./guided.js').Guided,skillHistory?:import("./skill-history.js").SkillHistory,quickAccess?:string[],resume?:import("./resume.js").Resume,courseBooks?:import("./classes.js").CourseBooks,classFolders?:Record<string,import("./classes.js").ClassFolder>,classExams?:Record<string,import("./classes.js").ClassExam>,saved:string[],extra:typeof words,issues?:Record<string,any>,reviews:Record<string,{level:number,due:number,first?:string,cards?:Record<string,any>}>,log:{kind:string,id:string|number,date:string,right:boolean,direction?:string,answer?:string|number,seconds?:number}[],daily:StudyPlan|null,preferences?:Preferences,readingDays?:Record<string,Record<string,number>>,shelf?:Record<string,{place:number,bookmarked:boolean,finished:boolean,recent:number}>,clips?:{id:string,hanzi:string,pinyin:string,english:string,tokens:string[]}[],tests?:import("./exams.js").TestBook,decks?:Record<string,string[]>,totals?:Record<string,{attempts:number,seconds:number,right:number}>}} */
export const state = { saved: [], extra: [], reviews: {}, log: [], daily: null }
export function save() {
  enqueue(state)
}
const builtIn = new Set(catalog.map(wordKey))
/** @returns {typeof words} */
export function deck() {
  const copy = new Map(state.extra.map((w) => [wordKey(w), w]))
  return [
    ...catalog.map((w) => copy.get(wordKey(w)) || w),
    ...state.extra.filter((w) => !builtIn.has(wordKey(w))),
  ]
}
export const chars = () => [
  ...new Set([
    '人',
    '一',
    '大',
    '口',
    '木',
    '水',
    ...recognition,
    ...recognitionTwo,
    ...handwriting,
    ...words.flatMap((w) => [...w.hanzi]),
  ]),
]
export function shuffle(list) {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
export const skills = [
  'Words',
  'Tones',
  'Tone pairs',
  'Dictation',
  'Listening',
  'Confusing words',
  'Grammar',
  'Reading',
  'Sentences',
  'Writing',
  'Practice tests',
]
export function schedule(previous, grade, now = new Date()) {
  const level = Math.min(6, Math.max(0, previous?.level || 0))
  const step =
    grade === 'Again'
      ? 0
      : grade === 'Hard'
        ? Math.max(1, level - 1)
        : Math.min(6, level + (grade === 'Easy' ? 2 : 1))
  const interval =
    {
      Hard: [1, 1, 2, 3, 7, 14, 30],
      Good: [3, 3, 7, 14, 30, 60, 90],
      Easy: [7, 7, 14, 30, 60, 90, 120],
      Standard: [1, 3, 7, 14, 30, 60, 60],
    }[grade]?.[level] || 0
  const due = new Date(now)
  if (!step) due.setMinutes(due.getMinutes() + 10)
  else {
    due.setDate(due.getDate() + interval)
    due.setHours(0, 0, 0, 0)
  }
  return { level: step, due: due.getTime(), interval }
}
function addActivity(totals, row) {
  const entry = (totals[row.date] ??= { attempts: 0, seconds: 0, right: 0 })
  entry.attempts++
  entry.seconds += row.seconds || 0
  if (row.right) entry.right++
}
// The practice log and its cumulative totals are a pair for sync and backup.
// Merge course scores into a read-only report, never into the saved log.
function practiceTotals() {
  if (state.totals) return state.totals
  const totals = {}
  for (const row of state.log) addActivity(totals, row)
  return totals
}
export function activityTotals() {
  const totals = { ...practiceTotals() }
  for (const [date, courses] of Object.entries(courseDays(state.courseBooks))) {
    const day = { ...(totals[date] ?? { attempts: 0, right: 0, seconds: 0 }) }
    for (const [n, r, s] of Object.values(courses)) {
      day.attempts += n
      day.right += r
      day.seconds += s
    }
    totals[date] = day
  }
  return totals
}
export const answerSeconds = (seconds) => Math.min(300, Math.max(0, Math.round(seconds)))
/** @param {string=} direction */
export function record(
  kind,
  id,
  right,
  answer = '',
  seconds = 0,
  grade = 'Standard',
  persist = true,
  date = day(),
  direction = undefined,
) {
  const key = kind + '|' + id
  const card = kind === 'Words' && (direction || grade !== 'Standard' || state.reviews[key]?.cards)
  if (card) {
    direction = Object.hasOwn(directionLabels, direction) ? direction : 'read'
    state.reviews[key] = gradeCard(
      state.reviews[key],
      direction,
      !right ? 'Again' : grade === 'Standard' ? 'Good' : grade,
      date,
    )
  } else {
    const { level, due } = schedule(state.reviews[key], right ? grade : 'Again')
    state.reviews[key] = { level, due }
  }
  const row = {
    date,
    ...(card ? { direction } : {}),
    kind,
    id,
    right,
    answer,
    seconds: answerSeconds(seconds),
  }
  state.totals = practiceTotals()
  addActivity(state.totals, row)
  state.issues ??= fromLog(state.log)
  trackIssue(state.issues, row)
  appendAttempts(state, [row])
  if (state.daily?.index === 0) state.daily = null
  if (persist) save()
}
export function learningStatus(hanzi) {
  const review = state.reviews['Words|' + hanzi]
  return !review ? 'New' : review.level >= 4 ? 'Mastered' : 'Learning'
}
export function reviewFor(id, direction = 'read') {
  return cardMap(state.reviews['Words|' + id])[direction]
}
export function reviewedCards() {
  return Object.entries(state.reviews)
    .filter(([k]) => k.startsWith('Words|'))
    .flatMap(([k, summary]) =>
      Object.entries(cardMap(summary)).map(([direction, review]) => ({
        id: k.slice(6),
        direction,
        review,
      })),
    )
}
export function dueCards(level = preferences().level) {
  const now = Date.now()
  return reviewedCards()
    .filter(
      ({ id, review, direction }) =>
        review.due <= now && !(levels[id] > level) && (direction !== 'listen' || hasRecording(id)),
    )
    .map(({ id, direction, review }) => ({ id, direction, due: review.due }))
    .sort((a, b) => a.due - b.due)
}
export function remainingNew(settings = preferences()) {
  const today = day()
  const used = Object.entries(state.reviews).filter(
    ([key, r]) => key.startsWith('Words|') && r.first === today,
  ).length
  return Math.max(0, (settings.newLimit ?? 10) - used)
}
export function mistakeInfo(kind, id, direction = 'read') {
  return (state.issues ?? fromLog(state.log))[issueKey(kind, id, direction)]
}
/** @returns {[string,string|number,string?][]} */
export function outstanding() {
  return Object.values(state.issues ?? fromLog(state.log))
    .reverse()
    .filter((r) => skills.includes(r.kind) && r.kind !== 'Writing')
    .map(asExercise)
}
export function missesFor(log) {
  return Object.values(fromLog(log))
    .reverse()
    .filter((r) => skills.includes(r.kind))
    .map(asExercise)
}
export function dueWords(list = deck(), now = Date.now()) {
  const when = (w) => state.reviews['Words|' + wordKey(w)]?.due
  const due = list.filter((w) => when(w) <= now).sort((a, b) => when(a) - when(b))
  const unseen = list.filter((w) => !when(w))
  const savedFirst = (a, b) =>
    Number(state.saved.includes(wordKey(b))) - Number(state.saved.includes(wordKey(a)))
  return [...due, ...unseen.sort(savedFirst)]
}
export const durations = [5, 10, 15, 20]
export const focuses = ['Balanced', 'Listening', 'Grammar', 'Vocabulary', 'Reading']
/** @typedef {{level:number,minutes:number,focus:string,newLimit?:number}} Preferences */
export function validPreferences(value) {
  return (
    !!value &&
    [1, 2].includes(value.level) &&
    durations.includes(value.minutes) &&
    (value.newLimit === undefined || [0, 3, 5, 10, 15, 20].includes(value.newLimit)) &&
    focuses.includes(value.focus)
  )
}
/** @returns {Preferences} */
export function preferences() {
  return validPreferences(state.preferences)
    ? state.preferences
    : { level: 1, minutes: 5, focus: 'Balanced' }
}
export function setPreferences(value) {
  if (!validPreferences(value)) throw Error('Invalid study plan')
  state.preferences = {
    level: value.level,
    minutes: value.minutes,
    focus: value.focus,
    ...(value.newLimit !== undefined ? { newLimit: value.newLimit } : {}),
  }
  if (!state.daily?.index) state.daily = null
  save()
}
export function planWords(level = preferences().level) {
  return deck().filter((w) => levels[wordKey(w)] === level)
}
// Keep a daily session stable once started, including its original level and focus.
/** @returns {StudyPlan} */
export function createPlan(settings = preferences()) {
  return buildPlan(
    settings,
    day(),
    deck(),
    state,
    outstanding(),
    dueCards(settings.level),
    remainingNew(settings),
  )
}
// Refresh unstarted plans as short-term reviews come due. Never reorder an active session.
let preview, previewMinute
export function daily() {
  const minute = Math.floor(Date.now() / 60000)
  if (
    state.daily?.date !== day() ||
    (!state.daily.index &&
      (!state.daily.settings || preview !== state.daily || previewMinute !== minute))
  ) {
    state.daily = createPlan()
    preview = state.daily
    previewMinute = minute
  }
  return state.daily
}
export function normalize(s) {
  return s
    .toLowerCase()
    .replaceAll('u:', 'v')
    .normalize('NFD')
    .replaceAll('u\u0308', 'v')
    .replace(/[\p{M}\s1-5'’]/gu, '')
}
export function search(list, query) {
  const q = normalize(query)
  return list.filter((w) =>
    [w.hanzi, w.traditional, w.pinyin, w.english, w.topic, w.example].some(
      (v) => v && normalize(v).includes(q),
    ),
  )
}
