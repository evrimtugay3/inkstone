import test from 'node:test'
import assert from 'node:assert/strict'
import { validClasses, validCourseBooks, prepareImport } from '../public/classes.js'
import { mergeNotebook } from '../public/merge.js'

const saved = {
  page: 141,
  start: '2028-02-29',
  bookmarks: { 1: '', 141: '字'.repeat(300) },
  tasks: { '0-read': true, '1-practice': true, '15-review': true },
}
const notebook = (sin123) => ({ log: [], courseBooks: { sin123 } })

test('course book data round trips, and older backups and class imports still work', () => {
  assert.ok(validCourseBooks(undefined))
  assert.ok(validClasses({}))
  assert.ok(validCourseBooks({}))
  assert.ok(validCourseBooks({ sin123: {} }))
  const file = JSON.parse(JSON.stringify({ format: 'inkstone.v1', extra: [], ...notebook(saved) }))
  assert.ok(validClasses(file))
  assert.deepEqual(file.courseBooks.sin123, saved)
  file.classFolders = { a: { course: 'SIN 123', week: '1', words: [] } }
  const patch = prepareImport(file, 'a', ['人'], [], new Set(['人']))
  assert.deepEqual({ ...file, ...patch }.courseBooks.sin123, saved)
})

test('invalid books, pages, dates, marks and tasks are rejected before restore', () => {
  for (const value of [null, false, [], { sin123: [] }, { sin123: null }, { other: {} }]) {
    assert.equal(validClasses({ courseBooks: value }), false)
  }
  for (const patch of [
    { extra: 'unknown field' },
    { page: 0 },
    { page: 142 },
    { page: 2.1 },
    { page: '1' },
    { start: '2027-02-29' },
    { start: '2028-2-01' },
    { bookmarks: [] },
    { bookmarks: null },
    { bookmarks: { '01': '' } },
    { bookmarks: { 142: '' } },
    { bookmarks: { 1: '字'.repeat(301) } },
    { bookmarks: { 1: true } },
    { bookmarks: { constructor: '' } },
    { tasks: [] },
    { tasks: { '1-read': false } },
    { tasks: { '0-write': true } },
    { tasks: { '16-read': true } },
    { tasks: { '5-unknown': true } },
    { tasks: { '2-review': 1 } },
  ])
    assert.equal(validClasses(notebook({ ...saved, ...patch })), false, JSON.stringify(patch))
})

test('new offline readers keep independent notes and checks even if both turn pages', () => {
  const left = notebook({ page: 4, bookmarks: { 4: '' }, tasks: { '0-read': true } })
  const right = notebook({
    page: 21,
    start: saved.start,
    bookmarks: { 21: 'Review' },
    tasks: { '1-read': true },
  })
  const merged = mergeNotebook({ log: [] }, left, right)
  assert.ok(validClasses(merged))
  assert.deepEqual(merged.courseBooks.sin123, {
    page: 4,
    start: saved.start,
    bookmarks: { 4: '', 21: 'Review' },
    tasks: { '0-read': true, '1-read': true },
  })
})

test('remote cursor advances when local edits only touch a note and completed tasks', () => {
  const local = notebook({ ...saved, bookmarks: { 141: 'Shorter' }, tasks: {} })
  const remote = notebook({
    ...saved,
    page: 1,
    bookmarks: { ...saved.bookmarks, 3: 'Intro' },
    tasks: { ...saved.tasks, '15-write': true },
  })
  const merged = mergeNotebook(notebook(saved), local, remote)
  assert.deepEqual(merged.courseBooks.sin123, {
    page: 1,
    start: saved.start,
    bookmarks: { 3: 'Intro', 141: 'Shorter' },
    tasks: { '15-write': true },
  })
})

test('incompatible plans and overlapping note edits require an explicit choice', () => {
  const base = notebook(saved)
  const local = notebook({ ...saved, start: '2028-03-01', bookmarks: { 1: 'a' } })
  for (const other of [
    { ...saved, start: '2028-03-02' },
    { ...saved, bookmarks: { 1: 'b' } },
    { ...saved, bookmarks: {} },
    { ...saved, bookmarks: { 141: 'edited during deletion' } },
  ])
    assert.equal(mergeNotebook(base, local, notebook(other)), null)
  assert.equal(mergeNotebook(base, local, { log: [] }), null)
  assert.equal(mergeNotebook(base, local, notebook({ ...saved, page: 0 })), null)
})
