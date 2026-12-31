import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { dailyStudy, studyAgenda, masteryRows, examCountdown } from '../public/study-dashboard.js'
import { lessons, lessonLabel } from '../public/sin107.js'
import { units, characterIndex } from '../public/sin123.js'
import { courseFolders, syntaxKeys, writingKey } from '../public/course-folders.js'
import { courseWords } from '../public/course-words.js'
import { catalog } from '../public/glossary.js'
import { wordKey } from '../public/levels.js'
import { play } from '../public/audio.js'
import { matchesSentence } from '../public/syntax-lab.js'
import { bookTitle, unitLabel } from '../public/textbook.js'

const date = '2027-01-01'
const base = {
  course: 'SIN 107',
  title: 'Midterm',
  start: '2026-12-24',
  date,
  units: [1, 2],
  folders: [],
}
const early = { ...base, time: '09:30' }
const late = { ...base, course: 'SIN 123', title: 'Final', time: '14:20' }
const book = { sin107: { start: date } }
const plan = (exams, time, books = book, context) =>
  dailyStudy(books, date, studyAgenda(books, exams, date, context), masteryRows(books, date), time)

test('Today and dashboard share the next eligible slot, including on a two-exam day', () => {
  const exams = { late, early }
  const m = plan(exams, '09:29')
  assert.equal(m.next, m.featured)
  assert.equal(m.featured.examId, 'early')
  assert.equal(m.featured.href, '#notebook/classes/exam/early/' + date)
  assert.equal(plan(exams, '09:30').featured.examId, 'late')
  assert.equal(plan(exams, '14:20').featured.kind, 'task')
  assert.equal(plan({ late: { ...late, time: '' } }, '21:30').featured.examId, 'late')
  assert.equal(plan({}, '07:00', {}).featured, undefined)
  assert.equal(plan({ early: { ...early, date: '2027-02-01' } }, '07:00', {}).featured, undefined)
  assert.equal(examCountdown(early, '2026-12-30'), 'In 2 days · 09:30')
  assert.equal(examCountdown(early, '2026-12-31'), 'Tomorrow · 09:30')
  assert.equal(examCountdown(late, date), 'Today · 14:20')
})
test('timer, matching draft and completed prep are respected in priority order', () => {
  const exams = { early, late }
  const session = { mode: 'exam', units: [1], exam: 'early', answers: [], chars: '人' }
  const books = { sin107: { session } }
  assert.equal(plan(exams, '08:00', books).featured.kind, 'session')
  assert.equal(plan(exams, '08:00', books).featured.exam.time, '09:30')
  assert.equal(plan(exams, '10:00', books).featured.examId, 'late')
  books.sin107.session.exam = 'other'
  assert.equal(plan(exams, '08:00', books).featured.examId, 'early')
  books.sin107.simulator = { answers: [1, -1] }
  assert.equal(plan(exams, '08:00', books).featured.kind, 'timer')
  const events = studyAgenda({}, exams, date)
  events.find((e) => e.examId === 'early' && e.date === date).done = true
  assert.equal(dailyStudy({}, date, events, masteryRows({}), '08:00').featured.examId, 'late')
})
test('folder-only exams can take priority and fall back after real word practice', () => {
  const exams = { custom: { ...early, units: undefined, course: 'SIN 113' } }
  const context = {
    folders: { a: { course: 'SIN 113', words: ['你'] } },
    notebook: { reviews: {}, log: [] },
  }
  assert.equal(plan(exams, '07:30', book, context).featured.href, '#notebook/classes/exam/custom')
  context.notebook.log.push({ kind: 'Words', date, id: '你', right: true })
  assert.equal(plan(exams, '07:30', book, context).featured.kind, 'task')
})
test('textbook imports and legacy lists use distinct meanings without mutating custom work', () => {
  const lesson = lessons[28]
  const initial = {
    course: 'SIN 107',
    unit: lessonLabel(lesson.key),
    book: 'HSK Standard Course 2',
    title: 'My notes',
    notes: 'keep these',
    words: lesson.words.map((w) => w[0]),
  }
  const custom = { ...initial, words: ['过'] }
  const u = units.find((u) => u.chars.includes('只'))
  const old = { course: 'SIN 123', unit: unitLabel(u.id), book: bookTitle, words: [...u.chars] }
  const repaired = courseFolders({ a: initial, b: custom, c: old })
  assert.ok(repaired.a.words.includes('过~351'))
  assert.equal(repaired.a.notes, initial.notes)
  assert.equal(repaired.b, custom)
  assert.ok(initial.words.includes('过'))
  assert.ok(repaired.c.words.includes('只~only'))
  assert.equal(courseFolders(repaired), repaired)
  assert.equal(writingKey('地'), '地~ground')
  assert.equal(writingKey('种'), '种~kind')
  assert.ok(matchesSentence(1, 4, '对不起！——不要紧。'))
})
test('all split readings and lesson senses have their own cards and the right local clips', async (t) => {
  let file
  const original = globalThis.Audio
  t.after(() => {
    if (original) globalThis.Audio = original
    else delete globalThis.Audio
  })
  globalThis.Audio = class {
    constructor(url) {
      file = url
    }
    async play() {
      this.onended()
    }
  }
  const lookup = new Map(catalog.map((w) => [wordKey(w), w]))
  const keys = new Set(lessons.flatMap(syntaxKeys))
  for (const u of units)
    for (const h of u.chars) {
      const key = writingKey(h)
      keys.add(key)
      if (lookup.has(key)) assert.equal(lookup.get(key).pinyin, characterIndex[h][0], h)
    }
  for (const word of courseWords) {
    assert.ok(keys.has(word.entryKey), word.entryKey)
    assert.equal(lookup.get(word.entryKey).english, word.english)
    assert.ok(await play(word.entryKey))
    assert.ok(statSync(new URL(file)).size > 0)
  }
  for (const [key, clip] of [
    ['过~351', '8fc7-neutral'],
    ['只~only', '53ea-only'],
    ['种~kind', 'zhong3'],
    ['地~ground', '7b2c'],
  ]) {
    await play(key)
    assert.ok(file.endsWith('/' + clip + '.mp3'), file)
  }
})
