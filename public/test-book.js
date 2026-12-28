import {
  advance,
  paperIds,
  retainReports,
  finalDeadline,
  available,
  newRun,
  score,
  skill,
  questionAt,
  validAnswer,
  logAnswer,
} from './exams.js'
import { buildMix } from './exam-mix.js'
import { state, record, save, day } from './study.js'

/** @typedef {import('./exams.js').Run} Run */
/** @returns {import('./exams.js').TestBook} */
export function testBook() {
  return state.tests ?? { current: null, history: [] }
}
function store(book) {
  state.tests = book
  save()
}
export function beginTest(paper, scope, timed, now = Date.now()) {
  const book = testBook()
  if (book.current) return book.current
  const random = paper === 'random' || paper === 'random2'
  const level = paper === 'random2' ? 2 : 1
  if (random && scope !== 'full') throw Error('Random exams require a full test')
  const run = newRun(random ? paperIds(level)[0] : paper, scope, timed, now)
  if (random) run.mix = buildMix(book.history, Math.random, level)
  store({ ...book, current: run })
  return run
}
/** Mutations must target the snapshot still on screen. Late playback callbacks,
 * stale tabs and timed-out submissions cannot revive an older draft.
 * @param {Run} draft
 */
export function updateTest(draft, action, value, elapsed = 0, now = Date.now()) {
  const book = testBook()
  if (!book.current || book.current !== draft) return book.current
  if (action === 'discard' && (!draft.timed || now < finalDeadline(draft))) {
    store({ ...book, current: null })
    return null
  }
  const i = draft.index
  const run = { ...draft, activeMs: draft.activeMs.slice() }
  const overtime = run.timed ? Math.max(0, now - run.deadline) : 0
  run.activeMs[i] = Math.min(300000, run.activeMs[i] + Math.max(0, Math.round(elapsed - overtime)))
  const next = advance(run, now, action === 'submit')
  if (next.ended) {
    for (const { question, answer, right } of score(next).rows) {
      record(
        skill,
        question.id,
        right,
        logAnswer(answer),
        next.activeMs[question.index] / 1000,
        'Standard',
        false,
        day(new Date(next.ended)),
      )
    }
    store({ current: null, history: retainReports([next, ...book.history]) })
    return next
  }
  if (next === run) {
    if (action === 'jump' && available(run).includes(value)) run.index = value
    if (action === 'flag')
      run.flagged = run.flagged.includes(i)
        ? run.flagged.filter((f) => f !== i)
        : [...run.flagged, i]
    if (action === 'answer' && validAnswer(questionAt(run, i), value)) {
      run.answers = run.answers.slice()
      run.answers[i] = value
    }
    if (action === 'played' && run.timed && !run.transfer && i < run.plays.length) {
      run.plays = run.plays.slice()
      run.plays[i] = Math.min(2, run.plays[i] + 1)
    }
  }
  store({ ...book, current: next })
  return next
}
