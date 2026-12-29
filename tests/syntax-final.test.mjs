import test from 'node:test'
import assert from 'node:assert/strict'
import { validCourseBooks } from '../public/classes.js'
import { questions107, unit107 } from '../public/sin107.js'
import {
  finalDurations,
  finalSizes,
  startFinal,
  gradeFinal,
  formatTimer,
  remainingSeconds,
  validSimulator,
  validTimedRound,
} from '../public/syntax-final.js'

const now = Date.parse('2026-12-31T23:58:00Z')
const id = '00000000-0000-4000-8000-000000000001'
const exam = '00000000-0000-4000-8000-000000000002'
const units = Array.from({ length: 30 }, (_, i) => i + 1)
const fresh = (patch = {}) =>
  startFinal({ id, units, seed: 814, exam, duration: 1200, count: 30, ...patch }, now)
const grade = (a) => gradeFinal(a, '2026-12-31', now + 127200)
const book = (simulator) => validCourseBooks({ sin107: { simulator } })
const history = (round) => validCourseBooks({ sin107: { rounds: { [id]: round } } })

test('timed papers sample every selected lesson before repeating, across both sections', () => {
  for (const scope of [units, [1], [30], [1, 15], [1, 3, 4], [2, 17, 21, 28], units.slice(15)]) {
    for (const count of finalSizes) {
      if (count > 10 * scope.length) {
        assert.throws(() => fresh({ units: scope, count }))
        continue
      }
      const a = fresh({ units: scope, count })
      assert.ok(validSimulator(a))
      assert.ok(book(a))
      const qs = questions107([...a.chars], a.seed)
      assert.equal(qs.length, count)
      assert.equal(new Set(a.chars).size, count)
      const sampled = qs.map((q) => unit107.get(q.char))
      assert.ok(sampled.every((k) => scope.includes(k)))
      assert.equal(new Set(sampled).size, Math.min(count, scope.length))
      assert.ok(qs.slice(0, count / 2).every((q) => q.kind === 'Vocabulary'))
      assert.ok(qs.slice(count / 2).every((q) => q.kind === 'Complete the sentence'))
      assert.deepEqual(a, fresh({ units: scope, count }))
    }
  }
})

test('shared vocabulary across books does not repeat within an exam paper', () => {
  for (const scope of [
    [2, 24],
    [15, 16],
    [6, 12, 21],
  ]) {
    for (let seed = 0; seed < 60; seed++) {
      const a = fresh({ units: scope, seed, count: 10 * scope.length })
      const prompts = questions107([...a.chars].slice(0, a.split), a.seed).map(
        (q) => q.explain.split(' · ')[0],
      )
      assert.equal(new Set(prompts).size, a.split)
    }
  }
})

test('resumption preserves question order, deadline, flags, answer choices and optional scope', () => {
  const a = fresh({ units: [3, 8, 19], exam: undefined })
  a.cursor = 14
  a.flags = [7, 16]
  a.answers[3] = 3
  a.answers[15] = 2
  const b = JSON.parse(JSON.stringify(a))
  assert.ok(book(b))
  assert.deepEqual(a, b)
  assert.ok(!('exam' in b))
  assert.deepEqual(questions107([...a.chars], a.seed), questions107([...b.chars], b.seed))
  assert.ok(history(grade(b)))
})

test('wall clock survives backgrounding, reload, rollover and expiration', () => {
  for (const duration of finalDurations) {
    const a = fresh({ duration })
    assert.equal(remainingSeconds(a, now - 2000), duration)
    assert.equal(remainingSeconds(a, now + 1999), duration - 1)
    assert.equal(remainingSeconds(a, a.deadline - 1), 1)
    assert.equal(remainingSeconds(a, a.deadline), 0)
    assert.equal(remainingSeconds(a, a.deadline + 5000), 0)
    const result = gradeFinal(a, '2027-01-01', a.deadline + 5000)
    assert.equal(result.timed.elapsed, duration)
    assert.equal(result.wrong, a.chars)
    assert.equal(result.correct, 0)
    assert.ok(history(result))
  }
  assert.equal(formatTimer(305), '05:05')
  assert.equal(formatTimer(0), '00:00')
  assert.equal(formatTimer(1200), '20:00')
})

test('timed grades count unanswered and incorrect items once and retain the linked exam', () => {
  const a = fresh()
  const qs = questions107([...a.chars], a.seed)
  a.answers = qs.map((q) => q.choices.indexOf(q.answer))
  const full = grade(a)
  assert.ok(history(full))
  assert.equal(full.correct, 30)
  assert.equal(full.wrong, '')
  a.answers[0] = -1
  a.answers[17] = (a.answers[17] + 1) % 3
  const r = grade(a)
  assert.ok(history(r))
  assert.deepEqual(r.timed, { duration: 1200, elapsed: 127, split: 15 })
  assert.equal(r.mode, 'mock')
  assert.equal(r.exam, exam)
  assert.equal(r.correct, 28)
  assert.equal(r.wrong, a.chars[0] + a.chars[17])
  assert.ok(!('flags' in r) && !('deadline' in r))
})

test('malformed saved exams, mixed sections and out-of-range answer indices stay invalid', () => {
  const a = fresh()
  const invalid = [
    { id: 'unknown' },
    { exam: 'bad' },
    { units: [] },
    { units: [1, 1] },
    { units: [9, 4] },
    { units: [1, 2, 3] },
    { units: [0] },
    { units: [31] },
    { seed: -1 },
    { seed: null },
    { deadline: Infinity },
    { deadline: 0 },
    { deadline: 1.5 },
    { duration: 59 },
    { cursor: -1 },
    { cursor: 30 },
    { flags: [-1] },
    { flags: [1, 2, 1] },
    { flags: [30] },
    { flags: null },
    { split: 20 },
    { unknown: true },
    { chars: a.chars.slice(15) + a.chars.slice(0, 15) },
    { chars: a.chars[0] + a.chars.slice(0, 29) },
    { answers: a.answers.slice(1) },
    { answers: [4, ...a.answers.slice(1)] },
    { answers: [...a.answers.slice(1), 3] },
    { answers: [null, ...a.answers.slice(1)] },
  ]
  for (const invalidPatch of invalid) {
    const b = { ...a, ...invalidPatch }
    assert.equal(validSimulator(b), false, JSON.stringify(invalidPatch))
    assert.equal(book(b), false)
  }
  for (const x of [null, undefined, [], {}, false, 0, 'x']) {
    assert.equal(validSimulator(x), false)
    assert.equal(validTimedRound(x), false)
  }
})

test('only simulated SIN 107 results may include unanswered positions and timer metadata', () => {
  const r = grade(fresh())
  assert.ok(validTimedRound(r))
  assert.ok(history(r))
  for (const patch of [
    { mode: 'review' },
    { timed: undefined },
    { timed: {} },
    { timed: { ...r.timed, paused: true } },
    { timed: { ...r.timed, elapsed: 1201 } },
    { timed: { ...r.timed, split: 16 } },
    { timed: { ...r.timed, elapsed: -1 } },
    { seed: undefined },
    { wrong: r.wrong.slice(1), correct: 1 },
  ]) {
    assert.equal(history({ ...r, ...patch }), false)
  }
  assert.equal(validCourseBooks({ sin123: { rounds: { [id]: r } } }), false)
  assert.equal(validCourseBooks({ sin123: { simulator: fresh() } }), false)
})
