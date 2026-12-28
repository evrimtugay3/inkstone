import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance,
  available,
  finalDeadline,
  formatFor,
  indices,
  minutes,
  newRun,
  papers,
  paperIds,
  paperNumber,
  questions,
  score,
  validTests,
  validAnswer,
  isCorrect,
} from '../public/exams.js'
import { appendStroke, pathsOf, validInk } from '../public/exam-ink.js'
import { strokes } from '../public/strokes.js'
import { levels } from '../public/levels.js'
import { beginTest, testBook, updateTest } from '../public/test-book.js'
import { state } from '../public/study.js'

const start = Date.UTC(2026, 11, 15, 8),
  minute = 60000
const time = (n) => start + minute * n
const valid = (run) =>
  validTests(run.ended ? { history: [run], current: null } : { current: run, history: [] })
const answer = (q) => (q.clue ? q.choices[0].text : q.answer)
const two = paperIds(2).flatMap((i) => papers[i])

test('HSK 2 adds 600 distinct questions and leaves existing paper and question keys intact', () => {
  assert.equal(two.length, 600)
  assert.equal(new Set(two.map((q) => q.prompt)).size, 600)
  assert.equal(questions.size, 1000)
  const old = new Set(
    papers
      .slice(0, 3)
      .flat()
      .map((q) => q.prompt),
  )
  for (const q of two) {
    assert.ok(!old.has(q.prompt), q.prompt)
    assert.equal(q.id, 'h2-p' + paperNumber(q.paper) + '-q' + (q.index + 1))
    assert.equal(questions.get(q.id), q)
    assert.ok(levels[q.focus], q.focus)
    assert.equal(Boolean(q.audio), q.index < 25)
    assert.equal(q.pictures, q.index < 15 || (q.index >= 25 && q.index < 30))
    assert.equal(!!q.missingStrokes, q.index >= 50 && q.index < 55)
    assert.equal(!!q.clue, q.index >= 55)
    assert.ok(validAnswer(q, answer(q)))
    assert.ok(isCorrect(q, answer(q)))
    assert.ok(!isCorrect(q, null))
    assert.ok(!validAnswer(q, q.clue ? 0 : '字'))
  }
})
test('all 65 new paper and scope combinations support timed and untimed snapshots and scoring', () => {
  const config = formatFor(3)
  const parts = [5, 10, 10, 5, 5, 10, 5, 5, 5]
  assert.deepEqual(
    config.groups.map((g) => g.count),
    parts,
  )
  assert.deepEqual(
    config.sections.map((s) => s.minutes),
    [17, 25, 10],
  )
  assert.equal(config.scopes.length, 13)
  assert.deepEqual(
    config.groups.flatMap((g) => indices('part' + g.part, 3)),
    indices('full', 3),
  )
  for (const paper of paperIds(2))
    for (const timed of [true, false])
      for (const scope of config.scopes) {
        let run = newRun(paper, scope, timed, start)
        assert.ok(valid(run))
        assert.equal(minutes('full', paper), 55)
        assert.equal(run.answers.length, 60)
        assert.equal(run.plays.length, 25)
        for (let phase = 0; phase < 4 && !run.ended; phase++) {
          for (const i of available(run)) run.answers[i] = answer(papers[paper][i])
          assert.ok(valid(run))
          run = advance(run, time(phase + 1), true)
        }
        assert.ok(run.ended)
        assert.ok(valid(run))
        const s = score(run)
        assert.equal(s.total, indices(scope, paper).length)
        assert.equal(s.percent, 100)
        assert.equal(s.points, s.sections.length * 100)
        assert.equal(s.skipped, 0)
        assert.deepEqual(
          s.groups.map((g) => g.total),
          s.groups.map((g) => parts[g.part]),
        )
      }
})
test('listening, silent transfer, reading and writing are strictly timed and lock prior sections', () => {
  const original = newRun(3, 'full', true, start)
  for (const [at, first, last, deadline, transfer] of [
    [1, 0, 24, 17, false],
    [17, 0, 24, 20, true],
    [20, 25, 49, 45, false],
    [45, 50, 59, 55, false],
  ]) {
    const run = advance(structuredClone(original), time(at))
    assert.ok(valid(run))
    assert.equal(available(run)[0], first)
    assert.equal(available(run).at(-1), last)
    assert.equal(run.deadline, time(deadline))
    assert.equal(finalDeadline(run), time(55))
    assert.equal(!!run.transfer, transfer)
    if (last < 59) {
      run.answers[last + 1] = answer(papers[3][last + 1])
      assert.ok(!valid(run))
    }
  }
  const result = advance(original, time(360))
  assert.equal(result.ended, time(55))
  assert.equal(result.index, 50)
  assert.ok(valid(result))
  assert.equal(score(result).skipped, 60)
  assert.equal(advance(result, time(361)), result)
  const early = advance(original, time(2), true)
  assert.equal(early.deadline, time(5))
  assert.equal(finalDeadline(early), time(40))
  assert.ok(!valid({ ...early, deadline: time(21) }))
  assert.ok(!valid({ ...early, scope: 'listening' }))
  assert.ok(!valid({ ...early, index: 25 }))
  assert.ok(!valid({ ...result, transfer: true }))
  assert.ok(!valid({ ...result, index: 25 }))
})
test('written answers use the exact character or bounded strokes with the correct order and direction', () => {
  for (const q of two.filter((q) => q.clue)) {
    const correct = answer(q)
    const lines = strokes[correct].medians.map((line) =>
      line.map(([x, y]) => [16 + x * 0.21875, 212 - y * 0.21875]),
    )
    const encode = (lines) => lines.reduce(appendStroke, null)
    const ink = encode(lines)
    assert.ok(validInk(ink))
    assert.equal(pathsOf(ink).length, lines.length)
    assert.ok(isCorrect(q, ink), correct)
    assert.ok(!isCorrect(q, encode(lines.slice(1))))
    assert.ok(!isCorrect(q, encode(lines.map((line) => line.toReversed()))))
    assert.ok(!isCorrect(q, '错'))
    for (const bad of [
      true,
      0,
      [],
      {},
      '',
      'ab',
      '小小',
      'ink:',
      'ink:ffff',
      'ink:' + 'f'.repeat(48 * 25),
    ])
      assert.ok(!validAnswer(q, bad))
  }
})
test('the raw percentage is separate from a section-weighted practice estimate', () => {
  const run = newRun(7, 'full', false, start)
  for (const i of indices('listening', 7)) run.answers[i] = answer(papers[7][i])
  for (const i of indices('reading', 7)) run.answers[i] = answer(papers[7][i])
  const marks = score(run)
  assert.equal(marks.correct, 50)
  assert.equal(marks.percent, 83)
  assert.equal(marks.points, 200)
  assert.equal(marks.skipped, 10)
  assert.deepEqual(
    marks.sections.map((s) => s.points),
    [100, 100, 0],
  )
})
test('restored HSK 2 runs preserve flags, the 25th replay limit and free responses alongside old history', () => {
  const old = advance(newRun(0, 'full', false, start), time(1), true)
  state.tests = { history: [old], current: null }
  let current = beginTest(5, 'full', true, start)
  const step = (action, value, at = 1) => {
    current = updateTest(current, action, value, 0, time(at))
  }
  step('jump', 24)
  for (let i = 0; i < 3; i++) step('played')
  assert.equal(current.plays[24], 2)
  step('flag')
  step('answer', 1, 17)
  assert.equal(current.answers[24], null)
  assert.ok(current.transfer)
  step('played', null, 18)
  assert.equal(current.plays[0], 0)
  step('answer', 1, 20)
  assert.equal(current.index, 25)
  step('jump', 0, 21)
  assert.equal(current.index, 25)
  step('submit', null, 22)
  step('jump', 55, 23)
  step('answer', answer(papers[5][55]), 23)
  state.tests = JSON.parse(JSON.stringify(testBook()))
  assert.ok(validTests(state.tests))
  current = testBook().current
  step('answer', 0, 24)
  assert.equal(current.answers[55], answer(papers[5][55]))
  step('submit', null, 25)
  assert.equal(testBook().history.length, 2)
  assert.ok(validTests(testBook()))
  assert.equal(score(current).correct, 1)
  assert.equal(state.log.length, 60)
  assert.ok(state.log[55].right)
  assert.equal(state.log[55].answer, answer(papers[5][55]))
})

test('a different course character with a similar stroke pattern does not pass', () => {
  const targets = two.filter((q) => q.clue)
  for (const [h, model] of Object.entries(strokes)) {
    const ink = model.medians
      .map((line) => line.map(([x, y]) => [16 + x * 0.21875, 212 - y * 0.21875]))
      .reduce(appendStroke, null)
    for (const q of targets) {
      if (answer(q) !== h) assert.ok(!isCorrect(q, ink), h + ' should not pass for ' + answer(q))
    }
  }
})
test('an expired timed paper survives a stale discard confirmation', () => {
  state.tests = { current: null, history: [] }
  const current = beginTest(3, 'part8', true, start)
  const closed = updateTest(current, 'discard', null, 0, time(7))
  assert.equal(closed.ended, time(5))
  assert.equal(testBook().current, null)
  assert.equal(testBook().history[0].id, current.id)
  assert.ok(validTests(testBook()))
})
