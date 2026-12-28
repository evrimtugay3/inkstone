import assert from 'node:assert/strict'
import test from 'node:test'
import { day, state } from '../public/study.js'
import { studyWeek } from '../public/home.js'
import { reviewForecast } from '../public/insights.js'
import {
  calendarKey,
  localDate,
  reviewMonth,
  reviewPlan,
  scheduledCards,
  shiftMonth,
} from '../public/review-calendar.js'

const card = (id, due, direction = 'read', recall = null) => ({ id, due, direction, recall })
const at = (date, hour = 0) => new Date(2027, 0, date, hour).getTime()
const now = at(1, 10)

test('overdue reviews move to today only, keeping later and future directions out of the due round', () => {
  const old = card('茶', at(-20))
  const ready = card('茶', at(1), 'listen', 0.2)
  const current = card('水', now)
  const later = card('水', now + 1, 'spell')
  const end = card('花', at(2) - 1)
  const tomorrow = card('花', at(2), 'recall')
  const cards = [old, ready, current, end, later, tomorrow, card('山', at(32)), card('云', NaN)]
  const month = reviewMonth(new Date(now), now, cards)
  assert.deepEqual(month.due, [ready, old, current])
  assert.deepEqual(month.overdue, [old])
  assert.deepEqual(month.upcoming, [later, end])
  assert.equal(month.detail.active, false)
  assert.deepEqual(
    month.days.slice(0, 7).map((d) => d.cards.length),
    reviewForecast(cards, now).days.map((d) => d.count),
  )
  assert.equal(month.days.flatMap((d) => d.cards).length, 6)
  assert.deepEqual(
    reviewMonth(new Date(at(-20)), now, cards).days.flatMap((d) => d.cards),
    [],
  )
  const future = reviewMonth(new Date(at(2)), now, cards)
  assert.deepEqual(future.due, [])
  assert.deepEqual(future.upcoming, [tomorrow])
  assert.equal(reviewMonth(new Date(at(32)), now, cards).detail.cards.length, 1)
})

test('reading-only days, timed reads and attempts match the Home streak even without any cards', () => {
  const date = localDate('2028-02-29')
  const totals = {
    '2028-02-26': { attempts: 0, right: 0, seconds: 0 },
    '2028-02-27': { attempts: 3, right: 2, seconds: 14 },
    '2028-02-28': { attempts: 1, right: 1, seconds: 8 },
  }
  const readingDays = { '2028-02-28': { morning: 0 }, '2028-02-29': { morning: 0, library: 32000 } }
  const { days, detail } = reviewMonth(date, +date, [], totals, readingDays)
  assert.equal(days.length, 29)
  assert.deepEqual(
    days.slice(-7).map((d) => d.active),
    studyWeek(day(date), totals, readingDays).week.map((d) => d.studied),
  )
  assert.equal(days.filter((d) => d.active).length, 3)
  assert.deepEqual(detail.readings, [
    ['morning', 0],
    ['library', 32000],
  ])
  assert.equal(days[26].activity.right, 2)
})

test('deep links, Monday-based keyboard navigation and month changes handle invalid days and leap years', () => {
  assert.equal(localDate('2027-02-29'), undefined)
  assert.equal(localDate('2028-02-29T12:00:00'), undefined)
  assert.equal(localDate('bad link'), undefined)
  const leap = localDate('2028-02-29')
  assert.equal(day(shiftMonth(localDate('2028-01-31'), 1)), '2028-02-29')
  assert.equal(day(shiftMonth(localDate('2027-01-01'), -1)), '2026-12-01')
  assert.equal(day(calendarKey(leap, 'ArrowRight')), '2028-03-01')
  assert.equal(day(calendarKey(leap, 'ArrowUp')), '2028-02-22')
  assert.equal(day(calendarKey(leap, 'ArrowDown')), '2028-03-07')
  assert.equal(day(calendarKey(leap, 'Home')), '2028-02-28')
  assert.equal(day(calendarKey(leap, 'End')), '2028-03-05')
  assert.equal(day(calendarKey(leap, 'PageDown')), '2028-03-29')
  assert.equal(day(calendarKey(leap, 'PageUp', true)), '2027-02-28')
  assert.equal(calendarKey(leap, 'Tab'), undefined)
})

test('a short or long local day keeps both midnight boundaries', () => {
  const tz = process.env.TZ
  try {
    process.env.TZ = 'America/New_York'
    for (const [key, next, hours] of [
      ['2026-03-08', '2026-03-09', 23],
      ['2026-11-01', '2026-11-02', 25],
    ]) {
      const start = +new Date(key + 'T00:00:00'),
        end = +new Date(next + 'T00:00:00')
      const date = localDate(key)
      assert.equal(end - start, hours * 3600000)
      assert.equal(day(calendarKey(date, 'ArrowRight')), next)
      const { detail, overdue, upcoming } = reviewMonth(date, +date, [
        card('a', start - 1),
        card('b', start),
        card('c', end - 1),
        card('d', end),
      ])
      assert.equal(detail.cards.length, 3)
      assert.equal(overdue[0].id, 'a')
      assert.deepEqual(
        upcoming.map((c) => c.id),
        ['c'],
      )
    }
  } finally {
    if (tz === undefined) delete process.env.TZ
    else process.env.TZ = tz
  }
})

test('current notebook directions are rechecked before starting, even for stale selections', () => {
  const requested = [
    card('茶', now),
    card('茶', now, 'recall'),
    card('水', now),
    card('花', now + 1),
  ]
  const current = [card('茶', now + 1), card('茶', now, 'recall'), card('花', now)]
  assert.deepEqual(reviewPlan(requested, current, now), [['Words', '茶', 'recall']])
  assert.deepEqual(reviewPlan(requested, [], now), [])
})

test('only playable directions and valid legacy reviews enter the shared schedule', () => {
  const saved = state.reviews
  try {
    state.reviews = {
      'Words|你': { cards: { read: { due: now }, listen: { due: now }, spell: { due: NaN } } },
      'Words|水': { due: now },
      'Words|no-recording': { cards: { listen: { due: now } } },
      'Words|removed': { due: now },
      'Writing|你': { due: now },
    }
    const vocabulary = new Map(['你', '水', 'no-recording'].map((id) => [id, {}]))
    assert.deepEqual(scheduledCards(now, vocabulary), [
      card('你', now),
      card('你', now, 'listen'),
      card('水', now),
    ])
  } finally {
    state.reviews = saved
  }
})
