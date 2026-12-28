import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { masteryView, masteryPlan } from '../public/mastery.js'
import { state, deck, record, day } from '../public/study.js'
import { gradeCard } from '../public/memory.js'
import { wordKey } from '../public/levels.js'

const now = new Date(2026, 11, 28, 10).getTime()
const old = now - 60 * 86400000
const initial = structuredClone(state)
beforeEach(() => {
  for (const key of Object.keys(state)) delete state[key]
  Object.assign(state, structuredClone(initial))
})

function rate(id, direction, grade, time = now) {
  const key = 'Words|' + id
  state.reviews[key] = gradeCard(state.reviews[key], direction, grade, day(new Date(time)), time)
}

test('new words, HSK sets, topics and personal edits count each key once', () => {
  assert.deepEqual(masteryView(now, { set: '1' }).counts, {
    all: 300,
    studied: 0,
    mastered: 0,
    risk: 0,
    forgotten: 0,
    new: 300,
  })
  assert.equal(masteryView(now, { set: '2' }).counts.all, 200)
  const word = deck().find((w) => wordKey(w) === '学生')
  const custom = { hanzi: '砂轮', pinyin: 'shālún', english: 'grinding wheel', topic: 'Class' }
  state.extra = [custom, { ...word, english: 'graduate pupil' }]
  state.saved = ['学生', custom.hanzi, 'deleted']
  state.reviews['Words|deleted'] = { level: 5, due: now }
  state.reviews['Dictation|学生'] = { level: 5, due: now }
  assert.equal(masteryView(now, { set: '1' }).counts.all, 300)
  assert.equal(masteryView(now, { set: 'mine' }).counts.all, 2)
  assert.equal(masteryView(now, { set: 'saved' }).counts.new, 2)
  const { rows } = masteryView(now, {
    set: 'mine',
    category: 'new',
    topic: 'Class',
    query: 'sha lun',
  })
  assert.deepEqual(masteryPlan(rows), [['Words', '砂轮', 'read']])
  assert.deepEqual(masteryPlan(masteryView(now, { query: 'graduate pupil', set: '1' }).rows), [
    ['Words', '学生', 'read'],
  ])
})

test('separate senses share neither success nor schedules, including legacy reviews', () => {
  state.saved = ['花', '花~358']
  state.reviews['Words|花'] = { level: 4, due: old }
  rate('花~358', 'spell', 'Again')
  const { counts, rows } = masteryView(now, { set: 'saved' })
  assert.deepEqual(counts, { all: 2, studied: 2, mastered: 1, forgotten: 0, risk: 0, new: 0 })
  assert.equal(rows.find((w) => w.id === '花').focus.recall, null)
  assert.deepEqual(masteryPlan(rows), [
    ['Words', '花', 'read'],
    ['Words', '花~358', 'spell'],
  ])
  assert.deepEqual(masteryPlan(masteryView(now, { category: 'mastered' }).rows), [
    ['Words', '花', 'read'],
  ])
})

test('a first miss cannot make a word forgotten, even if another direction has succeeded', () => {
  rate('学生', 'read', 'Easy')
  rate('学生', 'read', 'Easy')
  assert.equal(masteryView(now).counts.mastered, 1)
  rate('学生', 'listen', 'Again')
  assert.equal(masteryView(now).counts.mastered, 0)
  assert.equal(masteryView(now).counts.forgotten, 0)
  rate('学生', 'listen', 'Good')
  rate('学生', 'listen', 'Again')
  rate('学生', 'read', 'Good')
  const { counts, rows } = masteryView(now, { category: 'forgotten' })
  assert.equal(counts.studied, 1)
  assert.equal(counts.forgotten, 1)
  assert.deepEqual(masteryPlan(rows), [['Words', '学生', 'listen']])
  rate('学生', 'listen', 'Hard')
  assert.equal(masteryView(now).counts.forgotten, 0)
})

test('an FSRS lapse remains visible after five newer misses and log rollover', () => {
  rate('学生', 'recall', 'Good', old)
  for (let i = 0; i < 7; i++) rate('学生', 'recall', 'Again')
  const { rows } = masteryView(now, { category: 'forgotten' })
  assert.equal(rows.length, 1)
  assert.ok(rows[0].focus.review.history.every((h) => h.grade === 'Again'))
  assert.deepEqual(masteryPlan(rows), [['Words', '学生', 'recall']])
})

test('risk and forgotten practice target the right direction on a single shared word', () => {
  rate('学生', 'read', 'Good', old)
  rate('学生', 'spell', 'Good', old)
  rate('学生', 'identify', 'Good', now)
  rate('学生', 'identify', 'Again', now)
  const snapshot = structuredClone(state)
  const { rows, counts } = masteryView(now, { category: 'risk' })
  assert.equal(counts.risk, 1)
  assert.equal(counts.forgotten, 1)
  assert.deepEqual(masteryPlan(rows), [['Words', '学生', 'read']])
  assert.deepEqual(masteryPlan(masteryView(now, { category: 'forgotten' }).rows), [
    ['Words', '学生', 'identify'],
  ])
  assert.deepEqual(state, snapshot)
  state.reviews['Words|学生'].cards.read.due = now + 1
  assert.deepEqual(masteryPlan(masteryView(now, { category: 'risk' }).rows), [
    ['Words', '学生', 'spell'],
  ])
  state.reviews['Words|学生'].cards.spell.due = now + 1
  assert.equal(masteryView(now).counts.risk, 0)
})

test('unavailable recordings never launch unplayable cards', () => {
  state.extra = [{ hanzi: '砂轮', pinyin: 'shālún', english: 'grinding wheel', topic: 'Class' }]
  rate('砂轮', 'listen', 'Good', old)
  const { rows, counts } = masteryView(now, { set: 'mine' })
  assert.equal(counts.risk, 0)
  assert.equal(counts.studied, 1)
  assert.deepEqual(masteryPlan(rows), [])
  rate('砂轮', 'identify', 'Good')
  assert.deepEqual(masteryPlan(masteryView(now, { set: 'mine' }).rows), [
    ['Words', '砂轮', 'identify'],
  ])
})

test('a matching success in the retained log still counts when rating history rolls over', () => {
  record('Words', '学生', true, 'Hard', 3, 'Hard', false, day(), 'recall')
  for (let i = 0; i < 6; i++)
    record('Words', '学生', false, 'Again', 3, 'Again', false, day(), 'recall')
  assert.equal(masteryView().counts.forgotten, 1)
  assert.equal(masteryView(Date.now(), { category: 'forgotten', query: 'xuesheng' }).rows.length, 1)
})

test('a mastered word can need a review without losing its course status', () => {
  rate('学生', 'identify', 'Easy', old)
  rate('学生', 'identify', 'Easy', old + 86400000)
  const { rows, counts } = masteryView(now, { category: 'mastered' })
  assert.equal(counts.mastered, 1)
  assert.equal(counts.risk, 1)
  assert.equal(counts.forgotten, 0)
  assert.deepEqual(masteryPlan(rows), [['Words', '学生', 'identify']])
  assert.deepEqual(masteryPlan(masteryView(now, { category: 'risk' }).rows), masteryPlan(rows))
})
