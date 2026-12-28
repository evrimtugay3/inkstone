import test from 'node:test'
import assert from 'node:assert/strict'
import { studyWeek } from '../public/home.js'
import {
  offsetDate,
  activeDayCount,
  comparePeriods,
  bucketDays,
  accuracyChange,
  skillSummary,
  skillTrends,
  targets,
} from '../public/learning.js'
import {
  appendAttempts,
  countAttempt,
  skillDays,
  validHistory,
  logLimit,
} from '../public/skill-history.js'
import { directionLabels, skills } from '../public/study.js'
import { fromLog, moveWord } from '../public/memory.js'
import { mergeNotebook } from '../public/merge.js'

const date = '2024-03-02'
const valid = (book) => validHistory(book, skills, directionLabels)
const stat = (attempts, right = attempts, seconds = attempts * 3) => ({ attempts, right, seconds })
const card = (id, right = true, direction = 'read') => ({
  kind: 'Words',
  id,
  right,
  direction,
  date,
  seconds: 3,
})

test('Report and Today count a reading-only day, even for an untimed book, once', () => {
  const totals = {
    [date]: stat(2, 1),
    '2024-02-29': stat(1),
    '2024-02-27': stat(0),
    '2024-03-04': stat(20),
  }
  const readingDays = { [date]: { A: 60000, B: 4600 }, '2024-03-01': { A: 0 }, '2024-02-28': {} }
  const { current, previous } = comparePeriods(date, 7, totals, readingDays)
  assert.equal(current.active, 3)
  assert.equal(current.reads, 3)
  assert.equal(current.attempts, 3)
  assert.equal(current.accuracy, 67)
  assert.equal(current.seconds, 74)
  assert.equal(current.readingSeconds, 65)
  assert.equal(previous.accuracy, null)
  assert.equal(activeDayCount(date, totals, readingDays), current.active)
  const { week, streak } = studyWeek(date, totals, readingDays)
  assert.equal(streak, 3)
  assert.deepEqual(
    week,
    current.days.map(({ key, active }) => ({ key, studied: active })),
  )
})

test('Local day codes stay adjacent across a leap day, DST and year boundaries', () => {
  assert.equal(offsetDate(date, -2), '2024-02-29')
  assert.equal(offsetDate('2024-03-10', 1), '2024-03-11')
  assert.equal(offsetDate('2024-11-03', 1), '2024-11-04')
  assert.equal(offsetDate('2024-01-01', -1), '2023-12-31')
  for (const [length, n] of [
    [7, 7],
    [30, 6],
    [365, 12],
  ]) {
    const { current, previous } = comparePeriods(date, length, {})
    assert.equal(current.end, date)
    assert.equal(previous.end, offsetDate(current.start, -1))
    assert.equal(new Set([...previous.days, ...current.days].map((d) => d.key)).size, length * 2)
    const groups = bucketDays(current.days, n)
    assert.equal(groups.length, n)
    assert.ok(
      groups.every(
        (xs) => xs.length === Math.floor(length / n) || xs.length === Math.ceil(length / n),
      ),
    )
    assert.deepEqual(groups.flat(), current.days)
  }
})

test('First-try accuracy compares only periods with five attempts on each side', () => {
  const periods = comparePeriods(date, 7, {
    [date]: stat(5, 4),
    [offsetDate(date, -7)]: stat(5, 2),
  })
  assert.equal(accuracyChange(periods.current, periods.previous), 40)
  assert.equal(accuracyChange(periods.previous, periods.current), -40)
  assert.equal(accuracyChange(periods.current, stat(4)), null)
  assert.equal(accuracyChange(stat(4), periods.current), null)
})

test('Breakdown retains unknown older directions and flags unavailable pre-upgrade detail', () => {
  const book = {
    log: [card('一'), card('二', false, 'recall'), { kind: 'Words', id: '三', right: true, date }],
  }
  const totals = { [date]: stat(3, 2, 6) }
  const current = skillTrends(book, comparePeriods(date, 7, totals), skills)
  const compare = (d) => skillSummary(current.history, [{ key: date }], 'Words', d)
  assert.equal(current.limited, false)
  assert.equal(compare().attempts, 3)
  assert.equal(compare('unknown').attempts, 1)
  assert.equal(compare('read').attempts, 1)
  assert.equal(compare('recall').accuracy, 0)
  const previous = offsetDate(date, -12)
  const log = Array.from({ length: 10 }, (_, i) => ({
    ...card('一'),
    date: i < 5 ? date : previous,
  }))
  const trends = skillTrends(
    { log },
    comparePeriods(date, 7, { [date]: stat(5), [previous]: stat(7) }),
    skills,
  )
  assert.equal(trends.limited, true)
  assert.equal(trends.incomplete, false)
  assert.equal(trends.rows.find((r) => r.kind === 'Words').change, null)
  assert.equal(trends.rows.find((r) => r.kind === 'Words').prior.attempts, 5)
})

test('Targeted practice prioritizes unresolved items and preserves direction without handwriting', () => {
  const miss = (id) => card(id, false, 'recall')
  const log = [
    { ...miss('old'), date: offsetDate(date, -7) },
    miss('a'),
    miss('b'),
    miss('b'),
    miss('b'),
    card('b'),
    miss('a'),
    miss('solved'),
    card('solved', true, 'recall'),
    miss('standalone'),
    miss('removed'),
    { kind: 'Writing', id: '字', right: false, date },
  ]
  const available = [
    ...['a', 'b', 'old', 'solved', 'standalone'].map((id) => ['Words', id, 'recall']),
    ['Writing', '字'],
    ['Words', 'b'],
  ]
  const period = comparePeriods(date, 7, {}).current
  const review = targets(available, { log }, period)
  assert.deepEqual(
    review.map((r) => [r.item, r.count]),
    [
      [['Words', 'b', 'recall'], 3],
      [['Words', 'a', 'recall'], 2],
      [['Words', 'standalone', 'recall'], 1],
    ],
  )
  assert.deepEqual(targets(available, { log: [], issues: fromLog(log) }, period), review)
})

test('Old attempts become count-only skill totals on rollover, including batch imports', () => {
  const book = { log: [], totals: { [date]: stat(logLimit + 3, logLimit + 2) } }
  const old = [card('secret', false), card('private'), card('test', true, 'recall')]
  appendAttempts(book, [...old, ...Array.from({ length: logLimit }, () => card('一'))])
  assert.equal(book.log.length, logLimit)
  assert.deepEqual(book.skillHistory, {
    [date]: { 'Words|read': [2, 1, 6], 'Words|recall': [1, 1, 3] },
  })
  assert.equal(valid(book), true)
  const before = structuredClone(book)
  const summary = skillSummary(skillDays(book), [{ key: date }], 'Words')
  assert.equal(summary.attempts, logLimit + 3)
  assert.equal(summary.right, logLimit + 2)
  assert.deepEqual(book, before)
})

test('Removing a personal word retains anonymous skill totals only once', () => {
  const book = {
    saved: [],
    log: [card('personal'), card('一')],
    totals: { [date]: stat(2) },
    reviews: {},
  }
  moveWord(book, 'personal', 'updated')
  assert.equal(book.skillHistory, undefined)
  moveWord(book, 'updated', null)
  moveWord(book, 'updated', null)
  assert.deepEqual(book.skillHistory, { [date]: { 'Words|read': [1, 1, 3] } })
  assert.equal(valid(book), true)
  assert.equal(JSON.stringify(book).includes('updated'), false)
})

test('Backups can lack skill history but cannot inflate counts or include invalid days and categories', () => {
  const book = { log: [card('一')], totals: { [date]: stat(2, 1) } }
  assert.equal(valid(book), true)
  assert.equal(valid({ ...book, skillHistory: { [date]: { 'Words|read': [1, 0, 3] } } }), true)
  for (const invalid of [
    null,
    [],
    { [date]: {} },
    { [date]: { Words: [1, 1, 3] } },
    { [date]: { Words: [2, 0, 3] } },
    { [date]: { Words: [1, 0, 301] } },
    { [date]: { Words: [1, 0, -1] } },
    { [date]: { Words: [1, 0, 2.5] } },
    { [date]: { Words: [1, 0, 4] } },
    { [date]: { 'Words|fake': [1, 0, 3] } },
    { [date]: { private: [1, 0, 3] } },
    { '2024-02-31': { Tones: [1, 0, 3] } },
  ])
    assert.equal(valid({ ...book, skillHistory: invalid }), false)
  const archive = {}
  countAttempt(archive, { ...card('一'), kind: 'constructor' })
  countAttempt(archive, { ...card('一'), date: '__proto__' })
  assert.deepEqual(archive, {})
})

test('Two devices crossing the log limit archive their common prefix exactly once', () => {
  const base = {
    log: Array.from({ length: logLimit }, (_, i) => card(i)),
    totals: { [date]: stat(logLimit + 1) },
    skillHistory: { [date]: { Tones: [1, 1, 3] } },
  }
  function device(key) {
    const copy = structuredClone(base)
    appendAttempts(copy, [card(key)])
    copy.totals[date] = stat(logLimit + 2)
    return copy
  }
  const left = device('A'),
    right = device('B')
  const both = mergeNotebook(base, left, right)
  assert.equal(both.log.length, logLimit)
  assert.deepEqual(
    both.log.slice(-2).map((r) => r.id),
    ['B', 'A'],
  )
  assert.deepEqual(both.skillHistory[date], { Tones: [1, 1, 3], 'Words|read': [2, 2, 6] })
  assert.equal(valid(both), true)
  assert.deepEqual(base.skillHistory[date], { Tones: [1, 1, 3] })
  left.skillHistory[date]['Words|read'][0]++
  assert.equal(mergeNotebook(base, left, right), null)
})
