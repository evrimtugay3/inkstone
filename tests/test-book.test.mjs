import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { beforeEach, test } from 'node:test'
import {
  advance,
  available,
  indices,
  inListening,
  minutes,
  newRun,
  papers,
  parts,
  questions,
  scopeTitle,
  score,
  skill,
  validTests,
} from '../public/exams.js'

// Count actual saves from both record() and the test book, without a browser or
// a network. Only the study module's queue is substituted for this test file.
const queue =
  'data:text/javascript,' +
  encodeURIComponent(
    'export const writes=[]; export function enqueue(state){writes.push(structuredClone(state))}',
  )
const study = new URL('../public/study.js', import.meta.url).href
const hook = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL === study && specifier === './sync.js')
      return { url: queue, shortCircuit: true }
    return next(specifier, context)
  },
})
const { state, skills, missesFor, activityTotals } = await import('../public/study.js')
hook.deregister()
const { writes } = await import(queue)
const { beginTest, updateTest, testBook } = await import('../public/test-book.js')
const initial = structuredClone(state)
const start = Date.UTC(2026, 7, 10, 12)
const minute = 60_000
const range = (first, count) => Array.from({ length: count }, (_, i) => first + i)
const restore = (book) => JSON.parse(JSON.stringify(book))

beforeEach(() => {
  for (const key of Object.keys(state)) delete state[key]
  Object.assign(state, structuredClone(initial))
  writes.length = 0
})

test('the papers share a stable 40-question layout, section boundaries and part timers', () => {
  assert.equal(papers.length, 20)
  assert.equal(questions.size, 1000)
  assert.equal(parts.length, 8)
  assert.equal(skill, 'Practice tests')
  assert.ok(skills.includes(skill))
  for (const [scope, first, length, limit] of [
    ['full', 0, 40, 35],
    ['listening', 0, 20, 12],
    ['reading', 20, 20, 20],
    ...parts.map((_, i) => ['part' + i, i * 5, 5, i < 4 ? 3 : 5]),
  ]) {
    assert.deepEqual(indices(scope), range(first, length))
    assert.equal(minutes(scope), limit)
    const run = newRun(2, scope, true, start)
    assert.equal(run.index, first)
    assert.equal(run.deadline, start + (scope === 'full' ? 12 : limit) * minute)
    assert.equal(advance(run, run.deadline - 1), run)
    if (scope !== 'full') assert.equal(advance(run, run.deadline).ended, run.deadline)
    if (scope.startsWith('part')) assert.equal(scopeTitle(scope), parts[first / 5][0])
  }
  papers.slice(0, 3).forEach((paper, p) =>
    paper.forEach((q, i) => {
      assert.equal(q.id, 'p' + (p + 1) + '-q' + (i + 1))
      assert.equal(questions.get(q.id), q)
      assert.equal(q.paper, p)
      assert.equal(q.index, i)
      assert.equal(q.part, Math.floor(i / 5))
      assert.equal(q.pictures, [0, 2, 4].includes(q.part))
      assert.equal(Boolean(q.audio), i < 20)
    }),
  )
  for (const [paper, scope] of [
    [-1, 'full'],
    [papers.length, 'listening'],
    [1.5, 'full'],
    [0, 'part8'],
  ]) {
    assert.throws(() => newRun(paper, scope, true, start))
  }
})

test('start and resume preserve answers, flags, replay counts and the original clock across a restore', () => {
  assert.deepEqual(testBook(), { current: null, history: [] })
  assert.equal(writes.length, 0)
  const original = beginTest(1, 'full', true, start)
  assert.equal(writes.length, 1)
  assert.equal(beginTest(0, 'part7', false, start + minute), original)
  assert.equal(writes.length, 1)
  let run = updateTest(original, 'answer', 0, 1500, start + 1500)
  run = updateTest(run, 'flag', null, 500, start + 2000)
  for (let i = 0; i < 3; i++) run = updateTest(run, 'played', null, 0, start + 2000)
  run = updateTest(run, 'jump', 12, 0, start + 2000)
  assert.equal(original.answers[0], null)
  assert.equal(original.plays[0], 0)
  assert.equal(original.activeMs[0], 0)
  assert.deepEqual(original.flagged, [])
  state.tests = restore(testBook())
  const count = writes.length
  const restored = beginTest(2, 'reading', false, start + 5 * minute)
  assert.notEqual(restored, run)
  assert.deepEqual(restored, run)
  assert.equal(restored.deadline, start + 12 * minute)
  assert.equal(restored.index, 12)
  assert.equal(restored.answers[0], 0)
  assert.equal(restored.activeMs[0], 2000)
  assert.equal(restored.plays[0], 2)
  assert.deepEqual(restored.flagged, [0])
  for (const action of ['answer', 'submit', 'discard', 'played', 'jump']) {
    assert.equal(updateTest(run, action, 1, 100, start + minute), restored)
  }
  assert.equal(writes.length, count)
  assert.ok(validTests(testBook()))
})

test('submitting listening early opens silent review before locking answers for reading', () => {
  const original = beginTest(0, 'full', true, start)
  assert.ok(inListening(original))
  assert.deepEqual(available(original), range(0, 20))
  let run = updateTest(original, 'jump', 20, 0, start)
  assert.equal(run.index, 0)
  run = updateTest(run, 'answer', 1, 500, start + 500)
  const review = updateTest(run, 'submit', null, 500, start + 3 * minute)
  assert.ok(review.transfer)
  assert.equal(review.deadline, start + 6 * minute)
  assert.deepEqual(available(review), range(0, 20))
  assert.ok(validTests(testBook()))
  const reading = updateTest(review, 'submit', null, 500, start + 4 * minute)
  assert.equal(reading.id, original.id)
  assert.equal(reading.index, 20)
  assert.equal(reading.ended, 0)
  assert.equal(reading.deadline, start + 24 * minute)
  assert.equal(inListening(reading), false)
  assert.deepEqual(available(reading), range(20, 20))
  assert.deepEqual(testBook().history, [])
  assert.equal(state.log.length, 0)
  assert.ok(validTests(testBook()))
  run = updateTest(reading, 'jump', 0, 0, start + 5 * minute)
  assert.equal(run.index, 20)
  run = updateTest(run, 'answer', 2, 0, start + 5 * minute)
  assert.equal(run.answers[0], 1)
  assert.equal(run.answers[20], 2)
  assert.equal(updateTest(run, 'submit', null, 0, start + 6 * minute).ended, start + 6 * minute)
  assert.ok(validTests(testBook()))
})

test('an answer at the deadline cannot leak into the next section or extend the clock', () => {
  let run = beginTest(1, 'full', true, start)
  const boundary = run.deadline
  run = updateTest(run, 'answer', 0, 2000, boundary - 1)
  run = updateTest(run, 'answer', 1, 1, boundary)
  assert.ok(run.transfer)
  assert.equal(run.answers[0], 0)
  assert.equal(run.deadline, start + 15 * minute)
  run = updateTest(run, 'answer', 1, 1, run.deadline)
  assert.equal(run.index, 20)
  assert.equal(run.answers[0], 0)
  assert.equal(run.answers[20], null)
  assert.equal(run.deadline, start + 35 * minute)
  run = updateTest(run, 'answer', 1, 7500, run.deadline + 5000)
  assert.equal(run.activeMs[20], 2500)
  assert.equal(run.answers[20], null)
  assert.equal(run.ended, start + 35 * minute)
  assert.equal(testBook().current, null)
  assert.equal(advance(run, run.ended + minute, true), run)
})

test('reopening after all deadlines finalizes the full paper once at the original end time', () => {
  const draft = beginTest(2, 'full', true, start)
  const late = start + 90 * minute
  const result = updateTest(draft, 'answer', 2, 10_000, late)
  assert.equal(result.ended, start + 35 * minute)
  assert.equal(result.deadline, result.ended)
  assert.equal(result.activeMs[0], 0)
  assert.equal(result.index, 20)
  assert.equal(score(result).skipped, 40)
  assert.equal(writes.length, 2)
  assert.equal(writes[1].log.length, 40)
  assert.deepEqual(writes[1].tests, { current: null, history: [result] })
  for (const callback of [draft, result]) {
    assert.equal(updateTest(callback, 'submit', null, 0, late), null)
    assert.equal(updateTest(callback, 'played', null, 0, late), null)
  }
  assert.equal(writes.length, 2)
  assert.equal(state.log.length, 40)
  assert.ok(validTests(testBook()))
})

test('self-paced practice permits backtracking and unrestricted replay with capped activity time', () => {
  let run = beginTest(0, 'full', false, start)
  const later = start + 24 * 60 * minute
  assert.equal(run.deadline, 0)
  assert.deepEqual(available(run), indices('full'))
  assert.equal(advance(run, later), run)
  run = updateTest(run, 'jump', 39, 600_000, later)
  assert.equal(run.activeMs[0], 300_000)
  run = updateTest(run, 'answer', 1, -5, later)
  assert.equal(run.activeMs[39], 0)
  run = updateTest(run, 'jump', 0, 0, later)
  for (let i = 0; i < 4; i++) run = updateTest(run, 'played', null, 0, later)
  assert.equal(run.plays[0], 0)
  run = updateTest(run, 'flag', null, 0, later)
  run = updateTest(run, 'flag', null, 0, later)
  assert.deepEqual(run.flagged, [])
  run = updateTest(run, 'answer', 2, 0, later)
  assert.equal(run.answers[39], 1)
  assert.equal(run.answers[0], 2)
  assert.equal(updateTest(run, 'submit', null, 0, later).ended, later)
  assert.ok(validTests(testBook()))
})

test('scores distinguish blanks from incorrect answers and only include parts within the chosen scope', () => {
  const full = newRun(1, 'full', false, start)
  const empty = score(full)
  assert.equal(empty.correct, 0)
  assert.equal(empty.percent, 0)
  assert.equal(empty.skipped, 40)
  assert.deepEqual(
    empty.groups.map((g) => g.total),
    Array(8).fill(5),
  )
  full.answers[0] = papers[1][0].answer
  full.answers[1] = (papers[1][1].answer + 1) % 3
  full.flagged = [1, 20]
  const mixed = score(full)
  assert.equal(mixed.correct, 1)
  assert.equal(mixed.skipped, 38)
  assert.equal(mixed.percent, 3)
  assert.equal(mixed.rows[1].right, false)
  assert.equal(mixed.rows[1].flagged, true)
  assert.equal(mixed.rows[20].flagged, true)
  assert.equal(mixed.groups[0].correct, 1)
  const part = newRun(1, 'part5', false, start)
  for (const i of indices(part.scope)) part.answers[i] = papers[1][i].answer
  const perfect = score(part)
  assert.equal(perfect.percent, 100)
  assert.deepEqual(perfect.groups, [{ title: parts[5][0], part: 5, correct: 5, total: 5 }])
  assert.deepEqual(
    perfect.rows.map((row) => row.question.index),
    [25, 26, 27, 28, 29],
  )
})

test('a finished part atomically records answers, skips, activity and independently reviewable misses', () => {
  const set = papers[0].slice(10, 15)
  let run = beginTest(0, 'part2', false, start)
  run = updateTest(run, 'answer', set[0].answer, 2500, start + 2500)
  run = updateTest(run, 'jump', 11, 500, start + 3000)
  const wrong = (set[1].answer + 1) % set[1].choices.length
  run = updateTest(run, 'answer', wrong, 2100, start + 5100)
  assert.equal(state.log.length, 0)
  const count = writes.length
  const finished = updateTest(run, 'submit', null, 0, start + 5100)
  assert.equal(writes.length, count + 1)
  assert.deepEqual(writes.at(-1), state)
  assert.equal(score(finished).percent, 20)
  assert.equal(score(finished).skipped, 3)
  assert.deepEqual(
    state.log.map((row) => row.id),
    set.map((q) => q.id),
  )
  assert.ok(state.log.every((row) => row.kind === skill))
  assert.deepEqual(
    state.log.map((row) => row.answer),
    [
      String.fromCharCode(65 + set[0].answer),
      String.fromCharCode(65 + wrong),
      'Skipped',
      'Skipped',
      'Skipped',
    ],
  )
  assert.deepEqual(
    state.log.map((row) => row.seconds),
    [3, 2, 0, 0, 0],
  )
  assert.deepEqual(
    state.log.map((row) => row.right),
    [true, false, false, false, false],
  )
  assert.deepEqual(Object.values(activityTotals()), [{ attempts: 5, seconds: 5, right: 1 }])
  assert.equal(state.reviews[skill + '|' + set[0].id].level, 1)
  assert.equal(state.reviews[skill + '|' + set[1].id].level, 0)
  assert.deepEqual(
    missesFor(state.log),
    set
      .slice(1)
      .reverse()
      .map((q) => [skill, q.id]),
  )
  let retry = beginTest(0, 'part2', false, start + minute)
  for (const q of set) {
    retry = updateTest(retry, 'jump', q.index, 0, start + minute)
    retry = updateTest(retry, 'answer', q.answer, 0, start + minute)
  }
  updateTest(retry, 'submit', null, 0, start + minute)
  assert.deepEqual(missesFor(state.log), [])
  assert.equal(state.log.length, 10)
})

test('discarding and repeating renew the attempt identity while keeping only the 30 newest results', () => {
  const discarded = beginTest(0, 'part7', false, start)
  assert.equal(updateTest(discarded, 'discard', null, 0, start), null)
  assert.deepEqual(testBook(), { current: null, history: [] })
  const completed = []
  for (let i = 0; i < 31; i++) {
    const draft = beginTest(0, 'part7', false, start + i * minute)
    assert.equal(updateTest(discarded, 'submit', null, 0, start), draft)
    completed.push(updateTest(draft, 'submit', null, 0, start + i * minute + 500))
  }
  assert.equal(new Set([discarded, ...completed].map((r) => r.id)).size, 32)
  assert.deepEqual(testBook().history, completed.slice(1).reverse())
  assert.equal(state.log.length, 31 * 5)
  assert.ok(validTests(restore(testBook())))
  assert.equal(validTests({ current: null, history: completed }), false)
})

test('invalid selections leave the previous answer intact while a deliberate clear is allowed', () => {
  let run = beginTest(2, 'part2', true, start)
  run = updateTest(run, 'answer', 5, 0, start)
  assert.equal(run.answers[10], 5)
  for (const invalid of [-1, 6, 1.5, Number.NaN, '1', true, {}, undefined]) {
    run = updateTest(run, 'answer', invalid, 0, start)
    assert.equal(run.answers[10], 5)
    assert.ok(validTests(testBook()))
  }
  run = updateTest(run, 'answer', null, 0, start)
  assert.equal(run.answers[10], null)
  assert.equal(state.log.length, 0)
})

test('imports accept older notebooks and reject malformed, duplicate or cross-section records', () => {
  assert.ok(validTests())
  assert.ok(validTests(null))
  assert.ok(validTests({ current: null, history: [] }))
  const current = newRun(0, 'part2', true, start)
  current.answers[10] = 5
  current.plays[10] = 2
  current.flagged = [10]
  current.activeMs[10] = 300_000
  const done = advance(newRun(2, 'reading', true, start - minute), start, true)
  const book = { current, history: [done] }
  assert.ok(validTests(restore(book)))
  for (const malformed of [
    {},
    { history: [] },
    { current, history: {} },
    { current: done, history: [] },
    { current: null, history: [current] },
    { current: null, history: [null] },
    { current, history: [done, restore(done)] },
    { current, history: [{ ...done, id: current.id }] },
  ])
    assert.equal(validTests(malformed), false)
  for (const [field, value] of [
    ['id', 'unknown'],
    ['paper', 3],
    ['paper', 0.5],
    ['scope', 'all'],
    ['timed', 1],
    ['started', 0],
    ['ended', start],
    ['index', 9],
    ['index', 15],
    ['answers', []],
    ['flagged', [10, 10]],
    ['flagged', [15]],
    ['flagged', null],
    ['plays', Array(21).fill(0)],
    ['activeMs', Array(39).fill(0)],
  ]) {
    const copy = restore(book)
    copy.current[field] = value
    assert.equal(validTests(copy), false, field)
  }
  for (const [field, index, value] of [
    ['answers', 9, 0],
    ['answers', 10, 6],
    ['answers', 10, '2'],
    ['answers', 10, -1],
    ['plays', 10, 3],
    ['plays', 11, 0.5],
    ['plays', 9, 1],
    ['activeMs', 11, -1],
    ['activeMs', 10, 300_001],
    ['activeMs', 9, 100],
  ]) {
    const copy = restore(book)
    copy.current[field][index] = value
    assert.equal(validTests(copy), false, field)
  }
  for (const mutate of [
    (r) => (r.ended = r.started - 1),
    (r) => (r.answers[0] = 1),
    (r) => (r.plays[0] = 1),
    (r) => (r.flagged = [18]),
    (r) => (r.activeMs[0] = 500),
    (r) => (r.answers[20] = papers[r.paper][20].choices.length),
  ]) {
    const copy = restore(book)
    mutate(copy.history[0])
    assert.equal(validTests(copy), false)
  }
})

test('imported clocks must describe a possible sequence of listening and reading phases', () => {
  const listening = newRun(0, 'full', true, start)
  const review = advance(listening, start + 2 * minute, true)
  const reading = advance(review, start + 3 * minute, true)
  const done = advance(reading, start + 4 * minute, true)
  const untimed = newRun(0, 'full', false, start)
  const section = newRun(1, 'listening', true, start)
  const draftOK = (current) => validTests({ current, history: [] })
  const finishedOK = (result) => validTests({ current: null, history: [result] })
  assert.ok(draftOK(listening))
  assert.ok(draftOK(review))
  assert.ok(draftOK(reading))
  assert.ok(finishedOK(done))
  assert.ok(finishedOK(advance(listening, start + 35 * minute)))
  assert.ok(finishedOK(advance(untimed, start + 80 * minute, true)))
  assert.equal(draftOK({ ...listening, deadline: start + 35 * minute }), false)
  assert.equal(draftOK({ ...listening, deadline: start + 11 * minute }), false)
  assert.equal(draftOK({ ...reading, deadline: start + 19 * minute }), false)
  assert.equal(draftOK({ ...reading, deadline: start + 36 * minute }), false)
  assert.equal(draftOK({ ...section, deadline: section.deadline - 1 }), false)
  assert.equal(draftOK({ ...untimed, deadline: start + minute }), false)
  assert.equal(draftOK({ ...untimed, plays: [1, ...untimed.plays.slice(1)] }), false)
  assert.equal(finishedOK({ ...listening, ended: listening.deadline }), false)
  assert.equal(finishedOK({ ...done, ended: start + 2 * minute }), false)
  assert.equal(finishedOK({ ...done, ended: done.deadline + 1 }), false)
  for (const field of ['answers', 'flagged', 'activeMs']) {
    const bad = restore(listening)
    if (field === 'flagged') bad.flagged = [20]
    else bad[field][20] = 1
    assert.equal(draftOK(bad), false)
  }
})
