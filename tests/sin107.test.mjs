import test from 'node:test'
import assert from 'node:assert/strict'
import { validClasses, validCourseBooks } from '../public/classes.js'
import { mergeNotebook } from '../public/merge.js'
import { gradeReview } from '../public/sin-study.js'
import { plusDays } from '../public/textbook.js'
import {
  bridge,
  choiceCount107,
  label107,
  lessonAt,
  lessonLabel,
  lessons,
  material107,
  mock107,
  page107,
  printed107,
  questions107,
  related,
  scope107,
  slots107,
  steps107,
  unit107,
  weeks107,
} from '../public/sin107.js'

const ids = Array.from({ length: 30 }, (_, i) => i + 1)
const date = '2028-03-01'
const examId = '00000000-0000-4000-8000-000000000001'
const roundId = '00000000-0000-4000-8000-000000000002'
const exam = {
  course: 'SIN 107',
  title: 'Syntax',
  kind: 'Midterm',
  date,
  start: '2028-01-01',
  time: '09:30',
  folders: [],
  units: [2, 15, 16, 29],
}
const notebook = (sin107) => ({ log: [], courseBooks: { sin107 } })

test('SIN 107 keeps the same lesson number and scan page distinct in each book', () => {
  assert.deepEqual(
    lessons.map((u) => u.key),
    ids,
  )
  for (const level of [1, 2]) {
    const chapters = lessons.filter((u) => u.level === level)
    assert.deepEqual(
      chapters.map((u) => u.id),
      ids.slice(0, 15),
    )
    for (const [i, u] of chapters.entries()) {
      assert.equal(u.key, i + 1 + (level - 1) * 15)
      for (let page = u.start; page <= u.end; page++) {
        assert.equal(lessonAt(level, page)?.key, u.key)
        assert.ok(label107(level, page).includes(u.title))
      }
    }
    assert.equal(page107(level, 21), '#notebook/classes/sin107/read/' + level + '/21')
    assert.equal(label107(level, 1), 'Cover')
    assert.equal(label107(level, 15), 'Contents')
    assert.equal(lessonAt(level, 20), undefined)
    assert.equal(printed107(level, 20), '')
    assert.equal(printed107(level, 21), level === 1 ? '2' : '1')
    const appendix = level === 1 ? 139 : 141
    assert.equal(lessonAt(level, appendix), undefined)
    assert.equal(label107(level, appendix), 'Vocabulary')
    assert.equal(label107(level, appendix + 8), 'Characters')
    assert.equal(label107(level, appendix + 9), 'Radicals')
    assert.equal(printed107(level, appendix + 9), level === 1 ? '129' : '130')
    assert.equal(printed107(level, appendix + 10), '')
  }
  assert.equal(label107(1, 149), 'Syllables')
  assert.equal(label107(2, 151), 'Back cover')
  assert.equal(lessonLabel(16), 'HSK 2 · L01')
  assert.equal(scope107([14, 15, 16, 17]), 'HSK 1 · L14–15 + HSK 2 · L01–02')
  assert.equal(scope107([1, 3, 30]), 'HSK 1 · 2 lessons + HSK 2 · L15')
})

test('switching to the related lesson and back preserves the study pair', () => {
  for (const u of lessons) {
    const target = related(u)
    assert.notEqual(target.level, u.level)
    assert.equal(related(target).key, u.key)
    assert.ok(bridge(u).trim())
    assert.equal(bridge(target), bridge(u))
  }
})

test('all three schedules preserve progress across pace changes, including leap day', () => {
  const start = '2028-02-28'
  const allSteps = lessons.flatMap(steps107)
  const keys = new Set(allSteps.map((task) => task.id))
  assert.equal(keys.size, 120)
  assert.ok(
    validCourseBooks({ sin107: { tasks: Object.fromEntries([...keys].map((k) => [k, true])) } }),
  )
  for (const u of lessons) {
    const steps = steps107(u)
    assert.deepEqual(
      steps.slice(0, 3).map((t) => t.page),
      [u.start, u.notes, u.exercises],
    )
    assert.ok(steps.every((t) => lessonAt(u.level, t.page)?.key === u.key))
  }
  assert.match(steps107(lessons[1])[1].name, /pinyin/i)
  assert.match(steps107(lessons[1])[2].name, /sound/i)
  for (const pace of ['intensive', 'steady', 'paired']) {
    const weeks = weeks107({ start, pace })
    assert.equal(weeks.length, pace === 'steady' ? 30 : 15)
    const tasks = weeks.flatMap((w) => w.tasks)
    assert.equal(tasks.length, keys.size)
    assert.deepEqual(new Set(tasks.map((t) => t.id)), keys)
    assert.ok(tasks.some((t) => t.date === '2028-02-29'))
    if (pace !== 'paired')
      assert.deepEqual(
        weeks.flatMap((w) => w.lessons),
        lessons,
      )
    for (const [i, w] of weeks.entries()) {
      assert.equal(w.start, plusDays(start, 7 * i))
      assert.equal(w.week, i + 1)
      assert.equal(w.lessons.length, pace === 'steady' ? 1 : 2)
      if (pace === 'paired') assert.deepEqual(w.lessons, [lessons[i], related(lessons[i])])
      for (const u of w.lessons) {
        const work = w.tasks.filter((t) => t.lesson.key === u.key)
        assert.deepEqual(
          work.map((t) => t.id),
          steps107(u).map((t) => t.id),
        )
        assert.ok(
          work.every(
            (t, j) =>
              t.date >= w.start &&
              t.date <= plusDays(w.start, 6) &&
              (!j || t.date >= work[j - 1].date),
          ),
        )
      }
    }
    assert.ok(weeks107({ pace }).every((w) => !w.start && w.tasks.every((t) => !t.date)))
  }
})

test('exam prep covers only selected lessons, with a mock when time allows and a warm-up on exam day', () => {
  assert.deepEqual(slots107({ ...exam, course: 'SIN 123' }), [])
  assert.deepEqual(slots107({ ...exam, units: undefined }), [])
  for (const units of [[30], exam.units, ids]) {
    for (const gap of [0, 1, 2, 3, 7, 13, 14, 90]) {
      const slots = slots107({ ...exam, units, start: plusDays(date, -gap) })
      assert.equal(slots.length, Math.min(gap + 1, 14))
      for (const [i, slot] of slots.entries()) {
        assert.equal(slot.date, plusDays(date, i + 1 - slots.length))
        assert.ok(slot.ids.length && slot.ids.every((id) => units.includes(id)))
        assert.equal(
          slot.kind,
          i === slots.length - 1
            ? 'warmup'
            : gap >= 3 && i === slots.length - 2
              ? 'mock'
              : 'practice',
        )
        if (slot.kind !== 'practice') assert.deepEqual(slot.ids, units)
      }
      if (gap)
        assert.deepEqual(
          new Set(slots.filter((s) => s.kind === 'practice').flatMap((s) => s.ids)),
          new Set(units),
        )
    }
  }
})

test('all workbook cards restore the same prompts, correct choices and references from a saved seed', () => {
  const pool = material107(ids)
  const sentences = material107(ids, 'sentences')
  const words = material107(ids, 'words')
  assert.equal(
    sentences.length,
    lessons.reduce((sum, u) => sum + u.items.length, 0),
  )
  assert.equal(
    words.length,
    lessons.reduce((sum, u) => sum + u.words.length, 0),
  )
  assert.equal(sentences.length + words.length, pool.length)
  assert.deepEqual(new Set([...sentences, ...words]), new Set(pool))
  assert.equal(new Set(pool).size, pool.length)
  assert.deepEqual(new Set(pool), new Set(unit107.keys()))
  assert.equal(pool.join('').length, pool.length)
  for (const seed of [0, 1, 2147483647]) {
    const all = questions107(pool, seed)
    assert.deepEqual(all, questions107([...pool.join('')], seed))
    for (const [i, q] of all.entries()) {
      const u = lessons[q.unit - 1]
      assert.equal(q.char, pool[i])
      assert.equal(unit107.get(q.char), u.key)
      assert.equal(lessonAt(u.level, q.page)?.key, u.key)
      assert.equal(choiceCount107(q.char), q.choices.length)
      assert.equal(new Set(q.choices).size, q.choices.length)
      assert.ok(q.choices.includes(q.answer))
      if (sentences.includes(q.char)) {
        const item = u.items.find(([cue]) => cue === q.cue)
        assert.equal(q.answer, item[2])
        assert.equal(q.prompt, item[1])
        assert.ok(q.explain.includes(q.cue.replace('□', q.answer)))
        assert.equal(q.choices.length, 3)
      } else {
        assert.ok(
          u.words.some(
            ([zh, py, en]) =>
              q.explain.includes(py) &&
              ((q.cue === zh && q.answer === en) || (q.cue === en && q.answer === zh)),
          ),
        )
        assert.equal(q.choices.length, 4)
      }
    }
  }
})

test('mock exams are repeatable and cover as many selected lessons as the question limit permits', () => {
  for (const units of [[1], [30], exam.units, ids.slice(0, 20), ids]) {
    for (const seed of [0, 51, 2147483647]) {
      const mock = mock107(units, seed)
      assert.deepEqual(mock, mock107(units, seed))
      assert.equal(mock.length, Math.min(20, material107(units).length))
      assert.equal(new Set(mock).size, mock.length)
      assert.ok(mock.every((c) => units.includes(unit107.get(c))))
      assert.equal(new Set(mock.map((c) => unit107.get(c))).size, Math.min(20, units.length))
    }
  }
  assert.notDeepEqual(mock107(ids, 1), mock107(ids, 2))
})

const saved = {
  volume: 2,
  pages: { 1: 149, 2: 151 },
  selected: { 1: 1, 2: 15 },
  pace: 'paired',
  start: '2028-02-29',
  bookmarks: { '1-149': '', '2-151': '字'.repeat(300) },
  tasks: { '1-notes': true, '30-exercises': true },
}
const sentence = material107([15], 'sentences')[0]
const word = material107([16], 'words')[0]
const session = {
  mode: 'exam',
  exam: examId,
  units: [15, 16],
  chars: sentence + word,
  seed: 17,
  answers: [2],
}

test('two volumes and a mixed textbook exam round-trip alongside legacy writing and folder data', () => {
  const folderId = '00000000-0000-4000-8000-000000000003'
  const state = {
    classFolders: {
      [folderId]: {
        course: exam.course,
        title: 'Week one',
        week: '1',
        book: 'HSK 1',
        unit: '2',
        notes: '',
        words: [],
      },
    },
    classExams: {
      [examId]: { ...exam, folders: [folderId] },
      [roundId]: { ...exam, time: '12:00', units: undefined, folders: [folderId] },
    },
    courseBooks: { sin107: { ...saved, session }, sin123: { page: 141, bookmarks: { 141: '' } } },
  }
  const loaded = JSON.parse(JSON.stringify(state))
  assert.ok(validClasses(loaded))
  assert.deepEqual(loaded.courseBooks, state.courseBooks)
  assert.equal(loaded.classExams[roundId].units, undefined)
  assert.deepEqual(loaded.classExams[examId].units, exam.units)
  assert.ok(validClasses({ classExams: { [examId]: { ...exam, units: ids } } }))
  for (const patch of [
    { units: [] },
    { units: [1, 1] },
    { units: [30, 1] },
    { units: [0] },
    { units: [31] },
    { units: ['1'] },
    { units: [1.5] },
    { course: 'SIN 123', units: [16] },
    { course: 'SIN 113', units: [1] },
  ])
    assert.equal(
      validClasses({ classExams: { [examId]: { ...exam, ...patch } } }),
      false,
      JSON.stringify(patch),
    )
})

test('book validation separates PDF bounds, bookmark keys, lesson selections and completion flags', () => {
  for (const pace of ['paired', 'intensive', 'steady'])
    assert.ok(validCourseBooks({ sin107: { ...saved, pace } }))
  for (const patch of [
    { volume: 0 },
    { volume: '1' },
    { volume: 3 },
    { page: 20 },
    { pace: 'custom' },
    { start: '2027-02-29' },
    { pages: null },
    { pages: [] },
    { pages: { 1: 150 } },
    { pages: { 2: 152 } },
    { pages: { 2: 0 } },
    { pages: { 1: 10.5 } },
    { pages: { 3: 21 } },
    { selected: { 1: 0 } },
    { selected: { 2: 16 } },
    { selected: { 2: '1' } },
    { bookmarks: { 1: '' } },
    { bookmarks: { '1-150': '' } },
    { bookmarks: { '2-152': '' } },
    { bookmarks: { '2-01': '' } },
    { bookmarks: { '2-1': '字'.repeat(301) } },
    { tasks: { '0-read': true } },
    { tasks: { '1-write': true } },
    { tasks: { '31-review': true } },
    { tasks: { '1-read': false } },
  ])
    assert.equal(validClasses(notebook({ ...saved, ...patch })), false, JSON.stringify(patch))
  assert.equal(validCourseBooks({ sin123: saved }), false)
})

test('answer indices are checked against each card in both unfinished sessions and completed rounds', () => {
  const mixed = { ...session, answers: [2, 3] }
  assert.ok(validCourseBooks({ sin107: { session: mixed } }))
  assert.equal(validCourseBooks({ sin123: { session } }), false)
  for (const patch of [
    { mode: 'writing' },
    { seed: -1 },
    { seed: 2147483648 },
    { exam: 'invalid' },
    { units: [15] },
    { units: [16, 15] },
    { chars: word + word },
    { chars: '人' },
    { answers: [0, 0, 0] },
    { answers: [3] },
    { answers: [0, 4] },
  ])
    assert.equal(
      validCourseBooks({ sin107: { session: { ...session, ...patch } } }),
      false,
      JSON.stringify(patch),
    )
  const correct = questions107([...session.chars], session.seed).map((q) =>
    q.choices.indexOf(q.answer),
  )
  const round = { ...session, answers: correct, date, wrong: '', correct: 2 }
  const check = (patch) =>
    validCourseBooks({ sin107: { rounds: { [roundId]: { ...round, ...patch } } } })
  assert.ok(check({}))
  for (const patch of [
    { answers: [3, 0] },
    { answers: [0] },
    { wrong: sentence },
    { correct: 1, wrong: '人' },
    { correct: 0, wrong: word + word },
  ])
    assert.equal(check(patch), false, JSON.stringify(patch))
  const hit = gradeReview(undefined, true, date)
  assert.equal(validCourseBooks({ sin107: { review: { 人: hit } } }), false)
  assert.equal(validCourseBooks({ sin123: { review: { [sentence]: hit } } }), false)
})

test('offline edits merge per book and page, preserving an active local reader', () => {
  const base = notebook(saved)
  const local = notebook({
    ...saved,
    volume: 1,
    pages: { 1: 35, 2: 151 },
    selected: { 1: 3, 2: 15 },
    bookmarks: { ...saved.bookmarks, '1-35': 'Study' },
    tasks: { ...saved.tasks, '3-notes': true },
  })
  const remote = notebook({
    ...saved,
    pages: { 1: 45, 2: 57 },
    selected: { 1: 4, 2: 5 },
    pace: 'steady',
    bookmarks: { ...saved.bookmarks, '2-35': 'Revise' },
    tasks: { '30-exercises': true },
  })
  remote.courseBooks.sin123 = { page: 4 }
  const merged = mergeNotebook(base, local, remote)
  assert.ok(validClasses(merged))
  assert.deepEqual(merged.courseBooks.sin123, { page: 4 })
  assert.deepEqual(merged.courseBooks.sin107, {
    ...saved,
    volume: 1,
    pages: { 1: 35, 2: 57 },
    selected: { 1: 3, 2: 5 },
    pace: 'steady',
    bookmarks: { ...saved.bookmarks, '1-35': 'Study', '2-35': 'Revise' },
    tasks: { '30-exercises': true, '3-notes': true },
  })
})

test('concurrent edits to the same plan, note or unfinished round require a choice', () => {
  const base = notebook(saved)
  const local = notebook({
    ...saved,
    pace: 'steady',
    bookmarks: { ...saved.bookmarks, '1-149': 'Local' },
    session,
  })
  for (const patch of [
    { pace: 'intensive' },
    { bookmarks: { ...saved.bookmarks, '1-149': 'Remote' } },
    { session: { ...session, seed: 29 } },
    { pages: { 1: 150 } },
  ])
    assert.equal(mergeNotebook(base, local, notebook({ ...saved, ...patch })), null)
})

test('two devices reviewing the same card retain both attempts, with no duplicate on resync', () => {
  const attempt = (id, right) => {
    const round = {
      mode: 'review',
      date,
      chars: word,
      units: [16],
      correct: Number(right),
      wrong: right ? '' : word,
    }
    return notebook({
      review: { [word]: gradeReview(undefined, right, date) },
      rounds: { [id]: round },
    })
  }
  const base = notebook({})
  const local = attempt(examId, true)
  const remote = attempt(roundId, false)
  const merged = mergeNotebook(base, local, remote)
  assert.ok(validClasses(merged))
  assert.deepEqual(merged.courseBooks.sin107.review[word], {
    hits: 1,
    misses: 1,
    streak: 0,
    last: date,
    due: date,
  })
  assert.equal(Object.keys(merged.courseBooks.sin107.rounds).length, 2)
  assert.deepEqual(mergeNotebook(base, local, merged).courseBooks, merged.courseBooks)
})
