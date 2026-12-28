import assert from 'node:assert/strict'
import test from 'node:test'
import {
  advance,
  available,
  finalDeadline,
  formatFor,
  minutes,
  newRun,
  paperIds,
  questionAt,
  questions,
  score,
  validTests,
} from '../public/exams.js'
import { buildMix } from '../public/exam-mix.js'
import { readiness } from '../public/exam-readiness.js'
import { levels } from '../public/levels.js'
import { beginTest, testBook, updateTest } from '../public/test-book.js'
import { state } from '../public/study.js'
const origin = Date.UTC(2026, 11, 22, 9)
const ids = paperIds(2)
const valid = (current) => validTests({ current: structuredClone(current), history: [] })
const answer = (q) => (q.clue ? q.choices[q.answer].text : q.answer)
function finish(r, include = () => true) {
  for (let step = 1; step <= 4 && !r.ended; step++) {
    assert.ok(valid(r))
    for (const i of available(r)) if (include(i)) r.answers[i] = answer(questionAt(r, i))
    assert.ok(valid(r))
    r = advance(r, origin + step * 60000, true)
  }
  assert.ok(r.ended)
  assert.ok(validTests({ history: [r], current: null }))
  return r
}
test('all 130 HSK 2 paper and scope pairs keep their limits and keys across reloads', () => {
  for (const paper of ids)
    for (const scope of formatFor(paper).scopes)
      for (const timed of [true, false]) {
        const draft = newRun(paper, scope, timed, origin)
        if (timed) assert.equal(finalDeadline(draft), origin + minutes(scope, paper) * 60000)
        const report = finish(draft)
        assert.equal(score(report).percent, 100)
        if (scope === 'full') assert.equal(score(report).points, 300)
      }
})
test('HSK 2 readiness preserves section weights and distinct senses, never counting HSK 1', () => {
  const report = finish(
    newRun(ids[0], 'full', false, origin),
    (i) => i < 5 || (i >= 25 && i < 35) || (i >= 50 && i < 55),
  )
  const low = finish(newRun(0, 'full', false, origin))
  const res = readiness([low, report], 2)
  assert.deepEqual([res.listening, res.reading, res.writing, res.points], [20, 40, 50, 110])
  assert.equal(score(report).points, res.points)
  assert.equal(readiness([low, report]).points, 200)
  const onlyWriting = finish(newRun(ids[9], 'writing', false, origin))
  assert.equal(readiness([onlyWriting], 2).points, null)
  const reports = ids.map((i) => finish(newRun(i, 'full', true, origin)))
  const all = readiness(reports, 2)
  assert.equal(all.attempts, 5)
  assert.equal(all.timed, 5)
  assert.equal(all.unique, 300)
  assert.equal(all.points, 300)
  assert.equal(all.completed, 10)
  assert.equal(all.coverage, 200)
  assert.deepEqual(
    new Set(all.answeredWords),
    new Set(Object.keys(levels).filter((k) => levels[k] === 2)),
  )
  assert.equal(readiness([reports[0], report], 2).points, 110)
  const weak = readiness([finish(newRun(ids[8], 'full', false, origin), (i) => i < 55)], 2)
  assert.equal(weak.weakest[0].section, 'writing')
  assert.equal(weak.weakest[0].part, 8)
})
test('random HSK 2 papers preserve shared options, timings and written character prompts', () => {
  let seed = 77
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const history = []
  for (let pass = 0; pass < 18; pass++) {
    const mix = buildMix(history, random, 2)
    assert.equal(mix.length, 60)
    assert.equal(new Set(mix).size, 60)
    const rows = mix.map((id) => questions.get(id))
    assert.ok(rows.every((q) => ids.includes(q.paper)))
    assert.equal(new Set(rows.slice(55).map(answer)).size, 5)
    for (const prior of history.slice(0, 3)) assert.ok(!prior.mix.some((id) => mix.includes(id)))
    for (const first of [5, 10, 25, 30, 35, 40, 50]) {
      for (let i = first; i < first + 5; i++) {
        assert.equal(rows[i].paper, rows[first].paper)
        assert.equal(rows[i].index, i)
      }
    }
    const r = { ...newRun(ids[0], 'full', pass % 2 === 0, origin), mix }
    if (r.timed) assert.equal(finalDeadline(r), origin + 55 * 60000)
    const report = finish(r)
    assert.equal(score(report).points, 300)
    history.unshift(report)
  }
  assert.ok(validTests({ history, current: null }))
  assert.equal(readiness(history, 2).completed, 0)
  assert.equal(readiness(history, 2).points, 300)
})
test('a saved mixed paper cannot cross levels, change parts or break a group', () => {
  const r = { ...newRun(ids[0], 'full', false, origin), mix: buildMix([], () => 0.42, 2) }
  assert.ok(valid(r))
  for (const [i, other] of [
    [0, 'p1-q1'],
    [0, r.mix[1]],
    [25, r.mix[50]],
    [5, r.mix[10]],
  ]) {
    const mix = r.mix.with(i, other)
    assert.ok(!valid({ ...r, mix }))
  }
  const mix = r.mix.slice()
  ;[mix[5], mix[10]] = [mix[10], mix[5]]
  assert.ok(!valid({ ...r, mix }))
  assert.ok(!valid({ ...r, paper: ids[2] }))
  assert.ok(!valid({ ...r, scope: 'reading' }))
})
test('a self-paced HSK 2 random attempt restores the prompted character and records the original ID', () => {
  state.tests = null
  assert.throws(() => beginTest('random2', 'writing', false, origin))
  let r = beginTest('random2', 'full', false, origin)
  r = updateTest(r, 'jump', 59, 0, origin + 1)
  const q = questionAt(r, 59)
  assert.ok(q.clue)
  r = updateTest(r, 'answer', answer(q), 0, origin + 2)
  state.tests = JSON.parse(JSON.stringify(testBook()))
  assert.ok(validTests(testBook()))
  const report = updateTest(testBook().current, 'submit', null, 0, origin + 2000)
  assert.equal(score(report).rows[59].question.id, q.id)
  assert.equal(score(report).points, 10)
  assert.equal(state.log.at(-1).id, q.id)
})
