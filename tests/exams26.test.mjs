import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  available,
  finalDeadline,
  formatFor,
  minutes,
  newRun,
  paperIds,
  paperNumber,
  papers,
  questionAt,
  questions,
  score,
  sharedBanks,
  validTests,
} from '../public/exams.js'
import { buildMix } from '../public/exam-mix.js'
import { beginTest, updateTest, testBook } from '../public/test-book.js'
import { state } from '../public/study.js'
import { headwords, lexicon } from '../public/lexicon.js'
import { readiness } from '../public/exam-readiness.js'

const origin = Date.UTC(2026, 11, 21, 7)
const at = (minute) => origin + minute * 60000
const valid = (current) => validTests({ current, history: [] })
const complete = (run) => advance(run, at(50), true)
const random = () => {
  let v = 19
  return () => (v = (v * 16807) % 2147483647) / 2147483647
}
test('the first eight notebook IDs stay fixed as the catalog grows to 1000 questions', () => {
  assert.deepEqual(paperIds(1), [0, 1, 2, 8, 9, 10, 11, 12, 13, 14])
  assert.deepEqual(paperIds(2), [3, 4, 5, 6, 7, 15, 16, 17, 18, 19])
  assert.equal(questions.size, 1000)
  const all = paperIds(1).flatMap((i) => papers[i])
  assert.equal(new Set(all.map((q) => q.prompt)).size, 400)
  assert.deepEqual(new Set(all.map((q) => q.focus)), new Set(headwords.map(([h]) => h)))
  for (const level of [1, 2])
    for (const [index, paper] of paperIds(level).entries()) {
      assert.equal(paperNumber(paper), index + 1)
      for (const [i, q] of papers[paper].entries()) {
        assert.equal(q.id, (level === 2 ? 'h2-' : '') + 'p' + (index + 1) + '-q' + (i + 1))
        assert.equal(questions.get(q.id), q)
        if (level === 1 && paper >= 8)
          assert.ok((q.prompt + q.choices[q.answer].text).includes(q.focus))
      }
    }
})
test('old HSK 1 clocks survive the upgrade and new HSK 1 tests get silent review', () => {
  const old = newRun(2, 'full', true, origin)
  delete old.reviewClock
  assert.ok(valid(old))
  assert.equal(finalDeadline(old), at(32))
  const reading = advance(old, at(12))
  assert.equal(reading.index, 20)
  assert.equal(reading.deadline, at(32))
  assert.ok(valid(reading))
  const newOne = newRun(2, 'full', true, origin)
  assert.equal(finalDeadline(newOne), at(35))
  const review = advance(newOne, at(12))
  assert.ok(review.transfer)
  assert.equal(review.deadline, at(15))
  assert.equal(advance(review, at(15)).index, 20)
  assert.equal(advance(newOne, at(35)).ended, at(35))
  assert.ok(
    validTests({
      current: review,
      history: [complete(old), advance(newRun(3, 'full', true, origin), at(55))],
    }),
  )
  assert.ok(!valid({ ...review, reviewClock: undefined }))
  assert.ok(!valid({ ...newOne, reviewClock: 2 }))
  assert.ok(!valid({ ...newRun(8, 'full', true, origin), reviewClock: undefined }))
})
test('all 110 HSK 1 paper and scope pairs have valid timed and self-paced round trips', () => {
  for (const id of paperIds(1))
    for (const scope of formatFor(id).scopes)
      for (const timed of [true, false]) {
        let run = newRun(id, scope, timed, origin)
        assert.ok(valid(run))
        if (timed) assert.equal(finalDeadline(run), at(minutes(scope, id)))
        for (let phase = 0; phase < 3 && !run.ended; phase++) {
          for (const i of available(run)) run.answers[i] = questionAt(run, i).answer
          assert.ok(valid(JSON.parse(JSON.stringify(run))))
          run = advance(run, at(phase + 1), true)
        }
        assert.ok(run.ended)
        assert.equal(score(run).percent, 100)
        if (scope === 'full') assert.equal(score(run).points, 200)
        assert.ok(validTests({ current: null, history: [run] }))
      }
})
test('mixes contain eight balanced parts, keep choice banks and rotate away from recent questions', () => {
  const rng = random(),
    reports = []
  const topics = new Map(lexicon.map((w) => [w.hanzi, w.topic]))
  for (let pass = 0; pass < 25; pass++) {
    const mix = buildMix(reports, rng)
    assert.equal(mix.length, 40)
    assert.equal(new Set(mix).size, 40)
    const rows = mix.map((id) => questions.get(id))
    assert.ok(new Set(rows.map((q) => topics.get(q.focus))).size >= 12)
    assert.ok(new Set(rows.map((q) => q.paper)).size >= 5)
    for (const prev of reports.slice(0, 3))
      assert.deepEqual(
        mix.filter((id) => prev.mix.includes(id)),
        [],
      )
    const run = { ...newRun(0, 'full', false, origin), mix }
    assert.ok(valid(run))
    for (const [i, q] of rows.entries()) {
      assert.equal(q.part, Math.floor(i / 5))
      assert.equal(formatFor(q.paper).level, 1)
      if (sharedBanks.has(q.part)) {
        assert.equal(q.index, i)
        assert.equal(q.paper, rows[q.part * 5].paper)
      }
      assert.equal(questionAt(run, i).id, q.id)
      assert.equal(questionAt(run, i).index, i)
      run.answers[i] = q.answer
    }
    assert.equal(score(run).points, 200)
    reports.unshift(complete(run))
  }
  assert.ok(validTests({ current: null, history: reports }))
  assert.equal(readiness(reports).completed, 0)
  assert.equal(readiness(reports).points, 200)
})
test('mix restore rejects foreign IDs, repeated items, moved banks and wrong scopes', () => {
  const r = { ...newRun(0, 'full', true, origin), mix: buildMix([], random()) }
  assert.ok(valid(r))
  const mix = r.mix
  for (const bad of [
    null,
    {},
    true,
    [],
    mix.slice(1),
    [...mix, mix[0]],
    mix.with(0, 'h2-p1-q1'),
    mix.with(0, mix[1]),
    mix.with(1, 'missing'),
    mix.with(0, mix[9]).with(9, mix[0]),
    mix.with(10, mix[11]).with(11, mix[10]),
    mix.with(21, mix[21] === 'p2-q22' ? 'p1-q22' : 'p2-q22'),
  ]) {
    assert.ok(!valid({ ...r, mix: bad }))
  }
  assert.ok(!valid({ ...r, paper: 1 }))
  assert.ok(!valid({ ...r, scope: 'listening', reviewClock: undefined }))
})
test('a saved random run grades by its actual question IDs and records time by attempt position', () => {
  state.tests = { history: [], current: null }
  state.log = []
  assert.throws(() => beginTest('random', 'part1', true, origin))
  let run = beginTest('random', 'full', true, origin)
  const saved = run.mix.slice()
  function action(what, value, minute, elapsed = 0) {
    run = updateTest(run, what, value, elapsed, at(minute))
  }
  action('played', null, 1)
  action('flag', null, 1)
  action('answer', questionAt(run, 0).answer, 2, 2000)
  action('jump', 19, 3)
  state.tests = JSON.parse(JSON.stringify(testBook()))
  run = beginTest(3, 'full', true, at(7))
  assert.deepEqual(run.mix, saved)
  assert.equal(run.index, 19)
  action('time', null, 12)
  action('played', null, 13)
  assert.equal(run.plays[0], 1)
  action('jump', 19, 13)
  action('answer', questionAt(run, 19).answer, 14, 1000)
  action('time', null, 15)
  action('answer', questionAt(run, 20).answer, 15)
  action('time', null, 36)
  assert.equal(run.ended, at(35))
  const marks = score(run)
  assert.equal(marks.points, 15)
  assert.equal(marks.skipped, 37)
  assert.ok(marks.rows[0].flagged)
  assert.ok(validTests(testBook()))
  assert.deepEqual(
    state.log.map((r) => r.id),
    saved,
  )
  assert.equal(state.log[19].seconds, 1)
  assert.equal(state.log[0].seconds, 2)
  assert.equal(state.log[19].right, true)
  assert.equal(state.log[0].right, true)
  assert.equal(state.log[20].right, true)
  assert.deepEqual(run.mix, saved)
})
