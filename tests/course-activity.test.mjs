import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recentRounds, validCourseBooks } from '../public/classes.js'
import { courseDays, finishActivity, saveChoice } from '../public/course-activity.js'
import { studyWeek } from '../public/home.js'
import { comparePeriods, skillTrends } from '../public/learning.js'
import { mergeNotebook } from '../public/merge.js'
import { material107, questions107 } from '../public/sin107.js'
import { gradeFinal, startFinal } from '../public/syntax-final.js'
import { gradeLab, labAttempt } from '../public/syntax-lab.js'
import {
  activityTotals,
  answerSeconds,
  outstanding,
  record,
  skills,
  state,
} from '../public/study.js'

const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const today = '2027-01-01'
const yesterday = '2026-12-31'
const draft = { id: id(1), mode: 'workbook', units: [1], chars: '人你', seed: 1, answers: [] }
const round = { mode: 'review', units: [1], chars: '人你', date: today, correct: 1, wrong: '你' }
const reload = (book) => JSON.parse(JSON.stringify(book))
const notebook = (sin107) => ({ courseBooks: { sin107 }, log: [] })
const entry = (book, date = today) => courseDays({ sin107: book })[date]?.['SIN 107']
const translate = 'translate-1-0'
const builder = 'builder-1-1'

test('both courses credit practice, review and exam answers immediately across midnight', () => {
  for (const course of ['sin107', 'sin123']) {
    const chars = course === 'sin107' ? material107([1]).slice(0, 2).join('') : draft.chars
    for (const mode of ['workbook', 'review', 'exam']) {
      const session = { ...draft, mode, chars }
      const first = saveChoice({ session }, session, 0, 1, true, yesterday, 7)
      const saved = reload(first)
      assert.ok(validCourseBooks({ [course]: saved }))
      assert.deepEqual(saveChoice(saved, saved.session, 0, 1, true, yesterday, 7), {})
      const answer = saveChoice(saved, saved.session, 1, 0, false, today, 5)
      const result = { ...round, mode, chars, wrong: chars[1] }
      const activity = finishActivity(answer, draft.id, result)
      assert.deepEqual(activity, answer.activity)
      const finished = { activity, rounds: { [draft.id]: result } }
      assert.ok(validCourseBooks({ [course]: finished }))
      const name = course === 'sin107' ? 'SIN 107' : 'SIN 123'
      assert.deepEqual(courseDays({ [course]: reload(finished) }), {
        [yesterday]: { [name]: [1, 1, 7] },
        [today]: { [name]: [1, 0, 5] },
      })
      // Discarding the draft leaves credit for a grade already shown.
      assert.deepEqual(courseDays({ [course]: { activity: saved.activity } }), {
        [yesterday]: { [name]: [1, 1, 7] },
      })
    }
  }
})

test('mock edits stay ungraded until submission, which records the final choices only once', () => {
  const session = { ...draft, mode: 'mock' }
  const first = saveChoice({ session }, session, 0, 0, false, yesterday, 4)
  const changed = saveChoice(first, first.session, 0, 1, true, yesterday, 15)
  const book = saveChoice(changed, changed.session, 1, 0, false, today, 7)
  assert.ok(validCourseBooks({ sin123: reload(book) }))
  assert.deepEqual(courseDays({ sin123: book }), {})
  const result = { ...round, mode: 'mock' }
  const activity = finishActivity(book, draft.id, result, book.session.elapsed)
  assert.deepEqual(courseDays({ sin123: { activity } }), { [today]: { 'SIN 123': [2, 1, 11] } })
  assert.deepEqual(finishActivity({ activity }, draft.id, result, 11), activity)
})

test('a timed final counts actual answers and elapsed time while a blank timer earns no streak', () => {
  const simulator = startFinal({ id: id(2), units: [1], seed: 2, count: 10, duration: 1200 }, 0)
  const result = () => gradeFinal(simulator, today, simulator.deadline)
  const blank = finishActivity({}, simulator.id, result())
  assert.deepEqual(courseDays({ sin107: { activity: blank } }), {})
  const [a, b] = questions107([...simulator.chars], simulator.seed)
  simulator.answers[0] = a.choices.indexOf(a.answer)
  simulator.answers[1] = (b.choices.indexOf(b.answer) + 1) % b.choices.length
  const scored = result()
  assert.equal(scored.wrong.length, 9)
  const legacy = { rounds: { [simulator.id]: scored } }
  const book = { ...legacy, activity: finishActivity({ simulator }, simulator.id, scored) }
  assert.ok(validCourseBooks({ sin107: book }))
  assert.deepEqual(entry(legacy), [2, 1, 1200])
  assert.deepEqual(entry(book), entry(legacy))
  assert.deepEqual(finishActivity(book, simulator.id, scored), book.activity)
})

test('lab grades preserve the last dated legacy answer, exclude guided work and restore only the current miss', () => {
  const previous = { hits: 7, misses: 3, streak: 2, last: yesterday }
  const book = { lab: { [translate]: previous } }
  const attempt = (book, key, right, guided = false) =>
    labAttempt(book, id(7), key, right, guided, today, 8)
  assert.equal(attempt(book, translate, false, true), null)
  assert.deepEqual(entry(book, yesterday), [1, 1, 0])
  const start = attempt(book, builder, true)
  assert.equal(start.exclude(start.patch), null)
  const missed = attempt(start.patch, translate, false)
  assert.deepEqual(entry(missed.patch), [2, 1, 16])
  assert.equal(missed.patch.lab[translate].misses, 4)
  assert.equal(missed.exclude(attempt(missed.patch, translate, true).patch), null)
  const other = labAttempt(missed.patch, id(8), 'builder-2-0', false, false, today, 4)
  assert.equal(other.exclude(other.patch), null)
  const restored = missed.exclude(reload(other.patch))
  assert.ok(validCourseBooks({ sin107: restored }))
  assert.deepEqual(restored.lab[translate], previous)
  assert.deepEqual(entry(restored, yesterday), [1, 1, 0])
  assert.deepEqual(entry(restored), [2, 1, 12])
  assert.equal(missed.exclude(restored), null)
  const only = attempt({}, translate, false)
  assert.deepEqual(only.exclude(only.patch), { lab: {}, activity: {} })
})

test('sync unions sessions by ID, counts a shared backfill once and refuses conflicting grades', () => {
  const base = { lab: { [translate]: { hits: 0, misses: 3, last: yesterday, streak: 0 } } }
  const attempt = (n, key, right = true) =>
    notebook(labAttempt(base, id(n), key, right, false, today, 3).patch)
  const left = attempt(1, builder)
  const right = attempt(2, translate)
  const merged = mergeNotebook(notebook(base), left, right)
  assert.deepEqual(entry(merged.courseBooks.sin107), [2, 2, 6])
  assert.deepEqual(entry(merged.courseBooks.sin107, yesterday), [1, 0, 0])
  const replay = mergeNotebook(notebook(base), left, reload(left))
  assert.deepEqual(entry(replay.courseBooks.sin107), [1, 1, 3])
  assert.equal(mergeNotebook(notebook(base), left, attempt(1, builder, false)), null)
})

test('an older device regrading a lab prompt preserves the shared history in either sync order', () => {
  const base = {
    lab: {
      [translate]: gradeLab(undefined, true, false, yesterday),
      [builder]: gradeLab(undefined, false, false, yesterday),
    },
  }
  const modern = labAttempt(base, id(7), 'builder-2-0', true, false, today, 6).patch
  const offline = {
    lab: {
      ...base.lab,
      [translate]: gradeLab(base.lab[translate], false, false, today),
      'translate-2-0': gradeLab(undefined, true, false, today),
    },
  }
  for (const [left, right] of [
    [modern, offline],
    [offline, modern],
  ]) {
    const merged = mergeNotebook(notebook(base), notebook(left), notebook(right))
    assert.ok(validCourseBooks(merged.courseBooks))
    assert.deepEqual(courseDays(merged.courseBooks), {
      [yesterday]: { 'SIN 107': [2, 1, 0] },
      [today]: { 'SIN 107': [3, 2, 6] },
    })
    const replay = mergeNotebook(notebook(base), merged, notebook(offline))
    assert.deepEqual(courseDays(replay.courseBooks), courseDays(merged.courseBooks))
  }
  assert.deepEqual(entry(modern, yesterday), [2, 1, 0])
  assert.deepEqual(entry(modern), [1, 1, 6])
})

test('same-day legacy retries add only the final dated grade to the snapshot', () => {
  const first = gradeLab(undefined, false, false, today)
  const retry = gradeLab(first, true, false, today)
  const base = { lab: { [translate]: first } }
  const modern = labAttempt(base, id(8), builder, true, false, today, 4).patch
  const offline = { lab: { [translate]: gradeLab(retry, false, false, today) } }
  const merged = mergeNotebook(notebook(base), notebook(offline), notebook(modern))
  assert.deepEqual(entry(merged.courseBooks.sin107), [3, 1, 4])
  assert.deepEqual(merged.courseBooks.sin107.lab[translate], offline.lab[translate])
})

test('legacy rounds survive the 120-round cap and only untracked draft answers are added on finish', () => {
  const rounds = Object.fromEntries(Array.from({ length: 120 }, (_, i) => [id(i), round]))
  const book = { rounds, session: { ...draft, id: undefined, answers: [1] } }
  const history = courseDays({ sin123: book })
  assert.deepEqual(history[today]['SIN 123'], [240, 120, 0])
  assert.equal(book.activity, undefined)
  const progress = saveChoice(book, book.session, 1, 0, false, today, 5)
  const key = progress.session.id
  const next = {
    rounds: recentRounds({ ...rounds, [key]: round }),
    activity: finishActivity(progress, key, round),
  }
  assert.ok(validCourseBooks({ sin123: next }))
  assert.equal(Object.keys(next.rounds).length, 120)
  assert.deepEqual(courseDays({ sin123: reload(next) })[today]['SIN 123'], [242, 121, 5])
  const data = (sin123) => ({ log: [], courseBooks: { sin123 } })
  const offline = { rounds: recentRounds({ ...rounds, [id(121)]: round }) }
  const merged = mergeNotebook(data({ rounds }), data(offline), data(next))
  assert.ok(validCourseBooks(merged.courseBooks))
  assert.equal(Object.keys(merged.courseBooks.sin123.rounds).length, 120)
  assert.deepEqual(courseDays(merged.courseBooks)[today]['SIN 123'], [244, 122, 5])
})

test('Today, reports and Skills include courses without altering HSK totals, scheduling or mistakes', () => {
  const lab = labAttempt({}, id(5), builder, false, false, yesterday, answerSeconds(501)).patch
  state.courseBooks = { sin107: lab, sin123: { rounds: { [id(8)]: round } } }
  state.readingDays = { [today]: { story: 10000 } }
  const before = reload(state)
  assert.equal(studyWeek(today, activityTotals()).streak, 2)
  assert.deepEqual(activityTotals()[today], { attempts: 2, right: 1, seconds: 0 })
  assert.deepEqual(outstanding(), [])
  assert.deepEqual(state, before)
  record('Words', '人', true, '', 5, 'Standard', false, today)
  const totals = activityTotals()
  assert.deepEqual(state.totals, { [today]: { attempts: 1, right: 1, seconds: 5 } })
  assert.deepEqual(Object.keys(state.reviews), ['Words|人'])
  assert.equal(state.log.length, 1)
  assert.deepEqual(activityTotals(), totals)
  const periods = comparePeriods(today, 7, totals, state.readingDays)
  assert.equal(periods.current.active, 2)
  assert.equal(periods.current.attempts, 4)
  assert.equal(periods.current.accuracy, 50)
  assert.equal(periods.current.seconds, 315)
  const trends = skillTrends(state, periods, [...skills, 'SIN 107', 'SIN 123'])
  assert.equal(trends.limited, false)
  const attempts = (kind) => trends.rows.find((row) => row.kind === kind).now.attempts
  assert.equal(attempts('Words'), 1)
  assert.equal(attempts('Writing'), 0)
  assert.equal(attempts('SIN 107'), 1)
  assert.equal(attempts('SIN 123'), 2)
})

test('activity, session IDs and pending mock time are validated on backup import', () => {
  const valid = (activity) => validCourseBooks({ sin123: { activity } })
  assert.ok(valid(undefined))
  assert.ok(valid({ [id(1)]: { [today]: [1, 0, 15] } }))
  for (const invalid of [null, [], { unknown: {} }, { [id(1)]: { '2026-02-29': [1, 0, 1] } }])
    assert.equal(valid(invalid), false)
  for (const row of [
    null,
    [],
    [0, 0, 0],
    [1, 2, 0],
    [2, -1, 0],
    [1, 0, 1801],
    [1, 0, 1.5],
    [1, 1, 2, 3],
  ])
    assert.equal(valid({ [id(1)]: { [today]: row } }), false)
  for (const patch of [{ id: 'bad' }, { elapsed: 0 }, { mode: 'mock', answers: [1], elapsed: 301 }])
    assert.equal(validCourseBooks({ sin123: { session: { ...draft, ...patch } } }), false)
  for (const activity of [{}, { [id(1)]: { [today]: [2, 2, 0] } }])
    assert.equal(validCourseBooks({ sin123: { activity, rounds: { [id(1)]: round } } }), false)
})
