import test from 'node:test'
import assert from 'node:assert/strict'
import {
  studyAgenda,
  dailyStudy,
  masteryRows,
  mastery,
  mondayOf,
} from '../public/study-dashboard.js'
import { gradeLab } from '../public/syntax-lab.js'
import { startFinal, gradeFinal } from '../public/syntax-final.js'
import { material107, practicedSlot, unit107 } from '../public/sin107.js'
import { updateReview } from '../public/sin-study.js'
import { validCourseBooks } from '../public/classes.js'
import { mergeNotebook } from '../public/merge.js'

const today = '2027-01-01'
const id = '728535ae-4bc8-4968-88eb-7a1de6668b2f'
const exam = '00000000-0000-4000-8000-000000000011'
const fixture = () =>
  startFinal({
    id,
    exam,
    units: Array.from({ length: 30 }, (_, i) => i + 1),
    count: 10,
    duration: 300,
    seed: 1,
  })
const attempt = (book) => ({ log: [], courseBooks: { sin107: book } })
const hit = gradeLab(undefined, true, false, today)
const miss = gradeLab(undefined, false, false, today)
const plan = (books, exams = {}) =>
  dailyStudy(books, today, studyAgenda(books, exams, today), masteryRows(books, today))

test('mastery distinguishes attempts, recall, ungraded assistance and unseen items', () => {
  const cards = [undefined, hit, miss, gradeLab(hit, true, false, today)]
  const s = mastery(cards, today)
  assert.deepEqual(s, {
    total: 4,
    seen: 3,
    ready: 1,
    due: 0,
    missed: 1,
    hits: 3,
    attempts: 4,
    points: 3,
    percent: 38,
    accuracy: 75,
  })
  assert.equal(mastery([gradeLab(hit, false, false, today)], today).percent, 0)
  assert.equal(mastery([gradeLab(undefined, true, true, today)], today).accuracy, null)
})
test('45 units keep SIN 107 practice, translation and SIN 123 character recall independent', () => {
  const data = {
    sin107: { lab: { 'translate-16-1': hit, 'builder-16-1': miss }, tasks: { '16-read': true } },
    sin123: { review: { 人: { ...hit, due: today } } },
  }
  const rows = masteryRows(data, today)
  assert.equal(rows.length, 45)
  assert.equal(
    rows.slice(0, 30).reduce((s, r) => s + r.total, 0),
    699,
  )
  assert.equal(
    rows.slice(30).reduce((s, r) => s + r.total, 0),
    219,
  )
  assert.equal(rows[0].seen, 0)
  assert.equal(rows[15].seen, 2)
  assert.equal(rows[15].accuracy, 50)
  assert.equal(rows[15].parts[2].missed, 1)
  assert.equal(rows[15].parts[3].missed, 0)
  assert.equal(rows[30].due, 1)
  assert.equal(rows[30].seen, 1)
})
test('weekly agenda crosses years, sorts exam times, links actual slots and keeps completed tasks', () => {
  assert.equal(mondayOf(today), '2026-12-28')
  const e = {
    start: '2026-12-23',
    date: today,
    course: 'SIN 107',
    title: 'Final',
    units: [1, 16],
    time: '14:00',
  }
  const books = {
    sin107: { start: today, pace: 'paired', tasks: { '1-read': true } },
    sin123: { start: '2026-12-30' },
  }
  const list = studyAgenda(
    books,
    { a: e, b: { ...e, course: 'SIN 123', units: [1, 3], time: '08:30' } },
    today,
  )
  assert.deepEqual(
    list.filter((x) => x.kind === 'exam').map((x) => x.course),
    ['SIN 123', 'SIN 107'],
  )
  assert.ok(list.some((x) => x.kind === 'prep' && x.href.endsWith('/a/' + today)))
  assert.equal(list.filter((x) => x.kind === 'task').length, 180)
  assert.equal(list.find((x) => x.task === '1-read' && x.course === 'SIN 107').done, true)
  const { next, missed } = plan(books, { a: e })
  assert.equal(next.kind, 'prep')
  assert.equal(missed[0].course, 'SIN 123')
  assert.equal(plan(books).next.task, '1-practice')
})
test('study suggestions work without dates and a timed paper takes priority over workbook drafts', () => {
  assert.equal(plan({}).suggestions.length, 2)
  const syntax = { lab: { 'builder-21-0': hit } }
  assert.ok(plan({ sin107: syntax }).next.href.endsWith('builder/21'))
  syntax.lab['translate-17-1'] = miss
  assert.ok(plan({ sin107: syntax }).next.href.endsWith('translate/17'))
  syntax.session = {
    mode: 'workbook',
    chars: material107([1]).join(''),
    units: [1],
    seed: 17,
    answers: [1],
  }
  assert.equal(plan({ sin107: syntax }).next.kind, 'session')
  syntax.simulator = fixture()
  assert.equal(plan({ sin107: syntax }).next.kind, 'timer')
  assert.ok(validCourseBooks({ sin107: syntax }))
})
test('only an actual answer in the scheduled lessons counts toward prep', () => {
  const trial = fixture()
  const round = () => ({ [id]: gradeFinal(trial, today) })
  const slot = { kind: 'practice', ids: trial.units, date: today }
  assert.ok(!practicedSlot(round(), exam, slot))
  trial.answers[0] = 0
  assert.ok(practicedSlot(round(), exam, slot))
  slot.ids = trial.units.filter((k) => unit107.get(trial.chars[0]) !== k)
  assert.ok(!practicedSlot(round(), exam, slot))
})
test('offline sync preserves distinct scores and refuses a resurrected or altered timed exam', () => {
  const simulator = fixture()
  const round = gradeFinal(simulator, today)
  const done = { rounds: { [id]: round }, review: updateReview({}, round) }
  assert.ok(validCourseBooks({ sin107: done }))
  assert.equal(mergeNotebook(attempt({}), attempt({ simulator }), attempt(done)), null)
  const lab = { 'translate-1-0': hit },
    other = { 'builder-30-4': miss }
  const merged = mergeNotebook(attempt({}), attempt({ lab, simulator }), attempt({ lab: other }))
  assert.deepEqual(merged.courseBooks.sin107.lab, { ...lab, ...other })
  assert.deepEqual(merged.courseBooks.sin107.simulator, simulator)
  const altered = { ...round, answers: round.answers.map(() => 0), correct: 10, wrong: '' }
  assert.equal(validCourseBooks({ sin107: { rounds: { [id]: altered } } }), false)
  for (const patch of [
    { simulator: { ...simulator, answers: [] } },
    { lab: { 'translate-1-5': hit } },
    { lab: { 'translate-0-1': hit } },
    { lab: { 'builder-1-0': { ...hit, streak: 2 } } },
  ]) {
    assert.equal(validCourseBooks({ sin107: patch }), false)
  }
  assert.equal(validCourseBooks({ sin123: { lab } }), false)
})
