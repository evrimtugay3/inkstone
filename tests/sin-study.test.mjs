import test from 'node:test'
import assert from 'node:assert/strict'
import { units } from '../public/sin123.js'
import { plusDays } from '../public/textbook.js'
import {
  allUnits,
  finalUnits,
  material,
  unitFor,
  scopeName,
  stats,
  priority,
  gradeReview,
  updateReview,
  mockItems,
  timetable,
  examBatch,
  unscheduledBatch,
} from '../public/sin-study.js'

const final = { start: '2027-12-01', date: '2028-01-05', units: finalUnits }
const today = '2027-12-25'
const hit = gradeReview(undefined, true, today)
const miss = gradeReview(undefined, false, today)
const cards = (chars, grade) => Object.fromEntries(chars.map((c) => [c, grade]))

test('the SIN 123 final covers the 186 new characters in units 1–13 only', () => {
  assert.deepEqual(
    finalUnits,
    Array.from({ length: 13 }, (_, i) => i + 1),
  )
  const chars = material(finalUnits)
  assert.equal(chars.length, 186)
  assert.equal(new Set(chars).size, 186)
  assert.equal(material(allUnits).length, 219)
  assert.equal(scopeName(finalUnits), 'Units 1–13')
  assert.equal(scopeName([7]), 'Unit 7')
  assert.equal(scopeName([1, 7]), '2 units')
  for (const u of units) {
    assert.deepEqual(material([u.id]), [...u.chars])
    for (const c of u.chars) {
      assert.equal(unitFor(c), u.id)
      assert.equal(chars.includes(c), u.id <= 13)
    }
  }
  assert.equal(unitFor('一'), undefined)
})

test('mock questions are reproducible without repeats and include every chosen unit', () => {
  for (const ids of [finalUnits, allUnits, [1], [2, 6, 13]]) {
    for (const seed of [0, 1, 49, 2147483647]) {
      const batch = mockItems(ids, seed)
      assert.deepEqual(batch, mockItems(ids, seed))
      assert.equal(batch.length, Math.min(20, material(ids).length))
      assert.equal(new Set(batch).size, batch.length)
      assert.deepEqual(new Set(batch.map(unitFor)), new Set(ids))
    }
  }
  assert.notDeepEqual(mockItems(finalUnits, 41), mockItems(finalUnits, 42))
})

test('smart review spaces hits, respects leap years and puts a miss back today', () => {
  let card
  const start = '2028-02-28'
  for (const [index, days] of [1, 3, 7, 14, 30, 60, 60].entries()) {
    const date = card?.due ?? start
    card = gradeReview(card, true, date)
    assert.deepEqual(card, {
      hits: index + 1,
      misses: 0,
      streak: index + 1,
      last: date,
      due: plusDays(date, days),
    })
    if (!index) assert.equal(card.due, '2028-02-29')
  }
  const again = gradeReview(card, false, card.due)
  assert.deepEqual(again, { hits: 7, misses: 1, streak: 0, last: card.due, due: card.due })
  const retry = gradeReview(again, true, card.due)
  assert.equal(retry.streak, 1)
  assert.equal(retry.due, plusDays(card.due, 1))
})

test('only the answered characters change and handwriting history is excluded', () => {
  const book = {
    review: { 人: hit, 女: miss },
    log: [{ kind: 'Writing', id: '他', right: false, date: today }],
  }
  const snapshot = structuredClone(book)
  const review = updateReview(book, { date: today, chars: '人你', wrong: '你' })
  assert.deepEqual(book, snapshot)
  assert.deepEqual(review, { 人: gradeReview(hit, true, today), 女: miss, 你: miss })
  const report = stats([1], { ...book, review: { ...review, 字: miss } }, today)
  assert.deepEqual(report.seen, ['人', '你', '女'])
  assert.deepEqual(report.ready, ['人'])
  assert.deepEqual(report.due, ['你', '女'])
  assert.deepEqual(report.missed, ['你', '女'])
  assert.equal(report.next, plusDays(today, 3))
})

test('undated prep makes room for new work even with many errors due', () => {
  const pool = material(finalUnits)
  const wrong = pool.slice(0, 35)
  const book = { review: cards(wrong, miss) }
  const batch = unscheduledBatch(finalUnits, book, today, 34)
  assert.equal(batch.length, 12)
  assert.equal(batch.filter((c) => wrong.includes(c)).length, 3)
  assert.ok(batch.every((c) => pool.includes(c)))
  assert.equal(new Set(batch).size, 12)
  const yesterday = plusDays(today, -1)
  const review = {
    人: miss,
    你: gradeReview(undefined, true, yesterday),
    女: hit,
    她: gradeReview(hit, true, today),
  }
  assert.deepEqual(priority([...'她女他你人'], { review }, today), [...'人你他女她'])
  assert.equal(unscheduledBatch([1], { review: cards(material([1]), hit) }, today, 7).length, 10)
})

test('a long exam window reserves the last two dates and each learning target stays fixed', () => {
  const plan = timetable(final, {})
  assert.equal(plan.length, 14)
  assert.equal(plan[0].date, '2027-12-23')
  assert.equal(plan.at(-2).kind, 'mock')
  assert.equal(plan.at(-2).total, 20)
  assert.equal(plan.at(-1).date, final.date)
  assert.equal(plan.at(-1).kind, 'warmup')
  const coverage = plan.filter((s) => s.kind === 'learn').flatMap((s) => s.target)
  assert.deepEqual(coverage, material(finalUnits))
  const review = {
    ...cards(plan[0].target, hit),
    [plan[1].target[0]]: gradeReview(undefined, true, '2027-12-22'),
  }
  const after = timetable(final, { review })
  assert.deepEqual(
    after.map((s) => s.target),
    plan.map((s) => s.target),
  )
  assert.equal(after[0].done, plan[0].total)
  assert.equal(after[1].done, 0)
})

test('one study day before the final can cover all characters across successive batches', () => {
  const exam = { ...final, start: '2028-01-04' }
  const book = {}
  const plan = timetable(exam, book)
  assert.deepEqual(
    plan.map((s) => s.kind),
    ['learn', 'warmup'],
  )
  for (let i = 0; i < 16; i++) {
    const batch = examBatch(exam, book, exam.start, i)
    assert.equal(batch.mode, 'exam')
    assert.ok(batch.chars.length > 0 && batch.chars.length <= 12)
    book.review = updateReview(book, { chars: batch.chars.join(''), wrong: '', date: exam.start })
  }
  assert.equal(timetable(exam, book)[0].done, 186)
  assert.equal(timetable({ ...exam, start: exam.date }, book).length, 1)
})

test('missed days are recovered after today’s work, with at most two previously missed items', () => {
  const [earlier, current] = timetable(final, {})
  const missed = material([13]).slice(0, 8)
  const book = {
    review: {
      ...cards(missed, gradeReview(undefined, false, earlier.date)),
      ...cards(current.target, gradeReview(undefined, true, current.date)),
    },
  }
  const batch = examBatch(final, book, current.date, 18)
  assert.equal(batch.chars.length, 12)
  assert.equal(batch.chars.filter((c) => missed.includes(c)).length, 2)
  assert.deepEqual(
    batch.chars.filter((c) => !missed.includes(c)),
    earlier.target.slice(0, 10),
  )
  assert.ok(
    examBatch(final, {}, current.date, 18, earlier.date).chars.every((c) =>
      earlier.target.includes(c),
    ),
  )
  const scheduled = timetable(final, {})
  const practice = examBatch(final, {}, current.date, 24, scheduled.at(-2).date)
  assert.equal(practice.mode, 'mock')
  assert.deepEqual(practice.chars, mockItems(finalUnits, 24))
  const oldMiss = gradeReview(undefined, false, plusDays(earlier.date, -1))
  const stale = examBatch(final, { review: cards(missed, oldMiss) }, current.date, 18)
  assert.deepEqual(stale.chars, current.target.slice(0, 12))
})

test('the mock day counts real mock attempts only, capped at the size of the selection', () => {
  const exam = { ...final, units: [1] }
  const date = plusDays(final.date, -1)
  const { chars } = examBatch(exam, {}, date, 154)
  const practice = { date, mode: 'workbook', units: exam.units, chars: chars.join('') }
  const attempt = { ...practice, mode: 'mock' }
  const mock = (rounds) => timetable(exam, { rounds }).at(-2)
  assert.equal(mock({ practice }).done, 0)
  assert.equal(mock({ attempt }).done, 10)
  assert.equal(mock({ attempt }).total, 10)
  assert.equal(mock({ attempt: { ...attempt, date: final.date } }).done, 0)
})

test('exam day starts a focused six-character warm-up. Repeats do not inflate completion', () => {
  const review = { 人: miss, 女: miss }
  const warm = examBatch(final, { review }, final.date, 31)
  assert.equal(warm.mode, 'exam')
  assert.equal(warm.chars.length, 6)
  assert.deepEqual(new Set(warm.chars.slice(0, 2)), new Set(['人', '女']))
  const round = {
    date: final.date,
    mode: 'exam',
    units: finalUnits,
    chars: warm.chars.slice(0, 4).join(''),
  }
  const rounds = {
    first: round,
    again: round,
    late: { ...round, date: '2028-01-06', chars: '好' },
    outside: { ...round, units: [15], chars: '耳' },
  }
  assert.equal(timetable(final, { rounds }).at(-1).done, 4)
  assert.equal(
    timetable(final, { rounds: { ...rounds, all: { ...round, chars: warm.chars.join('') } } }).at(
      -1,
    ).done,
    6,
  )
})

test('short textbook selections get a recap instead of a zero-question study day', () => {
  for (const ids of [[1], [2], [1, 14], finalUnits, allUnits]) {
    for (let d = 0; d <= 14; d++) {
      const exam = { units: ids, start: plusDays(final.date, -d), date: final.date }
      const plan = timetable(exam, {})
      assert.equal(plan.length, Math.min(d + 1, 14))
      assert.equal(plan.at(-1).kind, 'warmup')
      for (const slot of plan) {
        assert.ok(slot.total > 0 && slot.ids.length > 0)
        const { chars } = examBatch(exam, {}, slot.date, 0)
        assert.ok(chars.length > 0 && chars.every((c) => ids.includes(unitFor(c))))
        assert.equal(chars.length, new Set(chars).size)
      }
    }
  }
  assert.ok(timetable({ ...final, units: [1] }, {}).some((s) => s.kind === 'recap'))
})
