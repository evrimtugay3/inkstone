import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { focusSkills } from '../public/adaptive.js'
import {
  createPlan,
  daily,
  day,
  state,
  setPreferences,
  validPreferences,
  remainingNew,
  durations,
  focuses,
  record,
  outstanding,
} from '../public/study.js'
import { voiceQuestions } from '../public/voices.js'
import { readings } from '../public/readings.js'
import { readingChecks } from '../public/collection.js'
import { levels } from '../public/levels.js'
import { hasRecording } from '../public/audio.js'

beforeEach(() => {
  for (const key of Object.keys(state)) delete state[key]
  Object.assign(state, { saved: [], extra: [], reviews: {}, log: [], daily: null })
})

const plan = (focus = 'Balanced', level = 1, options = {}) =>
  createPlan({ focus, level, minutes: 5, ...options }).plan

test('learners hear complete lines and read real passages on both levels', () => {
  for (const level of [1, 2]) {
    const books = readings.filter((r) => r.course === 'HSK ' + level)
    const library = new Set(books.flatMap(readingChecks))
    for (const focus of ['Listening', 'Reading', 'Balanced']) {
      const next = plan(focus, level)
      const heard = next.filter(([kind]) => kind === 'Listening')
      const read = next.filter(([kind]) => kind === 'Reading')
      assert.ok(heard.length >= (focus === 'Listening' ? 3 : 1))
      if (focus !== 'Listening') assert.ok(read.length >= (focus === 'Reading' ? 2 : 1))
      assert.ok(heard.every(([, id]) => voiceQuestions.get(id)?.audio))
      assert.ok(read.every(([, id]) => library.has(id)))
      assert.equal(new Set(read.map(([, id]) => id.split('~')[0])).size, read.length)
      assert.deepEqual(next, plan(focus, level))
    }
  }
  assert.deepEqual(state, { saved: [], extra: [], reviews: {}, log: [], daily: null })
})

test('the limit is shared across graded directions, does not remove due work and leaves all sessions full', () => {
  for (const n of [-1, 1, 500, '10', null, false]) {
    assert.equal(validPreferences({ focus: 'Reading', level: 1, minutes: 5, newLimit: n }), false)
  }
  setPreferences({ focus: 'Reading', level: 1, minutes: 5, newLimit: 3 })
  record('Words', '学生', true, 'Good', 1, 'Good', false, day(), 'read')
  record('Words', '学生', true, 'Good', 1, 'Good', false, day(), 'identify')
  assert.equal(remainingNew(), 2)
  assert.equal(daily().plan.filter(([k]) => k === 'Words').length, 2)
  state.reviews['Words|书'] = { due: 1, level: 3 }
  for (const level of [1, 2])
    for (const minutes of durations)
      for (const focus of focuses) {
        const next = plan(focus, level, { minutes, newLimit: 0 })
        assert.deepEqual(
          next.filter(([k]) => k === 'Words'),
          [['Words', '书']],
        )
        assert.equal(next.length, (minutes * 8) / 5)
        assert.equal(new Set(next.map((row) => row.join('|'))).size, next.length)
      }
})

test('cross-level and personal reviews preserve direction without leaking into dictation', () => {
  state.extra = [{ hanzi: '安卡拉', pinyin: 'Ānkǎlā', english: 'Ankara' }]
  state.reviews = {
    'Words|学生': { level: 0, due: 2, cards: { listen: { due: 2 }, read: { due: 4 } } },
    'Words|安卡拉': { level: 1, due: 1, cards: { recall: { due: 1 } } },
    'Words|爱好': { level: 1, due: 3 },
    'Words|书': { level: 3, due: Date.now() + 86400000 },
  }
  assert.deepEqual(plan('Listening', 2).slice(0, 3), [
    ['Words', '安卡拉', 'recall'],
    ['Words', '学生', 'listen'],
    ['Words', '爱好'],
  ])
  assert.equal(
    plan('Listening', 1, { newLimit: 0 }).some(([, id]) => id === '爱好'),
    false,
  )
  assert.ok(
    plan('Listening', 2, { minutes: 20 })
      .filter(([k]) => k === 'Dictation')
      .every(([, id]) => levels[id] === 2 && hasRecording(id)),
  )
})

test('an old listening or reading error can return even after it leaves the activity log', () => {
  const item = Array.from(voiceQuestions.keys()).at(-1)
  record('Listening', item, false)
  record('Reading', 'lunch~2', false)
  record('Writing', '人', false)
  state.log = []
  assert.equal(outstanding().length, 2)
  assert.ok(plan('Listening').some(([k, id]) => k === 'Listening' && id === item))
  assert.ok(plan('Reading').some(([k, id]) => k === 'Reading' && id === 'lunch~2'))
  record('Reading', 'lunch~2', true)
  assert.equal(
    plan('Reading').some(([, id]) => id === 'lunch~2'),
    false,
  )
})

test('a short history never overrules the plan, and low recent accuracy moves a skill up even after a correction', () => {
  const attempts = [false, false, false, true].map((right) => ({
    kind: 'Dictation',
    id: '水',
    right,
  }))
  assert.equal(focusSkills(attempts.slice(0, 3)).length, 0)
  state.log = attempts
  assert.deepEqual(outstanding(), [])
  assert.deepEqual(focusSkills(state.log), [{ kind: 'Dictation', total: 4, misses: 3 }])
  assert.equal(plan()[5][0], 'Dictation')
  const mixed = plan('Balanced', 1, { minutes: 10 })
  assert.equal(mixed.filter(([k]) => k === 'Dictation').length, 2)
  assert.ok(mixed.some(([k]) => k === 'Listening'))
  assert.ok(mixed.some(([k]) => k === 'Reading'))
  assert.equal(plan('Reading')[3][0], 'Reading')
  state.log.push(
    ...Array.from({ length: 16 }, () => ({ kind: 'Dictation', id: '水', right: true })),
  )
  assert.equal(focusSkills(state.log).length, 0)
})

test('resume keeps the original recording, passage and direction as the rest of the queue changes', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 23, 10) })
  setPreferences({ focus: 'Reading', level: 1, minutes: 5, newLimit: 0 })
  state.reviews['Words|人'] = { level: 0, due: 1, cards: { listen: { due: 1 } } }
  const session = daily()
  session.index = 1
  const frozen = structuredClone(session)
  record('Words', '人', true, 'Good', 1, 'Good', false, day(), 'listen')
  setPreferences({ focus: 'Listening', level: 2, minutes: 10, newLimit: 3 })
  t.mock.timers.tick(120000)
  assert.deepEqual(daily(), frozen)
  t.mock.timers.tick(86400000)
  assert.equal(daily().index, 0)
  assert.equal(daily().settings.level, 2)
  assert.equal(daily().settings.newLimit, 3)
  assert.equal(daily().plan.filter(([k]) => k === 'Listening').length >= 3, true)
})
