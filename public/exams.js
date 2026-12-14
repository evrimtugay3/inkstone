import { listeningPapers } from './exam-listening.js'
import { readingPapers } from './exam-reading.js'

/**
 * @typedef {{text:string,py:string}} Option
 * @typedef {{id:string,prompt:string,py:string,english:string,choices:Option[],answer:number,explanation:string,focus:string,audio?:string[][],index:number,part:number,paper:number,pictures:boolean}} Question
 * @typedef {{id:string,paper:number,scope:string,timed:boolean,started:number,ended:number,deadline:number,index:number,answers:(number|null)[],flagged:number[],plays:number[],activeMs:number[]}} Run
 * @typedef {{current:Run|null,history:Run[]}} TestBook
 */
export const skill = 'Practice tests'
export const parts = [
  ['Picture phrases', 'Listen to the phrase and choose the matching picture.'],
  ['Spoken questions', 'Listen to the question and choose the best reply.'],
  ['Conversations', 'Listen to the conversation and choose the matching picture.'],
  ['Listening for detail', 'Listen to the passage and question, then choose the answer.'],
  ['Picture sentences', 'Choose the picture that matches the sentence.'],
  ['Matching replies', 'Choose the best reply to the question.'],
  ['Missing words', 'Choose a word to complete the sentence.'],
  ['Reading for detail', 'Read the passage and answer the question.'],
]
/** @type {Question[][]} */
export const papers = listeningPapers.map((listening, paper) =>
  [...listening, ...readingPapers[paper]].map((item, index) => {
    const part = Math.floor(index / 5)
    return {
      ...item,
      paper,
      index,
      part,
      id: 'p' + (paper + 1) + '-q' + (index + 1),
      pictures: [0, 2, 4].includes(part),
    }
  }),
)
export const questions = new Map(papers.flat().map((q) => [q.id, q]))
export const scopes = ['full', 'listening', 'reading', ...parts.map((_, i) => 'part' + i)]
export function scopeTitle(scope) {
  return (
    { full: 'Full test', listening: 'Listening', reading: 'Reading' }[scope] ||
    parts[Number(scope.slice(4))][0]
  )
}
export function indices(scope) {
  const group = scopes.indexOf(scope)
  const first = group >= 3 ? (group - 3) * 5 : group === 2 ? 20 : 0
  return Array.from({ length: group >= 3 ? 5 : group === 0 ? 40 : 20 }, (_, i) => first + i)
}
export function minutes(scope) {
  const items = indices(scope)
  return items.length === 40 ? 32 : items[0] < 20 ? items.length * 0.6 : items.length
}
/** @returns {Run} */
export function newRun(paper, scope, timed, now = Date.now()) {
  if (!Number.isInteger(paper) || !papers[paper] || !scopes.includes(scope))
    throw Error('Invalid paper')
  return {
    id: crypto.randomUUID(),
    paper,
    scope,
    timed,
    started: now,
    ended: 0,
    deadline: timed ? now + 60000 * (scope === 'full' ? 12 : minutes(scope)) : 0,
    index: indices(scope)[0],
    answers: Array(40).fill(null),
    flagged: [],
    plays: Array(20).fill(0),
    activeMs: Array(40).fill(0),
  }
}
/** @param {Run} run */
export function inListening(run) {
  return run.timed && run.scope === 'full' && run.index < 20
}
/** Only the active timed section is editable. Untimed students can go back.
 * @param {Run} run */
export function available(run) {
  return indices(
    run.timed && run.scope === 'full' ? (inListening(run) ? 'listening' : 'reading') : run.scope,
  )
}
/** Advance only from a deliberate submission or a wall-clock deadline. A
 * restored test may have crossed both deadlines while the tab was closed.
 * @param {Run} run
 * @returns {Run}
 */
export function advance(run, now = Date.now(), submit = false) {
  if (run.ended) return run
  const expired = run.timed && now >= run.deadline
  if (!expired && !submit) return run
  const at = expired ? run.deadline : Math.max(now, run.started)
  if (inListening(run)) {
    const reading = { ...run, index: 20, deadline: at + 1200000 }
    return advance(reading, now)
  }
  return { ...run, ended: at }
}
/** @param {Run} run */
export function score(run) {
  const all = indices(run.scope)
  const rows = all.map((i) => {
    const question = papers[run.paper][i]
    const answer = run.answers[i]
    return { question, answer, right: question.answer === answer, flagged: run.flagged.includes(i) }
  })
  const correct = rows.filter((row) => row.right).length
  const skipped = rows.filter((row) => row.answer === null).length
  const groups = parts
    .map(([title], part) => {
      const set = rows.filter((row) => row.question.part === part)
      return { title, part, correct: set.filter((row) => row.right).length, total: set.length }
    })
    .filter((g) => g.total)
  return {
    rows,
    correct,
    skipped,
    groups,
    total: rows.length,
    percent: Math.round((correct * 100) / rows.length),
  }
}
const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max
const array = (v, n) => Array.isArray(v) && v.length === n
function validRun(r, done) {
  if (
    !r ||
    typeof r.id !== 'string' ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(r.id) ||
    !integer(r.paper, papers.length - 1) ||
    !scopes.includes(r.scope) ||
    typeof r.timed !== 'boolean' ||
    !integer(r.started, 8640000000000000) ||
    !r.started ||
    !integer(r.ended, 8640000000000000) ||
    (done ? r.ended < r.started : r.ended !== 0) ||
    !integer(r.deadline, r.started + minutes(r.scope) * 60000) ||
    (r.timed ? r.deadline <= r.started : r.deadline !== 0) ||
    !indices(r.scope).includes(r.index)
  )
    return false
  if (r.timed) {
    if (r.ended > r.deadline) return false
    if (inListening(r)) {
      if (done || r.deadline !== r.started + 720000) return false
    } else if (r.scope === 'full') {
      if (r.deadline < r.started + 1200000 || (done && r.ended < r.deadline - 1200000)) return false
    } else if (r.deadline !== r.started + minutes(r.scope) * 60000) return false
  }
  const allowed = new Set(inListening(r) ? available(r) : indices(r.scope))
  return (
    array(r.answers, 40) &&
    r.answers.every(
      (v, i) => v === null || (allowed.has(i) && integer(v, papers[r.paper][i].choices.length - 1)),
    ) &&
    Array.isArray(r.flagged) &&
    new Set(r.flagged).size === r.flagged.length &&
    r.flagged.every((i) => allowed.has(i)) &&
    array(r.plays, 20) &&
    r.plays.every((v, i) => integer(v, r.timed && allowed.has(i) ? 2 : 0)) &&
    array(r.activeMs, 40) &&
    r.activeMs.every((v, i) => integer(v, allowed.has(i) ? 300000 : 0))
  )
}
export function validTests(book) {
  if (book == null) return true
  if (
    !Array.isArray(book.history) ||
    book.history.length > 30 ||
    !book.history.every((r) => validRun(r, true))
  )
    return false
  if (book.current !== null && !validRun(book.current, false)) return false
  const ids = [...book.history, book.current].filter(Boolean).map((r) => r.id)
  return new Set(ids).size === ids.length
}
