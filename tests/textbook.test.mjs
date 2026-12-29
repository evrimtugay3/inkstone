import test from 'node:test'
import assert from 'node:assert/strict'
import { units, characterIndex } from '../public/sin123.js'
import { markedPages } from '../public/textbook-pages.js'
import {
  taskAt,
  printed,
  readPage,
  sectionAt,
  sections,
  pageName,
  currentWeek,
  suggestedWeek,
  nextTask,
  weekTasks,
  weekDate,
  doneCount,
  normalize,
} from '../public/textbook.js'

test('folio numbers restart after the introduction and contents', () => {
  assert.equal(printed(7), 'Intro 1')
  assert.equal(printed(16), 'Intro 10')
  assert.equal(printed(17), '')
  assert.equal(printed(18), '1')
  assert.equal(printed(141), '124')
  assert.equal(sectionAt(17), undefined)
  assert.equal(sectionAt(129).id, 15)
  assert.equal(pageName(130), 'Answer key')
  assert.equal(pageName(135), 'Unit lists')
  assert.equal(pageName(141), 'Character index')
  assert.deepEqual(
    sections.map((s) => s.page),
    [1, 7, 11, 17, 18, 23, 29, 35, 42, 49, 56, 65, 72, 80, 88, 96, 104, 112, 121, 130, 134, 137],
  )
  for (let i = 1; i <= 141; i++) assert.ok(pageName(i) && pageName(i) !== 'Textbook')
  assert.equal(new Set(markedPages).size, 61)
  assert.ok(markedPages.every((p) => p >= 1 && p <= 141))
})
test('each study step has its own identity even with a shared answer key', () => {
  const done = {}
  for (const unit of units) {
    const tasks = weekTasks(unit)
    assert.equal(tasks.length, 4)
    assert.deepEqual(
      tasks.map((x) => x.page),
      [unit.start, unit.exercise, unit.writing, unit.answers],
    )
    assert.deepEqual(
      tasks.map((x) => x.offset),
      [0, 2, 4, 6],
    )
    for (const step of tasks) {
      assert.ok(!done[step.id])
      done[step.id] = true
      assert.equal(
        readPage(step.page, unit.id),
        '#notebook/classes/books/read/' + step.page + '/' + unit.id,
      )
    }
    assert.equal(doneCount(unit.id, { tasks: done }), 4)
  }
  assert.equal(Object.keys(done).length, 60)
  assert.equal(nextTask({ start: '2026-03-04', tasks: done }, '2027-03-04'), undefined)
})
test('reader completion is scoped to the lesson, including shared answer pages', () => {
  assert.equal(taskAt(13)?.id, '0-read')
  assert.equal(taskAt(17), undefined)
  assert.equal(taskAt(19)?.id, '1-read')
  assert.equal(taskAt(22)?.id, '1-write')
  assert.equal(taskAt(130), undefined)
  assert.equal(taskAt(130, units[1]).id, '2-review')
  assert.equal(taskAt(133, units[12]).id, '13-review')
  assert.equal(taskAt(133, units[0]), undefined)
})
test('fifteen local weeks, including leap days and changes in time offset', () => {
  const start = '2024-02-28'
  assert.equal(currentWeek(start, '2024-02-27'), 0)
  assert.equal(currentWeek(start, '2024-03-05'), 1)
  assert.equal(currentWeek(start, '2024-03-06'), 2)
  assert.equal(weekDate(start, 1, 2), '2024-03-01')
  assert.equal(weekDate(start, 15, 6), '2024-06-11')
  assert.equal(currentWeek(start, '2024-06-11'), 15)
  assert.equal(currentWeek(start, '2024-06-12'), 0)
  assert.equal(weekDate('2026-12-31', 2), '2027-01-07')
})
test('Today gives the scheduled task priority and surfaces missed work on other days', () => {
  const start = '2026-09-07',
    book = { start }
  assert.equal(nextTask({}, start), undefined)
  assert.equal(nextTask(book, '2026-09-06'), undefined)
  assert.equal(nextTask(book, start).id, '1-read')
  assert.equal(nextTask(book, '2026-09-09').id, '1-practice')
  assert.equal(nextTask(book, '2026-09-10').id, '1-read')
  assert.equal(nextTask({ ...book, tasks: { '1-read': true } }, '2026-09-08'), undefined)
  assert.equal(suggestedWeek(book, '2026-09-15'), 2)
  assert.equal(
    suggestedWeek(
      { tasks: Object.fromEntries(weekTasks(units[0]).map((t) => [t.id, true])) },
      start,
    ),
    2,
  )
  assert.equal(normalize(characterIndex['人'][0]), 'ren')
})
