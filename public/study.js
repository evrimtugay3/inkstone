import { words, patterns } from './lessons.js'
import { recognition, handwriting } from './chars.js'
import { enqueue } from './sync.js'
export function day(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((v) => String(v).padStart(2, '0'))
    .join('-')
}
/** @typedef {{date:string,index:number,plan:[string,string|number][],score:number}} StudyPlan */
/** @type {{saved:string[],extra:typeof words,reviews:Record<string,{level:number,due:number}>,log:{kind:string,id:string|number,date:string,right:boolean,answer?:string|number,seconds?:number}[],daily:StudyPlan|null,shelf?:Record<string,{place:number,bookmarked:boolean,finished:boolean,recent:number}>,clips?:{id:string,hanzi:string,pinyin:string,english:string,tokens:string[]}[],tests?:import("./exams.js").TestBook,decks?:Record<string,string[]>,totals?:Record<string,{attempts:number,seconds:number,right:number}>}} */
export const state = { saved: [], extra: [], reviews: {}, log: [], daily: null }
export function save() {
  enqueue(state)
}
export function deck() {
  const copy = new Map(state.extra.map((w) => [w.hanzi, w]))
  return [
    ...words.map((w) => copy.get(w.hanzi) || w),
    ...state.extra.filter((w) => !words.some((t) => t.hanzi === w.hanzi)),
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
  const when = (w) => state.reviews['Words|' + w.hanzi]?.due
  const due = list.filter((w) => when(w) <= now).sort((a, b) => when(a) - when(b))
  const unseen = list.filter((w) => !when(w))
  const savedFirst = (a, b) =>
    Number(state.saved.includes(b.hanzi)) - Number(state.saved.includes(a.hanzi))
  return [...due, ...unseen.sort(savedFirst)]
}
/** @returns {StudyPlan} */
export function daily() {
  if (state.daily?.date === day()) return state.daily
  const due = dueWords()
  const index = Number((new Date(day() + 'T12:00:00').getTime() / 86400000) | 0)
  const cards = (due.length ? due : shuffle(deck())).slice(0, 5)
  const linked = patterns
    .map((p, i) => [i, p.tokens.filter((t) => cards.some((w) => w.hanzi === t)).length])
    .sort((a, b) => b[1] - a[1])
  const choices = linked.filter(([, n]) => n === linked[0][1])
  const sentence = choices[index % choices.length][0]
  const focus = cards.find((w) => patterns[sentence].tokens.includes(w.hanzi)) || cards[0]
  const practice = [...focus.hanzi].find((c) => chars().includes(c)) || chars()[index % 6]
  const sounds = { 学: 'xue2', 好: 'hao3', 是: 'shi4', 书: 'shu1', 水: 'shui3', 文: 'wen2' }
  const tone =
    cards
      .flatMap((w) => [...w.hanzi])
      .map((c) => sounds[c])
      .find(Boolean) || 'ma' + (1 + Math.floor(Math.random() * 4))
  const plan = [
    ...cards.map((w) => ['Words', w.hanzi]),
    ['Tones', tone],
    ['Sentences', sentence],
    ['Writing', practice],
  ]
  state.daily = { date: day(), index: 0, plan, score: 0 }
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
