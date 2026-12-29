import test from 'node:test'
import assert from 'node:assert/strict'
import {
  compareExams,
  validClasses,
  rescopeExams,
  prepareImport,
  courseOptions,
  fitsNotebook,
} from '../public/classes.js'
import { mergeNotebook } from '../public/merge.js'
import { moveWord } from '../public/memory.js'

const id = '728535ae-4bc8-4968-88eb-7a1de6668b2f'
const id2 = 'ff899f23-f260-4635-a864-ac2d1cbbdae7'
const f = {
  course: 'SIN 107',
  week: '3',
  book: '',
  unit: 'Unit 2',
  notes: '',
  words: ['书'],
  title: 'Reading',
}
const exam = {
  course: f.course,
  title: 'Spring',
  kind: 'Quiz',
  folders: [id],
  date: '2028-02-29',
  start: '2028-02-25',
}
const data = {
  classFolders: { [id]: f },
  classExams: { [id2]: exam },
  extra: [],
  log: [],
  saved: [],
  reviews: {},
}

test('class backups accept old notebooks, verify actual calendar dates, references and course boundaries', () => {
  assert.ok(validClasses({}))
  assert.ok(validClasses(data, new Set(['书'])))
  assert.ok(!validClasses(data, new Set(['人'])))
  for (const patch of [
    { course: ' ' },
    { week: '0' },
    { week: '53' },
    { notes: 'a'.repeat(16001) },
    { title: 3 },
    { words: ['书', '书'] },
    { course: 'other' },
  ]) {
    assert.ok(!validClasses({ ...data, classFolders: { [id]: { ...f, ...patch } } }))
  }
  for (const patch of [
    { date: '2027-02-29' },
    { start: '2028-03-01' },
    { date: '2028-02-30' },
    { folders: [id2] },
    { kind: 'Unknown' },
    { title: '  ' },
  ]) {
    assert.ok(!validClasses({ ...data, classExams: { [id2]: { ...exam, ...patch } } }))
  }
  assert.ok(!validClasses({ classFolders: { constructor: f } }))
  assert.ok(!validClasses({ classExams: null }))
  assert.ok(fitsNotebook(data, { extra: [] }))
  assert.ok(!fitsNotebook(data, { extra: ['汉'.repeat(1450000)] }))
})
test('vocabulary import only creates fresh personal cards, preserves other tags and rejects stale previews', () => {
  const known = new Set(['书', '茶'])
  const row = {
    hanzi: '讲座',
    pinyin: 'jiǎngzuò',
    english: 'lecture',
    example: '',
    translation: '',
    note: 'Tuesday',
  }
  const patch = prepareImport(data, id, ['讲座', '茶'], [row], known)
  assert.deepEqual(patch.classFolders[id].words, ['书', '讲座', '茶'])
  assert.deepEqual(patch.extra, [
    { ...row, course: 'SIN 107', week: '3', topic: 'SIN 107 · Week 3' },
  ])
  assert.deepEqual(data.classFolders[id].words, ['书'])
  assert.throws(() => prepareImport(data, id, ['讲座'], [row], new Set(['讲座'])))
  assert.throws(() => prepareImport(data, id2, ['茶'], [], known))
  assert.throws(() => prepareImport(data, id, ['鱼'], [], known))
  assert.ok(courseOptions({ extra: [{ course: 'Translation' }] }).includes('Translation'))
})
test('renaming and deleting a personal word updates all folder memberships', () => {
  const copy = structuredClone(data)
  copy.classFolders[id2] = { ...f, words: ['茶', '书'] }
  moveWord(copy, '书', '本子')
  assert.deepEqual(copy.classFolders[id].words, ['本子'])
  assert.deepEqual(copy.classFolders[id2].words, ['茶', '本子'])
  moveWord(copy, '本子', null)
  assert.deepEqual(copy.classFolders[id].words, [])
  assert.deepEqual(copy.classFolders[id2].words, ['茶'])
})
test('moving a folder keeps other explicit exam selections, then falls back to the course', () => {
  const list = { [id]: { ...exam, folders: [id, id2] } }
  const next = rescopeExams(list, id, 'SIN 121')
  assert.deepEqual(next[id].folders, [id2])
  assert.deepEqual(rescopeExams(next, id2, null)[id].folders, [])
  assert.deepEqual(rescopeExams(list, id, f.course), list)
})
test('merge handles independent folder changes, rejects intersecting notes and stale exam links', () => {
  const mine = structuredClone(data),
    theirs = structuredClone(data)
  mine.classFolders[id].notes = 'My notes'
  mine.classFolders[id].words.push('茶')
  theirs.classFolders[id].title = 'Lesson 3'
  theirs.classFolders[id].words.push('鱼')
  const merged = mergeNotebook(data, mine, theirs)
  assert.deepEqual(merged.classFolders[id], {
    ...f,
    notes: 'My notes',
    title: 'Lesson 3',
    words: ['书', '茶', '鱼'],
  })
  theirs.classFolders[id].notes = 'Other notes'
  assert.equal(mergeNotebook(data, mine, theirs), null)
  const base = { ...data, classExams: {} }
  assert.equal(mergeNotebook(base, { ...base, classFolders: {} }, data), null)
})

test('exam times accept HH:mm or an omitted value, preserving existing backups', () => {
  const valid = (time) => validClasses({ ...data, classExams: { [id2]: { ...exam, time } } })
  assert.ok(validClasses(data))
  for (const time of ['00:00', '08:05', '12:30', '23:59']) assert.ok(valid(time))
  for (const time of [
    '',
    null,
    false,
    1200,
    ['10:30'],
    '9:00',
    '12:3',
    '12:30:00',
    '24:00',
    '23:60',
    '03:09Z',
    ' 08:00',
    '10:00 ',
  ])
    assert.ok(!valid(time), String(time))
})

test('exams sort by date, time, title and course with untimed entries last within a day', () => {
  const morning = { ...exam, time: '00:00' }
  const evening = { ...exam, time: '23:59' }
  const next = { ...morning, date: '2028-03-01' }
  const sameTime = { ...morning, title: 'Reading' }
  const sameTitle = { ...morning, course: 'SIN 121', folders: [] }
  assert.deepEqual([next, exam, evening, sameTitle, morning, sameTime].sort(compareExams), [
    sameTime,
    morning,
    sameTitle,
    evening,
    exam,
    next,
  ])
})

test('offline creates at the same date and time stay independent through edits and deletion', () => {
  const id3 = '5bbf75e3-2d6e-4f3d-8ed7-aa28113cd008'
  const base = { ...data, classExams: {} }
  const morning = { ...exam, time: '08:00' }
  const other = { ...morning, title: 'Listening' }
  const mine = { ...base, classExams: { [id2]: morning } }
  const theirs = { ...base, classExams: { [id3]: other } }
  const merged = mergeNotebook(base, mine, theirs)
  assert.deepEqual(merged.classExams, { [id2]: morning, [id3]: other })
  assert.ok(validClasses(JSON.parse(JSON.stringify(merged))))
  const edited = structuredClone(merged)
  edited.classExams[id3].time = '14:30'
  const removed = structuredClone(merged)
  delete removed.classExams[id2]
  assert.deepEqual(mergeNotebook(merged, edited, removed).classExams, {
    [id3]: { ...other, time: '14:30' },
  })
  edited.classExams[id3].time = '26:15'
  assert.equal(mergeNotebook(merged, edited, removed), null)
})
