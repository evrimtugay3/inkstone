import test from 'node:test'
import assert from 'node:assert/strict'
import { examPlan } from '../public/class-plan.js'

const exam = {
  title: 'Unit 4',
  kind: 'Quiz',
  course: 'Chinese',
  start: '2028-02-26',
  date: '2028-03-02',
  folders: [],
}
const folders = {
  a: { course: 'Chinese', words: ['水', '我', '点', '点~336'] },
  b: { course: 'Chinese', words: ['我', '点', '书', '人'] },
  c: { course: 'History', words: ['中国'] },
  notes: { course: 'Chinese', words: [] },
}
const blank = { reviews: {}, log: [] }
const plan = (changes = {}, notebook = blank, today = exam.start) =>
  examPlan({ ...exam, ...changes }, folders, notebook, today)

test('scope combines only selected course folders and keeps different word senses', () => {
  assert.deepEqual(plan().keys, ['水', '我', '点', '点~336', '书', '人'])
  assert.deepEqual(plan({ folders: ['b', 'c', 'removed'] }).keys, folders.b.words)
  for (const id of ['notes', 'removed', 'c']) {
    const { keys, days } = plan({ folders: [id] })
    assert.deepEqual(keys, [])
    assert.ok(days.every((d) => d.title && d.description && !d.keys.length && !d.studied))
    assert.match(days[0].description, /notes/)
  }
})

test('calendar runs from creation through exam day and stays anchored after the exam', () => {
  const early = plan()
  assert.equal(early.daysLeft, 5)
  assert.deepEqual(
    early.days.map((d) => d.date),
    ['2028-02-26', '2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01', '2028-03-02'],
  )
  const past = plan({}, blank, '2028-03-04')
  assert.equal(past.daysLeft, -2)
  assert.deepEqual(past.days, early.days)
  const sameDay = plan({ start: exam.date }, blank, exam.date)
  assert.equal(sameDay.daysLeft, 0)
  assert.equal(sameDay.days.length, 1)
  assert.deepEqual(sameDay.days[0].keys, sameDay.keys)
})

test('distant exams get two complete spaced passes, then a short exam-day review', () => {
  const options = { start: '2026-10-01', date: '2026-11-05' }
  const result = plan(options, blank, options.start)
  assert.deepEqual(result, plan(options, blank, options.start))
  const { days, keys } = result
  assert.equal(result.daysLeft, 35)
  assert.equal(days.length, 14)
  assert.equal(days[0].direction, 'read')
  assert.equal(days[6].direction, 'recall')
  assert.equal(days[12].direction, 'mixed')
  assert.equal(days[13].direction, 'read')
  assert.equal(days[0].date, '2026-10-23')
  assert.equal(days.at(-1).date, options.date)
  assert.ok(days.at(-1).keys.length < keys.length)
  for (const start of [0, 6]) {
    const pass = days.slice(start, start + 6).flatMap((d) => d.keys)
    assert.deepEqual(new Set(pass), new Set(keys))
  }
  assert.ok(days.every((d) => d.keys.length && d.keys.length === new Set(d.keys).size))
})

test('unresolved directions and overdue cards come first, including local evening reviews', () => {
  const book = {
    reviews: {
      'Words|我': { due: +new Date('2028-02-27T00:00:00') },
      'Words|人': { due: +new Date('2028-02-26T23:59:59') },
      'Words|书': { due: +new Date('2028-02-25T00:00:00') },
    },
    log: [
      { kind: 'Words', id: '点', direction: 'spell', right: false, date: '2028-02-25' },
      { kind: 'Words', id: '点', direction: 'read', right: true, date: '2028-02-25' },
    ],
  }
  const { days, keys } = plan({}, book)
  assert.deepEqual(keys, ['点', '书', '人', '水', '我', '点~336'])
  assert.deepEqual(days[0].keys.slice(0, 2), ['点', '书'])
  assert.ok(days.every((d) => !d.studied))
  const resolved = plan({}, { ...book, issues: {} })
  assert.equal(resolved.keys[0], '书')
  const practiceDays = plan().days.slice(0, -1)
  assert.ok(practiceDays.every((d, i) => d.keys.every((key) => days[i].keys.includes(key))))
})

test('practice counts distinct in-scope words on their date even after priorities change', () => {
  const attempt = (id, kind = 'Words', date = exam.start) => ({ kind, date, id, right: true })
  const log = [
    attempt('我'),
    { ...attempt('我'), direction: 'recall', right: false },
    attempt('我', 'Dictation'),
    attempt('人', 'Dictation'),
    attempt('中国'),
    attempt('水', 'Writing'),
    attempt('我', 'Words', '2028-02-27'),
    attempt('书', 'Words', '2028-02-28'),
  ]
  for (const issues of [undefined, {}]) {
    const result = plan({}, { log, reviews: {}, issues }, '2028-02-27')
    assert.deepEqual(
      result.days.map((d) => d.studied),
      [2, 1, 0, 0, 0, 0],
    )
  }
})
