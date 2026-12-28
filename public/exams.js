import { listeningPapers } from './exam-listening.js'
import { readingPapers } from './exam-reading.js'

import { listeningExtra } from './exam1-listening-extra.js'
import { readingExtra } from './exam1-reading-extra.js'
import { listeningTwo } from './exam2-listening.js'
import { readingTwo } from './exam2-reading.js'
import { writingTwo } from './exam2-writing.js'
import { listeningTwoExtra } from './exam2-listening-extra.js'
import { readingTwoExtra } from './exam2-reading-extra.js'
import { writingTwoExtra } from './exam2-writing-extra.js'
import { matchesInk, validInk } from './exam-ink.js'

/**
 * @typedef {{text:string,py:string}} Option
 * @typedef {number|string|null} Answer
 * @typedef {{id:string,prompt:string,py:string,english:string,choices:Option[],answer:number,explanation:string,focus:string,audio?:string[][],index:number,part:number,paper:number,pictures:boolean,clue?:string,missingStrokes?:number[],targetIndex?:number}} Question
 * @typedef {{id:string,paper:number,scope:string,timed:boolean,started:number,ended:number,deadline:number,index:number,answers:Answer[],flagged:number[],plays:number[],activeMs:number[],transfer?:boolean,reviewClock?:true,mix?:string[]}} Run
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

const secondParts = [
  ['Picture sentences', 'Listen and choose the matching picture.'],
  ['Picture dialogues', 'Listen to the conversation and choose the matching picture.'],
  ['Listening for detail', 'Listen to the conversation and the question. Choose the best answer.'],
  ['Picture matching', 'Choose the picture that matches the sentence.'],
  ['Missing words', 'Choose a word to complete the sentence.'],
  ['Matching replies', 'Find the sentence that goes with this line.'],
  ['Reading for detail', 'Read the passage and answer the question.'],
  ['Character components', 'Choose the missing part of the character.'],
  ['Writing from pinyin', 'Write the missing character using the pinyin clue.'],
]
const sectionNames = ['Listening', 'Reading', 'Writing']
/**
 * @param {number} level
 * @param {string[][]} titles
 * @param {number[][]} lengths
 * @param {number[][]} times
 */
function format(level, titles, lengths, times) {
  let first = 0,
    part = 0
  const sections = lengths.map((counts, i) => {
    const start = first
    const label = sectionNames[i],
      id = label.toLowerCase()
    const items = counts.map((count, j) => {
      const [title, instruction] = titles[part]
      const row = {
        title,
        instruction,
        first,
        count,
        part: part++,
        section: id,
        label,
        position: j + 1,
        minutes: times[i][j],
      }
      first += count
      return row
    })
    return {
      id,
      label,
      first: start,
      count: first - start,
      minutes: items.reduce((n, p) => n + p.minutes, 0),
      items,
    }
  })
  const groups = sections.flatMap((s) => s.items)
  return {
    level,
    sections,
    groups,
    count: first,
    transfer: 3,
    scopes: ['full', ...sections.map((s) => s.id), ...groups.map((g) => 'part' + g.part)],
  }
}
// Section and part lengths follow the HSK 3.0 samples. Short practice budgets
// divide each section's time. Only full timed papers include listening review.
const one = format(
  1,
  parts,
  [
    [5, 5, 5, 5],
    [5, 5, 5, 5],
  ],
  [
    [3, 3, 3, 3],
    [5, 5, 5, 5],
  ],
)
const two = format(
  2,
  secondParts,
  [
    [5, 10, 10],
    [5, 5, 10, 5],
    [5, 5],
  ],
  [
    [3, 6, 8],
    [4, 5, 9, 7],
    [5, 5],
  ],
)
// Notebook paper IDs are append-only. In particular IDs 3–7 always refer to
// HSK 2, even as more HSK 1 papers become available.
const catalog = [
  ...listeningPapers.map((items, i) => ({
    fmt: one,
    number: i + 1,
    items: [...items, ...readingPapers[i]],
  })),
  ...listeningTwo.map((items, i) => ({
    fmt: two,
    number: i + 1,
    items: [...items, ...readingTwo[i], ...writingTwo[i]],
  })),
  ...listeningExtra.map((items, i) => ({
    fmt: one,
    number: i + 1 + listeningPapers.length,
    items: [...items, ...readingExtra[i]],
  })),
  // IDs 15–19 follow all previously released papers.
  ...listeningTwoExtra.map((items, i) => ({
    fmt: two,
    number: i + 1 + listeningTwo.length,
    items: [...items, ...readingTwoExtra[i], ...writingTwoExtra[i]],
  })),
]
export const formatFor = (paper) => catalog[paper].fmt
export const paperNumber = (paper) => catalog[paper].number
export const paperIds = (level) =>
  catalog.flatMap((entry, i) => (entry.fmt.level === level ? [i] : []))
export const partFor = (q) => formatFor(q.paper).groups[q.part]
function buildPaper(items, paper) {
  const fmt = formatFor(paper)
  if (items.length !== fmt.count) throw Error('Incomplete exam paper')
  return items.map((item, index) => {
    const part = fmt.groups.find((g) => index < g.first + g.count).part
    const prefix = fmt === one ? 'p' : 'h2-p'
    return {
      ...item,
      paper,
      index,
      part,
      id: prefix + paperNumber(paper) + '-q' + (index + 1),
      pictures: (fmt === one ? [0, 2, 4] : [0, 1, 3]).includes(part),
    }
  })
}
/** @type {Question[][]} */
export const papers = catalog.map(({ items }, i) => buildPaper(items, i))
export const questions = new Map(papers.flat().map((q) => [q.id, q]))
// The position belongs to the attempt. The ID stays attached to the original
// item for scoring, vocabulary coverage, retries and the Mistake Notebook.
/** @param {Run} run @param {number} i @returns {Question} */
export function questionAt(run, i) {
  if (!run.mix) return papers[run.paper][i]
  return { ...questions.get(run.mix[i]), index: i }
}
export const sharedBanks = new Set([2, 4, 5, 6])
const sharedTwo = new Set([1, 3, 4, 5, 7])
// Each shared set presents five questions with a common list of options.
// The ten-item HSK 2 parts have two independent banks.
export function mixGroups(level) {
  const fmt = level === 1 ? one : two
  const shared = level === 1 ? sharedBanks : sharedTwo
  return fmt.groups.flatMap(({ part, first, count }) =>
    shared.has(part)
      ? Array.from({ length: count / 5 }, (_, i) => ({
          part,
          first: first + 5 * i,
          count: 5,
          shared: true,
        }))
      : [{ part, first, count, shared: false }],
  )
}
function validMix(run) {
  const ids = run.mix
  const fmt = formatFor(run.paper)
  if (
    run.scope !== 'full' ||
    run.paper !== paperIds(fmt.level)[0] ||
    !Array.isArray(ids) ||
    ids.length !== fmt.count ||
    new Set(ids).size !== fmt.count
  )
    return false
  for (const group of mixGroups(fmt.level)) {
    let source
    for (let i = group.first; i < group.first + group.count; i++) {
      const q = questions.get(ids[i])
      if (!q || formatFor(q.paper) !== fmt || q.part !== group.part) return false
      if (group.shared) {
        source ??= q.paper
        if (q.paper !== source || q.index !== i) return false
      }
    }
  }
  return true
}
export const scopes = one.scopes
function area(scope, paper) {
  const fmt = formatFor(paper)
  if (scope === 'full')
    return {
      first: 0,
      count: fmt.count,
      minutes: fmt.sections.reduce((n, s) => n + s.minutes, fmt.transfer),
      title: 'Full test',
    }
  if (scope.startsWith('part')) return fmt.groups[Number(scope.slice(4))]
  const section = fmt.sections.find((s) => s.id === scope)
  return { ...section, title: section.label }
}
export const scopeTitle = (scope, paper = 0) => area(scope, paper).title
export function indices(scope, paper = 0) {
  const { first, count } = area(scope, paper)
  return Array.from({ length: count }, (_, i) => first + i)
}
export const minutes = (scope, paper = 0) => area(scope, paper).minutes

/** @returns {Run} */
export function newRun(paper, scope, timed, now = Date.now()) {
  if (!Number.isInteger(paper) || !papers[paper]) throw Error('Invalid paper')
  const fmt = formatFor(paper)
  if (!fmt.scopes.includes(scope)) throw Error('Invalid paper')
  return {
    id: crypto.randomUUID(),
    paper,
    scope,
    timed,
    ...(fmt === one && timed && scope === 'full' ? { reviewClock: true } : {}),
    started: now,
    ended: 0,
    deadline: timed ? now + 60000 * minutes(scope === 'full' ? 'listening' : scope, paper) : 0,
    index: indices(scope, paper)[0],
    answers: Array(fmt.count).fill(null),
    flagged: [],
    plays: Array(fmt.sections[0].count).fill(0),
    activeMs: Array(fmt.count).fill(0),
  }
}
function phases(paper, scope, reviewClock) {
  const fmt = formatFor(paper)
  if (scope !== 'full') return [{ ...area(scope, paper), id: scope, transfer: false }]
  // In-progress 2.5 HSK 1 attempts have a 32-minute clock and no review.
  const review = fmt === two || reviewClock
  return fmt.sections.flatMap((s, i) => {
    const regular = { ...s, transfer: false }
    return i === 0 && review
      ? [regular, { ...s, transfer: true, minutes: fmt.transfer }]
      : [regular]
  })
}
function timeline(run) {
  const steps = phases(run.paper, run.scope, run.reviewClock)
  const index = steps.findIndex(
    (s) => s.transfer === !!run.transfer && run.index >= s.first && run.index < s.first + s.count,
  )
  return { steps, index }
}
export function nextPhase(run) {
  if (!run.timed || run.scope !== 'full') return null
  const { steps, index } = timeline(run)
  return steps[index + 1] ?? null
}
export function finalDeadline(run) {
  const { steps, index } = timeline(run)
  return run.deadline + steps.slice(index + 1).reduce((n, s) => n + s.minutes * 60000, 0)
}
/** @param {Run} run */
export function inListening(run) {
  return run.timed && run.scope === 'full' && run.index < run.plays.length
}
/** @param {Run} run */
export function available(run) {
  const scope =
    run.timed && run.scope === 'full' ? partFor(questionAt(run, run.index)).section : run.scope
  return indices(scope, run.paper)
}
/** A restored exam may cross several deadlines. Never give extra time on reload.
 * @param {Run} run
 * @returns {Run}
 */
export function advance(run, now = Date.now(), submit = false) {
  if (run.ended) return run
  const expired = run.timed && now >= run.deadline
  if (!expired && !submit) return run
  const at = expired ? run.deadline : Math.max(now, run.started)
  const step = nextPhase(run)
  if (!step) return { ...run, ended: at }
  const next = { ...run, index: step.first, deadline: at + step.minutes * 60000 }
  if (step.transfer) next.transfer = true
  else delete next.transfer
  return advance(next, now)
}
export function validAnswer(q, value) {
  if (value === null) return true
  if (q.clue)
    return typeof value === 'string' && (/^\p{Script=Han}$/u.test(value) || validInk(value))
  return Number.isInteger(value) && value >= 0 && value < q.choices.length
}
export function isCorrect(q, value) {
  if (value === null) return false
  if (!q.clue) return value === q.answer
  const target = q.choices[q.answer].text
  return value === target || matchesInk(value, target)
}
export function logAnswer(value) {
  if (value === null) return 'Skipped'
  if (typeof value === 'string') return value.startsWith('ink:') ? 'Handwritten' : value
  return String.fromCharCode(65 + value)
}
/** @param {Run} run */
export function score(run) {
  const fmt = formatFor(run.paper)
  const rows = indices(run.scope, run.paper).map((i) => {
    const question = questionAt(run, i),
      answer = run.answers[i]
    return {
      question,
      answer,
      right: isCorrect(question, answer),
      flagged: run.flagged.includes(i),
    }
  })
  const correct = rows.filter((r) => r.right).length,
    skipped = rows.filter((r) => r.answer === null).length
  const groups = fmt.groups
    .map(({ title, part }) => {
      const set = rows.filter((r) => r.question.part === part)
      return { title, part, correct: set.filter((r) => r.right).length, total: set.length }
    })
    .filter((g) => g.total)
  const sections = fmt.sections
    .map(({ label, id }) => {
      const subset = rows.filter((r) => partFor(r.question).section === id)
      const correct = subset.filter((r) => r.right).length
      return {
        label,
        correct,
        total: subset.length,
        points: subset.length ? Math.round((100 * correct) / subset.length) : 0,
      }
    })
    .filter((s) => s.total)
  const points = sections.reduce((sum, s) => sum + s.points, 0)
  return {
    rows,
    correct,
    skipped,
    groups,
    sections,
    points,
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
    typeof r.timed !== 'boolean'
  )
    return false
  const fmt = formatFor(r.paper)
  if (r.mix !== undefined && !validMix(r)) return false
  const newClock = fmt === one && r.timed && r.scope === 'full'
  if (r.reviewClock !== undefined && !(r.reviewClock === true && newClock)) return false
  if (newClock && (r.mix || r.paper >= listeningPapers.length) && !r.reviewClock) return false
  if (
    !fmt.scopes.includes(r.scope) ||
    !integer(r.started, 8640000000000000) ||
    !r.started ||
    !integer(r.ended, 8640000000000000) ||
    (done ? r.ended < r.started : r.ended !== 0) ||
    !integer(r.deadline, r.started + minutes(r.scope, r.paper) * 60000) ||
    (r.timed ? r.deadline <= r.started : r.deadline !== 0) ||
    !indices(r.scope, r.paper).includes(r.index) ||
    (r.transfer !== undefined &&
      !(r.transfer === true && r.timed && r.scope === 'full' && fmt.transfer))
  )
    return false
  let allowed = indices(r.scope, r.paper)
  if (r.timed) {
    const { steps, index } = timeline(r)
    if (index < 0 || r.ended > r.deadline || (done && index !== steps.length - 1)) return false
    const start = r.deadline - steps[index].minutes * 60000
    const maxStart =
      r.started + steps.slice(0, index).reduce((sum, s) => sum + s.minutes * 60000, 0)
    if (start < r.started || start > maxStart || (done && r.ended < start)) return false
    allowed = allowed.filter((i) => i < steps[index].first + steps[index].count)
  }
  const ok = new Set(allowed)
  return (
    array(r.answers, fmt.count) &&
    r.answers.every((v, i) => v === null || (ok.has(i) && validAnswer(questionAt(r, i), v))) &&
    Array.isArray(r.flagged) &&
    new Set(r.flagged).size === r.flagged.length &&
    r.flagged.every((i) => ok.has(i)) &&
    array(r.plays, fmt.sections[0].count) &&
    r.plays.every((v, i) => integer(v, r.timed && ok.has(i) ? 2 : 0)) &&
    array(r.activeMs, fmt.count) &&
    r.activeMs.every((v, i) => integer(v, ok.has(i) ? 300000 : 0))
  )
}
// Keep the newest 30 per level, reserving up to five places for the latest
// full papers so repeated short drills cannot erase a readiness estimate.
export function retainReports(history) {
  const keep = new Set()
  for (const level of [1, 2]) {
    const reports = history.filter((r) => formatFor(r.paper).level === level)
    const reserved = new Set(reports.filter((r) => r.scope === 'full').slice(0, 5))
    for (const r of reports) {
      if (reserved.size === 30) break
      reserved.add(r)
    }
    for (const r of reserved) keep.add(r)
  }
  return history.filter((r) => keep.has(r))
}
export function validTests(book) {
  if (book == null) return true
  if (
    !Array.isArray(book.history) ||
    book.history.length > 60 ||
    !book.history.every((r) => validRun(r, true)) ||
    retainReports(book.history).length !== book.history.length
  )
    return false
  if (book.current !== null && !validRun(book.current, false)) return false
  const ids = [...book.history, book.current].filter(Boolean).map((r) => r.id)
  return new Set(ids).size === ids.length
}
