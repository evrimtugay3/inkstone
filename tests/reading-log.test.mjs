import test from 'node:test'
import assert from 'node:assert/strict'
import { readings } from '../public/readings.js'
import { addRead, eligibleTime, readingSummary, validReadingDays } from '../public/reading-log.js'
import { readingStats, suggestions, warmupWords, findBooks } from '../public/shelves.js'
import { completeReading, validCollection } from '../public/collection.js'
import { state, deck } from '../public/study.js'
import { mergeNotebook } from '../public/merge.js'
import { wordKey } from '../public/levels.js'

const [one, two] = readings
const words = new Map(deck().map((w) => [wordKey(w), w]))
const metrics = new Map(readings.map((p) => [p.id, readingStats(p, words, {})]))
const first = '2028-02-28',
  second = '2028-02-29',
  today = '2028-03-01'
test('streaks bridge a leap day and remain active through the following day', () => {
  let days = addRead(undefined, first, one.id)
  days = addRead(days, second, two.id)
  assert.equal(readingSummary(days, today).streak, 2)
  assert.equal(readingSummary(days, '2028-03-02').streak, 0)
  days = addRead(days, today, two.id)
  assert.equal(readingSummary(days, today).streak, 3)
  assert.equal(readingSummary(days, today).week.length, 7)
  assert.equal(readingSummary(days, today).weekReads, 3)
  assert.equal(readingSummary(days, today).speed, null)
  assert.equal(readingSummary(days, first).streak, 1)
  assert.equal(readingSummary(days, '2028-03-08').weekReads, 0)
  const newYear = { '2026-12-31': { morning: 0 }, '2027-01-01': { morning: 0 } }
  assert.equal(readingSummary(newYear, '2027-01-01').streak, 2)
})
test('pace uses only Han characters and active duration, at most once a day per title', () => {
  const count = metrics.get(one.id).chars
  assert.equal(
    count,
    one.lines
      .map((l) => l.tokens.join(''))
      .join('')
      .replace(/[^\p{Script=Han}]/gu, '').length,
  )
  assert.ok(!eligibleTime(one.id, 200))
  assert.ok(!eligibleTime(one.id, 10800001))
  assert.throws(() => addRead({}, today, 'not-in-catalog', 8000))
  let days = addRead({}, today, one.id, 60000)
  days = addRead(days, today, one.id)
  assert.equal(readingSummary(days, today).speed, count)
  days = addRead(days, today, two.id, 30000)
  days = addRead(days, today, one.id, 90000)
  const current = readingSummary(days, today)
  assert.equal(current.weekReads, 2)
  assert.equal(current.samples[0].id, one.id)
  assert.equal(current.speed, Math.round((count + metrics.get(two.id).chars) / 2))
  for (const p of readings.slice(2, 8)) days = addRead(days, today, p.id, 60000)
  const recent = readingSummary(days, today)
  assert.deepEqual(
    recent.samples.map((x) => x.id),
    readings
      .slice(3, 8)
      .reverse()
      .map((p) => p.id),
  )
})
test('older bookmarks do not invent historical reading days and completed activity round-trips', (t) => {
  globalThis.document = new EventTarget()
  t.after(() => {
    delete globalThis.document
  })
  const legacy = { shelf: { morning: { place: 0, recent: 42, finished: true, bookmarked: true } } }
  assert.ok(validCollection(legacy))
  assert.equal(readingSummary(legacy.readingDays, today).weekReads, 0)
  state.shelf = structuredClone(legacy.shelf)
  completeReading(one, 60000, new Date(2028, 2, 1, 12))
  assert.equal(state.shelf[one.id].bookmarked, true)
  assert.equal(state.shelf[one.id].place, one.lines.length - 1)
  assert.equal(state.readingDays[today].morning, 60000)
  assert.ok(validCollection(JSON.parse(JSON.stringify(state))))
  for (const days of [
    [],
    7,
    { '2026-02-29': { morning: 0 } },
    { [today]: [] },
    { [today]: {} },
    { [today]: { unknown: 0 } },
    { [today]: { morning: -1 } },
    { [today]: { morning: '25000' } },
  ]) {
    assert.equal(validReadingDays(days), false)
    assert.equal(validCollection({ readingDays: days }), false)
  }
})
test('unrelated offline completions merge within a day and conflicting times are kept for manual resolution', () => {
  const base = { log: [] }
  const left = { ...base, readingDays: addRead({}, today, one.id, 70000) }
  const right = { ...base, readingDays: addRead({}, today, two.id, 60000) }
  const result = mergeNotebook(base, left, right)
  assert.ok(validReadingDays(result.readingDays))
  assert.equal(readingSummary(result.readingDays, today).weekReads, 2)
  const conflict = { ...base, readingDays: addRead({}, today, one.id, 50000) }
  assert.equal(mergeNotebook(base, left, conflict), null)
})
test('vocabulary suggestions respect course, finished books and chapter order', () => {
  const pages = findBooks({ section: 'new' }, metrics)
  assert.equal(pages.length, 50)
  const seen = new Set()
  const get = (id) => ({ finished: seen.has(id) })
  const pick = () => suggestions(pages, metrics, 'HSK 2', '', get)
  const list = pick()
  assert.ok(list.every((page) => page.course === 'HSK 2'))
  const group = pages.filter((p) => p.series === 'The red bird')
  assert.equal(list.filter((p) => p.series === group[0].series).length, 1)
  assert.ok(list.includes(group[0]))
  seen.add(group[0].id)
  assert.ok(pick().includes(group[1]))
  assert.ok(!pick().includes(group[0]))
  const distinct = pages.filter((p) => p.genre === 'Campus').slice(0, 2)
  const personal = new Map(metrics)
  personal.set(distinct[1].id, { percent: 90, count: 3, minutes: 2 })
  assert.equal(suggestions(distinct, personal, 'HSK 2', '', get)[0], distinct[1])
})
test('an eight-word warm-up prioritizes missed and saved senses without changing the word list', () => {
  const fresh = [...words.values()].slice(0, 12).concat([words.get('花'), words.get('花~358')])
  const before = fresh.slice()
  const result = warmupWords(fresh, ['花~358'], { 'Words|花': { level: 0 } })
  assert.equal(result.length, 8)
  assert.deepEqual(result.map(wordKey).slice(0, 2), ['花', '花~358'])
  assert.deepEqual(fresh, before)
  assert.deepEqual(warmupWords([]), [])
})
