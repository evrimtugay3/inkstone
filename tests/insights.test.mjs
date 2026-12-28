import assert from 'node:assert/strict'
import test from 'node:test'
import { cardAccuracy, focusReview, reviewForecast } from '../public/insights.js'

const clock = (day, hour = 0) => new Date(2026, 11, day, hour).getTime()
const card = (id, due, recall = null, direction = 'read') => ({ id, direction, due, recall })

test('forecast splits today from due now and stops at the next local week boundary', () => {
  const now = clock(29, 11)
  const cards = [
    card('你', clock(20)),
    card('我', now),
    card('他', clock(29, 17)),
    card('她', clock(30)),
    card('好', clock(32, 20)),
    card('吗', clock(36) - 1),
    card('呢', clock(36)),
    card('有', NaN),
  ]
  const { days, due, total } = reviewForecast(cards, now)
  assert.deepEqual(
    days.map((row) => row.count),
    [3, 1, 0, 1, 0, 0, 1],
  )
  assert.deepEqual(
    days.map((row) => row.date.getDate()),
    [29, 30, 31, 1, 2, 3, 4],
  )
  assert.deepEqual(
    due.map((row) => row.id),
    ['你', '我'],
  )
  assert.equal(total, 6)
})

test('only low-recall directions that are due are at risk, never unknown estimates', () => {
  const now = clock(29, 11)
  const cards = [
    card('书', now, 0.9),
    card('水', now, 0.89),
    card('茶', now, null),
    card('书', now, 0.21, 'listen'),
    card('他', now + 1, 0.1),
  ]
  const { atRisk, days, due } = reviewForecast(cards, now)
  assert.deepEqual(atRisk, [cards[3], cards[1]])
  assert.deepEqual(due, [cards[3], cards[1], cards[0], cards[2]])
  assert.equal(days[0].count, 5)
  assert.equal(reviewForecast([], now).total, 0)
})

const attempts = (kind, results, direction) => results.map((right) => ({ kind, right, direction }))

test('focus review keeps the exact missed direction even when reading the same word succeeds', () => {
  const missed = [
    ['Words', '学生', 'listen'],
    ['Words', '人'],
    ['Tones', 'ma3'],
  ]
  const recent = [
    ...attempts('Words', [false, true, false], 'listen'),
    ...attempts('Words', [true, true, true, false]),
    ...attempts('Words', [true, true, true], 'read'),
    ...attempts('Tones', [false, true, true]),
  ]
  assert.deepEqual(focusReview(recent, missed), {
    kind: 'Words',
    direction: 'listen',
    items: [missed[0]],
    right: 1,
    tries: 3,
  })
})

test('no weakness is inferred from sparse, resolved or handwriting practice', () => {
  const recent = [
    ...attempts('Words', [false, false]),
    ...attempts('Grammar', [false, false, false]),
    ...attempts('Writing', [false, false, false]),
    ...attempts('Reading', [true, true, true]),
  ]
  const missed = [
    ['Words', '他'],
    ['Writing', '手'],
    ['Reading', 'story~1'],
  ]
  assert.equal(focusReview(recent, missed), undefined)
  assert.equal(focusReview(recent, []), undefined)
})

test('legacy card attempts are kept separate from known directions in the breakdown', () => {
  const recent = [
    ...attempts('Words', [false, false, false]),
    ...attempts('Words', [true, true], 'read'),
    ...attempts('Words', [false], 'listen'),
    ...attempts('Tones', [true, true, false]),
  ]
  assert.deepEqual(cardAccuracy(recent), [
    { direction: undefined, tries: 3, right: 0 },
    { direction: 'read', tries: 2, right: 2 },
    { direction: 'listen', tries: 1, right: 0 },
  ])
  assert.equal(focusReview(recent, [['Words', '水']]), undefined)
})
