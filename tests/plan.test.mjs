import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { wordKey, levels, nextWords } from '../public/levels.js'
import { recognition, recognitionTwo } from '../public/chars.js'
import { strokes } from '../public/strokes.js'
import { grammar } from '../public/material.js'
import { patterns } from '../public/lessons.js'
import { readings } from '../public/readings.js'
import { readingChecks } from '../public/collection.js'
import { voiceQuestions } from '../public/voices.js'
import {
  createPlan,
  daily,
  preferences,
  setPreferences,
  validPreferences,
  durations,
  focuses,
  state,
  deck,
  record,
  planWords,
} from '../public/study.js'

beforeEach(() =>
  Object.assign(state, {
    preferences: undefined,
    issues: undefined,
    daily: null,
    extra: [],
    saved: [],
    reviews: {},
    log: [],
    totals: {},
  }),
)
test('HSK 2 entries 301–500 stay in syllabus order and all 125 new recognition characters are writable', () => {
  const pairs = nextWords.map((w) => [w.hanzi, w.pinyin])
  assert.equal(
    createHash('sha256').update(JSON.stringify(pairs)).digest('hex'),
    '626bbee8efe908c593a53662c74a1decb40b4af2e42476981a46a2b552a126c5',
  )
  assert.equal(new Set(recognitionTwo).size, 125)
  assert.equal(recognitionTwo.filter((c) => recognition.includes(c)).length, 0)
  for (const c of [...recognitionTwo, ...nextWords.flatMap((w) => [...w.hanzi, ...w.traditional])])
    assert.ok(strokes[c], c)
  assert.ok(patterns.filter((p) => p.course === 'HSK 2').length >= 20)
  assert.ok(grammar.filter((g) => g[0].startsWith('l2-')).length >= 45)
})
test('notes, reviews and bookmarks remain separate even for the same glyph', () => {
  for (const [id, alternative] of [
    ['点', '点~336'],
    ['过', '过~351'],
    ['花', '花~358'],
  ]) {
    const entry = nextWords.find((w) => wordKey(w) === alternative)
    state.extra.push({ ...entry, note: 'Class' })
    record('Words', alternative, true, 'Good')
    state.saved.push(alternative)
    const both = deck().filter((w) => w.hanzi === id)
    assert.deepEqual(both.map(wordKey), [id, alternative])
    assert.equal(both[0].note, undefined)
    assert.equal(both[1].note, 'Class')
    assert.equal(state.reviews['Words|' + id], undefined)
    assert.ok(state.reviews['Words|' + alternative])
  }
})
test('defaults work with old profiles, reject invalid settings and keep ongoing plans until tomorrow', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 14, 9) })
  const original = daily()
  assert.deepEqual(preferences(), { level: 1, minutes: 5, focus: 'Balanced' })
  for (const settings of [
    null,
    {},
    { ...preferences(), level: 0 },
    { ...preferences(), minutes: 2 },
    { ...preferences(), focus: 'toString' },
  ]) {
    assert.equal(validPreferences(settings), false)
    assert.throws(() => setPreferences(settings))
  }
  const second = { minutes: 10, level: 2, focus: 'Listening' }
  setPreferences(second)
  assert.notEqual(daily(), original)
  const active = daily()
  active.index = 2
  active.score = 1
  setPreferences({ level: 1, minutes: 15, focus: 'Grammar' })
  assert.deepEqual(daily().settings, second)
  assert.equal(daily().score, 1)
  assert.equal(daily().index, 2)
  t.mock.timers.tick(86400000)
  assert.equal(daily().index, 0)
  assert.equal(daily().plan.length, 24)
  assert.equal(daily().settings.focus, 'Grammar')
})
test('every level, goal and focus has a complete, non-repeating set of valid exercises even when caught up', () => {
  for (const level of [1, 2])
    for (const caughtUp of [false, true]) {
      for (const w of planWords(level))
        if (caughtUp)
          state.reviews['Words|' + wordKey(w)] = { level: 4, due: Date.now() + 86400000 }
      for (const minutes of durations)
        for (const focus of focuses) {
          const { plan } = createPlan({ level, minutes, focus })
          assert.equal(plan.length, (8 * minutes) / 5)
          assert.equal(new Set(plan.map((row) => row.join('|'))).size, plan.length)
          for (const [kind, id] of plan) {
            if (kind === 'Words') assert.ok(!caughtUp)
            if (['Words', 'Dictation'].includes(kind)) assert.equal(levels[id], level)
            else if (kind === 'Writing')
              assert.ok((level === 2 ? recognitionTwo : recognition).includes(id))
            else if (kind === 'Sentences')
              assert.equal(patterns[id].course === 'HSK 2', level === 2)
            else if (kind === 'Grammar')
              assert.ok(grammar.some((g) => g[0] === id && id.startsWith('l2-') === (level === 2)))
            else if (kind === 'Listening') assert.ok(voiceQuestions.has(id))
            else if (kind === 'Reading')
              assert.ok(
                readings.some((r) => r.course === 'HSK ' + level && readingChecks(r).includes(id)),
              )
            else assert.equal(kind, 'Tones')
          }
        }
    }
})
test('due before saved, future cards excluded and missed skills revisited within the chosen level', () => {
  state.saved = ['点~336', '花~358']
  state.reviews = {
    'Words|点~336': { due: Date.now() + 60000, level: 3 },
    'Words|过~351': { due: Date.now() - 5000, level: 1 },
  }
  const id = grammar.at(-1)[0]
  record('Grammar', id, false)
  record('Writing', '人', false)
  const { plan } = createPlan({ level: 2, focus: 'Grammar', minutes: 5 })
  assert.deepEqual(plan.slice(0, 2), [
    ['Words', '过~351'],
    ['Words', '花~358'],
  ])
  assert.ok(!plan.flat().includes('点~336'))
  assert.deepEqual(plan[3], ['Grammar', id])
  assert.ok(plan.every(([kind]) => ['Grammar', 'Sentences', 'Words'].includes(kind)))
})

test('short balanced plans can revisit a different skill without importing a writing error', () => {
  const id = grammar[0][0]
  record('Grammar', id, false)
  record('Writing', '鱼', false)
  assert.deepEqual(createPlan().plan[5], ['Grammar', id])
  record('Grammar', id, true)
  assert.equal(createPlan().plan[5][0], 'Tones')
})

test('the daily plan can retry a specific grammar exercise, keeping the original lesson separate', () => {
  setPreferences({ level: 2, focus: 'Grammar', minutes: 5 })
  const id = 'l2-experience'
  record('Grammar', id, true)
  record('Grammar', id + '~order', false)
  const { plan } = createPlan({ level: 2, focus: 'Grammar', minutes: 5 })
  assert.deepEqual(
    plan.find(([kind]) => kind === 'Grammar'),
    ['Grammar', id + '~order'],
  )
  assert.ok(state.reviews['Grammar|' + id].level > 0)
  assert.equal(state.reviews['Grammar|' + id + '~order'].level, 0)
})
