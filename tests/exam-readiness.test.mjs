import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  formatFor,
  indices,
  newRun,
  paperIds,
  papers,
  partFor,
  retainReports,
  validTests,
} from '../public/exams.js'
import { readiness } from '../public/exam-readiness.js'

const [first, second, third] = paperIds(1)
const [higher] = paperIds(2)
const start = Date.UTC(2026, 11, 21)
function report(
  paper,
  {
    scope = 'full',
    timed = false,
    answer = (q) => (q.clue ? q.choices[q.answer].text : q.answer),
  } = {},
) {
  let run = newRun(paper, scope, timed, start)
  for (const i of indices(scope, paper)) run.answers[i] = answer(papers[paper][i])
  while (!run.ended) run = advance(run, start + 60_000, true)
  return run
}

test('the second level and skill drills cannot displace the five most recent full papers', () => {
  const full = Array.from({ length: 5 }, () => report(first))
  const latest = Array.from({ length: 35 }, () => report(higher, { scope: 'reading' }))
  const quick = Array.from({ length: 32 }, () => report(second, { scope: 'listening' }))
  const history = retainReports([...latest, ...quick, ...full])
  assert.equal(history.length, 60)
  assert.equal(history.filter((r) => r.paper === higher).length, 30)
  assert.equal(readiness(history).points, 200)
  assert.equal(readiness(history).attempts, 5)
  assert.ok(validTests({ current: null, history }))
  assert.ok(!validTests({ current: null, history: latest }))
})

test('an empty or unrelated history has no readiness estimate', () => {
  const empty = {
    points: null,
    listening: null,
    reading: null,
    attempts: 0,
    timed: 0,
    unique: 0,
    coverage: 0,
    answeredWords: [],
    completed: 0,
    weakest: [],
  }
  assert.deepEqual(readiness([]), empty)
  const active = newRun(first, 'full', true, start)
  active.answers[0] = 0
  assert.deepEqual(readiness([active, report(higher)]), empty)
})

test('partial and incorrect answers contribute unique focus words but never a score', () => {
  const partial = report(first, {
    scope: 'part0',
    answer: (q) => (q.index === 0 ? 0 : q.index === 1 ? (q.answer + 1) % q.choices.length : null),
  })
  const expected = new Set(papers[first].slice(0, 2).map((q) => q.focus))
  const result = readiness([partial, structuredClone(partial), report(higher)])
  assert.equal(result.coverage, expected.size)
  assert.deepEqual(new Set(result.answeredWords), expected)
  assert.equal(result.points, null)
  assert.equal(result.completed, 0)
  assert.equal(result.unique, 0)
  assert.equal(result.attempts, 0)
  assert.deepEqual(result.weakest, [])
})

test('a full paper gives separate skill estimates, counts skips as misses and ranks only weak parts', () => {
  const correct = [4, 3, 5, 1, 5, 5, 0, 5]
  const full = report(first, {
    timed: true,
    answer: (q) => (q.index - partFor(q).first < correct[q.part] ? q.answer : null),
  })
  const result = readiness([full])
  assert.equal(result.listening, 65)
  assert.equal(result.reading, 75)
  assert.equal(result.points, 140)
  assert.equal(result.timed, 1)
  assert.equal(result.unique, full.answers.length)
  assert.deepEqual(
    result.weakest.map((p) => [p.part, p.section, p.correct, p.total, p.percent]),
    [
      [6, 'reading', 0, 5, 0],
      [3, 'listening', 1, 5, 20],
      [1, 'listening', 3, 5, 60],
    ],
  )
  assert.equal(result.weakest[0].title, formatFor(first).groups[6].title)
  assert.deepEqual(readiness([report(first)]).weakest, [])
  assert.equal(readiness([report(first, { answer: () => null })]).points, 0)
})

test('perfect repeats cannot outweigh a first attempt in the five latest full HSK 1 reports', () => {
  const history = [
    report(first),
    report(higher),
    report(first, { timed: true }),
    report(second, { scope: 'reading' }),
    report(second),
    report(first),
    report(first, { timed: true, answer: () => null }),
    report(third, { timed: true }),
  ]
  const original = structuredClone(history)
  const result = readiness(history)
  assert.deepEqual(history, original)
  assert.equal(result.points, 100)
  assert.equal(result.listening, 50)
  assert.equal(result.reading, 50)
  assert.equal(result.attempts, 5)
  assert.equal(result.timed, 2)
  assert.equal(result.unique, papers[first].length + papers[second].length)
  assert.equal(result.completed, 3)
  const words = new Set([first, second, third].flatMap((p) => papers[p].map((q) => q.focus)))
  assert.equal(result.coverage, words.size)
})

test('earlier reports outside the notebook history limit do not affect coverage or readiness', () => {
  const retained = Array.from({ length: 30 }, () => report(first, { scope: 'reading' }))
  const result = readiness([...retained, report(second)])
  assert.deepEqual(result, readiness(retained))
  assert.equal(result.completed, 0)
  assert.equal(result.points, null)
})

test('random exams share question IDs with fixed papers while each part keeps equal weight', () => {
  const fixed = report(first, { answer: (q) => (q.part === 0 ? null : q.answer) })
  const random = report(first, { timed: true })
  const selected = papers[first].map((q, i) => (q.part === 0 ? papers[second][i] : q))
  random.mix = selected.map((q) => q.id)
  random.answers = selected.map((q) => q.answer)
  assert.ok(validTests({ current: null, history: [random, fixed] }))
  const alone = readiness([random])
  assert.equal(alone.completed, 0)
  assert.equal(alone.points, 200)
  assert.equal(alone.coverage, new Set(selected.map((q) => q.focus)).size)

  const result = readiness([random, fixed])
  assert.equal(result.completed, 1)
  assert.equal(result.attempts, 2)
  assert.equal(result.timed, 1)
  assert.equal(result.unique, 45)
  // With duplicate items removed, 5/10, 5/5, 5/5 and 5/5 each contribute one quarter.
  assert.equal(result.listening, 88)
  assert.equal(result.reading, 100)
  assert.equal(result.points, 188)
  assert.equal(result.weakest.length, 1)
  assert.equal(result.weakest[0].part, 0)
  assert.equal(result.weakest[0].total, 10)
  assert.equal(result.weakest[0].percent, 50)
})

test('all numbered HSK 1 papers contribute to coverage even when the score window is shorter', () => {
  const ids = paperIds(1)
  const history = ids.map((id) => report(id))
  const result = readiness(history)
  const words = new Set(ids.flatMap((id) => papers[id].map((q) => q.focus)))
  assert.equal(result.coverage, words.size)
  assert.equal(result.completed, ids.length)
  assert.equal(result.attempts, Math.min(ids.length, 5))
  assert.equal(result.points, 200)
})
