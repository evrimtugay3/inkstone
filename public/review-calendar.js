import { hasRecording } from './audio.js'
import { activeOn } from './home.js'
import { reviewForecast } from './insights.js'
import { wordKey } from './levels.js'
import { day, deck, retrievability, reviewedCards } from './study.js'

/** @typedef {{id:string, direction:string, due:number, recall:number|null}} Card */

/** @returns {Card[]} */
export function scheduledCards(now, vocabulary = new Map(deck().map((w) => [wordKey(w), w]))) {
  return reviewedCards()
    .filter(
      ({ id, direction, review }) =>
        vocabulary.has(id) &&
        (direction !== 'listen' || hasRecording(id)) &&
        Number.isFinite(review.due),
    )
    .map(({ id, direction, review }) => ({
      id,
      direction,
      due: review.due,
      recall: retrievability(review, now),
    }))
}

// Keep navigation at local noon. Adding a fixed 24 hours can skip or repeat a day.
export function localDate(key) {
  if (!/^\d{4}-\d\d-\d\d$/.test(key)) return
  const date = new Date(key + 'T12:00:00')
  if (day(date) === key) return date
}

export function shiftMonth(date, offset) {
  const year = date.getFullYear(),
    month = date.getMonth() + offset
  const last = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(last, date.getDate()), 12)
}

export function calendarKey(date, key, shift = false) {
  const weekday = (date.getDay() + 6) % 7
  if (key === 'PageUp' || key === 'PageDown') {
    return shiftMonth(date, (key === 'PageUp' ? -1 : 1) * (shift ? 12 : 1))
  }
  const offsets = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    ArrowDown: 7,
    Home: -weekday,
    End: 6 - weekday,
  }
  if (Object.hasOwn(offsets, key)) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offsets[key], 12)
  }
}

/**
 * @param {Date} selected
 * @param {number} now
 * @param {Card[]} cards
 * @param {Record<string,{attempts:number,right:number,seconds:number}>} totals
 * @param {Record<string,Record<string,number>>} [readingDays]
 */
export function reviewMonth(selected, now, cards, totals = {}, readingDays = {}) {
  const year = selected.getFullYear(),
    month = selected.getMonth()
  const today = day(new Date(now))
  const days = Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => {
    const date = new Date(year, month, i + 1, 12)
    const key = day(date)
    return {
      date,
      key,
      active: activeOn(key, totals, readingDays),
      activity: totals[key],
      readings: Object.entries(readingDays[key] ?? {}),
      cards: /** @type {Card[]} */ ([]),
    }
  })
  for (const card of cards) {
    if (!Number.isFinite(card.due)) continue
    // Count overdue cards once, on today’s date even across a year boundary.
    const date = new Date(Math.max(now, card.due))
    if (date.getFullYear() === year && date.getMonth() === month) {
      days[date.getDate() - 1].cards.push(card)
    }
  }
  const detail = days[selected.getDate() - 1]
  const due = reviewForecast(detail.cards, now).due
  const midnight = new Date(year, month, selected.getDate()).getTime()
  const overdue = due.filter((card) => card.due < midnight)
  const upcoming = detail.cards.filter((card) => card.due > now).sort((a, b) => a.due - b.due)
  return { days, today, detail, due, overdue, upcoming, midnight }
}

// Notebook sync or another session may have changed a due date since rendering.
/** @param {Card[]} requested @param {Card[]} current */
export function reviewPlan(requested, current, now) {
  const key = (card) => card.direction + '|' + card.id
  const ready = new Set(current.filter((card) => card.due <= now).map(key))
  return requested
    .filter((card) => card.due <= now && ready.has(key(card)))
    .map(({ id, direction }) => ['Words', id, direction])
}
