import test from 'node:test'
import assert from 'node:assert/strict'
import { units } from '../public/sin123.js'
import { validClasses, recentRounds, rescopeExams } from '../public/classes.js'
import { mergeNotebook } from '../public/merge.js'

const id = (n) => '12345678-90ab-41ac-8ef5-' + String(n).padStart(12, '0')
const exam = {
  title: 'Final exam',
  course: 'SIN 123',
  kind: 'Final',
  date: '2027-01-08',
  time: '09:15',
  start: '2026-12-10',
  folders: [],
  units: units.slice(0, 13).map((u) => u.id),
}
const scope = { mode: 'mock', units: exam.units, chars: '人女', exam: id(1) }
const session = { ...scope, seed: 2147483647, answers: [0] }
const date = '2026-12-28'
const hit = { hits: 1, misses: 0, streak: 1, last: date, due: '2026-12-29' }
const miss = { hits: 0, misses: 1, streak: 0, last: date, due: date }
const round = { ...scope, date, correct: 1, wrong: '人' }
const book = { rounds: { [id(2)]: round }, review: { 人: miss, 女: hit }, session }
const data = (sin123 = {}) => ({ log: [], courseBooks: { sin123 } })
const file = (patch) => ({ ...data(book), classExams: { [id(1)]: { ...exam, ...patch } } })

test('SIN 123 unit scopes round-trip alongside folders and survive later exam deletion', () => {
  const full = file({})
  const copy = JSON.parse(JSON.stringify(full))
  assert.ok(validClasses(copy))
  assert.deepEqual(copy, full)
  assert.ok(validClasses(data(book)))
  assert.ok(validClasses(file({ units: undefined, course: 'SIN 107' })))
  assert.ok(validClasses(file({ units: [1, 4, 15] })))
  const linked = { ...exam, folders: [id(7)] }
  assert.deepEqual(rescopeExams({ [id(1)]: linked }, id(7), null)[id(1)], exam)
  assert.ok(validClasses(file({ course: 'SIN 107' })))
  assert.equal(validClasses(file({ course: 'SIN 113' })), false)
  for (const scope of [null, [], [1, 1], [4, 2], ['1'], [1.5], [0], [16]]) {
    assert.equal(validClasses(file({ units: scope })), false)
    assert.equal(validClasses(data({ session: { ...session, units: scope } })), false)
  }
})
test('completed rounds allow old summaries or a seed paired with all answer indices', () => {
  const valid = (patch) => validClasses(data({ rounds: { [id(2)]: { ...round, ...patch } } }))
  assert.ok(valid({}))
  assert.ok(valid({ seed: 0, answers: [3, 0] }))
  assert.ok(valid({ seed: 2147483647, answers: [1, 2] }))
  for (const patch of [
    { seed: 12 },
    { answers: [1, 2] },
    { seed: 12, answers: [2] },
    { seed: 12, answers: [0, 1, 2] },
    { seed: 12, answers: [0, 4] },
    { seed: 12, answers: [1.5, 2] },
    { seed: -1, answers: [0, 1] },
    { seed: 2147483648, answers: [0, 1] },
    { seed: 0, answers: null },
  ])
    assert.equal(valid(patch), false)
})
test('practice rejects invalid answers, out-of-scope characters, duplicate questions and forged totals', () => {
  const outside = units[13].chars[0]
  for (const patch of [
    { mode: 'writing' },
    { chars: '' },
    { chars: '人人' },
    { chars: '人' + outside },
    { chars: '一' },
    { chars: ['人'] },
    { exam: 'invalid' },
    { extra: true },
  ]) {
    assert.equal(validClasses(data({ session: { ...session, ...patch } })), false)
    assert.equal(validClasses(data({ rounds: { [id(2)]: { ...round, ...patch } } })), false)
  }
  for (const patch of [
    { seed: -1 },
    { seed: 2147483648 },
    { seed: '2' },
    { answers: [-1] },
    { answers: [1.5] },
    { answers: [4] },
    { answers: [1, 2, 3] },
    { answers: null },
  ])
    assert.equal(validClasses(data({ session: { ...session, ...patch } })), false)
  assert.ok(validClasses(data({ session: { ...session, seed: 0, answers: [3, 2] } })))
  for (const patch of [
    { wrong: '女女', correct: 0 },
    { wrong: '你' },
    { wrong: '', correct: 1 },
    { correct: -1 },
    { date: '2026-02-29' },
  ])
    assert.equal(validClasses(data({ rounds: { [id(2)]: { ...round, ...patch } } })), false)
  for (const patch of [
    { rounds: { bad: round } },
    { review: { 一: hit } },
    { review: { 人人: hit } },
    { review: [] },
    { session: null },
    { review: { 人: { ...hit, hits: -1 } } },
    { review: { 人: { ...hit, streak: 2 } } },
    { review: { 人: { ...hit, last: '2026-02-29' } } },
    { review: { 人: { ...hit, due: '2026-12-27' } } },
    { review: { 人: { ...miss, due: '2026-12-29' } } },
  ])
    assert.equal(validClasses(data(patch)), false)
})
test('practice changes merge by round ID and retain the safer schedule when grades differ', () => {
  const left = data(book)
  const right = data({
    page: 19,
    rounds: { [id(3)]: { ...round, wrong: '', correct: 2 } },
    review: { 人: hit, 女: hit },
  })
  const out = mergeNotebook({ log: [] }, left, right).courseBooks.sin123
  assert.deepEqual(out.review, { 人: { ...miss, hits: 1 }, 女: { ...hit, hits: 2 } })
  assert.equal(out.page, 19)
  assert.equal(Object.keys(out.rounds).length, 2)
  assert.deepEqual(out.session, session)
  assert.deepEqual(mergeNotebook({ log: [] }, left, left).courseBooks.sin123, book)
  assert.equal(
    mergeNotebook(data(), left, data({ ...book, rounds: { [id(2)]: { ...round, wrong: '女' } } })),
    null,
  )
})
test('unfinished sessions merge with unrelated edits, discard cleanly and never combine two attempts', () => {
  const base = data({ session })
  const right = data({ session, bookmarks: { 18: 'Notes' } })
  const progress = data({ session: { ...session, answers: [0, 1] } })
  assert.deepEqual(mergeNotebook(base, progress, right).courseBooks.sin123, {
    bookmarks: { 18: 'Notes' },
    session: progress.courseBooks.sin123.session,
  })
  assert.deepEqual(mergeNotebook(base, data(), right).courseBooks.sin123, {
    bookmarks: { 18: 'Notes' },
  })
  assert.equal(mergeNotebook(base, progress, data()), null)
  assert.equal(
    mergeNotebook(base, progress, data({ session: { ...session, answers: [0, 2] } })),
    null,
  )
})
test('two full histories retain the latest 120 distinct rounds, even on the same date', () => {
  const rounds = Object.fromEntries(Array.from({ length: 120 }, (_, i) => [id(i), round]))
  const missed = { ...miss, misses: 120 },
    known = { ...hit, hits: 120, streak: 120 }
  const base = data({ rounds, review: { 人: missed, 女: known } })
  const add = (n) =>
    data({
      rounds: recentRounds({ ...rounds, [id(n)]: round }),
      review: { 人: { ...missed, misses: 121 }, 女: { ...known, hits: 121, streak: 121 } },
    })
  const merged = mergeNotebook(base, add(120), add(121))
  assert.ok(validClasses(merged))
  const result = merged.courseBooks.sin123
  assert.equal(Object.keys(result.rounds).length, 120)
  assert.ok(result.rounds[id(120)] && result.rounds[id(121)])
  assert.equal(result.rounds[id(1)], undefined)
  assert.equal(result.review.人.misses, 122)
  assert.equal(result.review.女.hits, 122)
  const over = { ...rounds, [id(129)]: { ...round, date: '2026-10-01' } }
  assert.equal(validClasses(data({ rounds: over })), false)
  assert.deepEqual(recentRounds(over), rounds)
})
