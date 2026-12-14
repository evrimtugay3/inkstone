import { words, patterns } from './lessons.js'
import { enqueue } from './sync.js'
export function day(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((v) => String(v).padStart(2, '0'))
    .join('-')
}
/** @typedef {{date:string,index:number,plan:[string,string|number][],score:number}} StudyPlan */
/** @type {{saved:string[],extra:typeof words,reviews:Record<string,{level:number,due:number}>,log:{kind:string,id:string|number,date:string,right:boolean,answer?:number}[],daily:StudyPlan|null}} */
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
  ...new Set(['人', '一', '大', '口', '木', '水', ...words.flatMap((w) => [...w.hanzi])]),
]
export function shuffle(list) {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
export function record(kind, id, right, answer = '') {
  const key = kind + '|' + id
  const old = state.reviews[key]
  const level = right ? Math.min((old?.level || 0) + 1, 6) : 0
  const next = new Date()
  if (level === 0) next.setMinutes(next.getMinutes() + 10)
  else {
    next.setDate(next.getDate() + [0, 1, 3, 7, 14, 30, 60][level])
    next.setHours(0, 0, 0, 0)
  }
  state.reviews[key] = { level, due: next.getTime() }
  state.log.push({ date: day(), kind, id, right, answer })
  state.log = state.log.slice(-3000)
  save()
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
    [w.hanzi, w.pinyin, w.english, w.topic, w.example].some((v) => normalize(v).includes(q)),
  )
}
