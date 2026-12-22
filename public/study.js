import { catalog } from './glossary.js'
import { tones } from './audio.js'
import { grammar } from './material.js'
import { wordKey, levels } from './levels.js'
import { words, patterns } from './lessons.js'
import { recognition, recognitionTwo, handwriting } from './chars.js'
import { enqueue } from './sync.js'
export function day(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((v) => String(v).padStart(2, '0'))
    .join('-')
}
/** @typedef {{date:string,index:number,plan:[string,string|number][],score:number,settings?:Preferences}} StudyPlan */
/** @type {{saved:string[],extra:typeof words,reviews:Record<string,{level:number,due:number}>,log:{kind:string,id:string|number,date:string,right:boolean,answer?:string|number,seconds?:number}[],daily:StudyPlan|null,preferences?:Preferences,shelf?:Record<string,{place:number,bookmarked:boolean,finished:boolean,recent:number}>,clips?:{id:string,hanzi:string,pinyin:string,english:string,tokens:string[]}[],tests?:import("./exams.js").TestBook,decks?:Record<string,string[]>,totals?:Record<string,{attempts:number,seconds:number,right:number}>}} */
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
export function activityTotals() {
  if (state.totals) return state.totals
  const totals = {}
  for (const row of state.log) addActivity(totals, row)
  return totals
}
export function record(
  kind,
  id,
  right,
  answer = '',
  seconds = 0,
  grade = 'Standard',
  persist = true,
  date = day(),
) {
  const key = kind + '|' + id
  const { level, due } = schedule(state.reviews[key], right ? grade : 'Again')
  state.reviews[key] = { level, due }
  const row = {
    date,
    kind,
    id,
    right,
    answer,
    seconds: Math.min(300, Math.max(0, Math.round(seconds))),
  }
  state.totals = activityTotals()
  addActivity(state.totals, row)
  state.log.push(row)
  state.log = state.log.slice(-3000)
  if (state.daily?.index === 0) state.daily = null
  if (persist) save()
}
export function learningStatus(hanzi) {
  const review = state.reviews['Words|' + hanzi]
  return !review ? 'New' : review.level >= 4 ? 'Mastered' : 'Learning'
}
export function missesFor(log) {
  const seen = new Set(),
    missed = []
  for (const { kind, id, right } of [...log].reverse()) {
    if (kind === 'Writing' || !skills.includes(kind)) continue
    const key = kind + '|' + id
    if (seen.has(key)) continue
    seen.add(key)
    if (!right) missed.push([kind, id])
  }
  return missed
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
export const focuses = ['Balanced', 'Listening', 'Grammar', 'Vocabulary']
/** @typedef {{level:number,minutes:number,focus:string}} Preferences */
export function validPreferences(value) {
  return (
    !!value &&
    [1, 2].includes(value.level) &&
    durations.includes(value.minutes) &&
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
  state.preferences = { level: value.level, minutes: value.minutes, focus: value.focus }
  if (!state.daily?.index) state.daily = null
  save()
}
const mixes = {
  Balanced: ['Tones', 'Sentences', 'Writing', 'Dictation', 'Grammar', 'Writing'],
  Grammar: ['Grammar', 'Sentences', 'Grammar', 'Sentences', 'Grammar'],
  Listening: ['Dictation', 'Tones', 'Dictation', 'Dictation', 'Tones'],
  Vocabulary: ['Dictation', 'Writing'],
}
export function planWords(level = preferences().level) {
  return deck().filter((w) => levels[wordKey(w)] === level)
}
// Keep a daily session stable once started, including its original level and focus.
/** @returns {StudyPlan} */
export function createPlan(settings = preferences()) {
  const { level, minutes, focus } = settings
  const all = planWords(level)
  const blocks = minutes / 5
  const limit = blocks * { Balanced: 5, Listening: 3, Grammar: 3, Vocabulary: 6 }[focus]
  const cards = dueWords(all).slice(0, limit)
  const date = day()
  const offset = Math.floor(Date.parse(date) / 86400000)
  const rotate = (list) => list.slice(offset % list.length).concat(list.slice(0, offset % list.length))
  const matches = (text) => cards.filter((w) => text.includes(w.hanzi)).length
  const eligible = (p) => (p.course === 'HSK 2') === (level === 2)
  const missed = new Set(missesFor(state.log).map(([kind, id]) => kind + '|' + id))
  const ranked = (kind, ids, score = () => 0) => {
    const rank = (id) => Number(missed.has(kind + '|' + id)) * 1000 + score(id)
    return ids.sort((a, b) => rank(b) - rank(a))
  }
  const sentences = ranked(
    'Sentences',
    rotate(patterns.flatMap((p, i) => (eligible(p) ? [i] : []))),
    (i) => matches(patterns[i].tokens),
  )
  const grammarPool = grammar.filter(([id]) => id.startsWith('l2-') === (level === 2))
  const lessons = ranked('Grammar', rotate(grammarPool.map(([id]) => id)), (id) =>
    matches(grammarPool.find((row) => row[0] === id)[8]),
  )
  const sounds = { 学: 'xue2', 好: 'hao3', 是: 'shi4', 书: 'shu1', 水: 'shui3', 文: 'wen2' }
  const linked = cards.filter((w) => patterns[sentences[0]]?.tokens.includes(w.hanzi))
  const glyphs = (list) => list.flatMap((w) => [...w.hanzi])
  const script = level === 2 ? recognitionTwo : recognition
  const target = new Set(script)
  const pools = {
    Tones: ranked('Tones', [
      ...new Set([
        ...glyphs(cards)
          .map((c) => sounds[c])
          .filter(Boolean),
        ...rotate(tones.flatMap((tone) => [1, 2, 3, 4].map((n) => tone + n))),
      ]),
    ]),
    Sentences: sentences,
    Grammar: lessons,
    Writing: [
      ...new Set(
        [...glyphs(linked), ...glyphs(cards), ...rotate([...script])].filter((c) => target.has(c)),
      ),
    ],
    Dictation: ranked('Dictation', [...new Set([...cards, ...rotate(all)].map(wordKey))]),
  }
  // When nothing is due, spend the extra time on skills without moving a future review.
  const plan = cards.map((w) => ['Words', wordKey(w)])
  const mix =
    focus === 'Balanced' && level === 2
      ? ['Dictation', 'Grammar', 'Writing', 'Tones', 'Sentences', 'Grammar']
      : mixes[focus]
  // A short balanced plan still has room for a missed skill, even when
  // the default three exercises for this level would leave that skill out.
  const retry = (kind) => missed.has(kind + '|' + pools[kind][0])
  const cycle =
    focus === 'Balanced'
      ? [...new Set(mix)].sort((a, b) => Number(retry(b)) - Number(retry(a))).concat(mix.slice(5))
      : mix
  let step = 0
  while (plan.length < blocks * 8) {
    const kind = cycle[step++ % cycle.length]
    const id = pools[kind].shift()
    if (id !== undefined) plan.push([kind, id])
    if (step > blocks * 8 * cycle.length) break
  }
  return { date, index: 0, plan, score: 0, settings: { ...settings } }
}
export function daily() {
  if (state.daily?.date !== day() || (!state.daily.index && !state.daily.settings))
    state.daily = createPlan()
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
