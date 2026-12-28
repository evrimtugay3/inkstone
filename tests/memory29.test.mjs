import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  state,
  day,
  reviewFor,
  record,
  remainingNew,
  dueCards,
  reviewedCards,
  cardSchedule,
  retrievability,
  outstanding,
  mistakeInfo,
  skills,
  daily,
} from '../public/study.js'
import { validMemory, moveWord } from '../public/memory.js'
import { mergeNotebook } from '../public/merge.js'
const initial = structuredClone(state)
function reset(s = initial) {
  for (const key of Object.keys(state)) delete state[key]
  Object.assign(state, structuredClone(s))
}
beforeEach(() => reset())
function rate(id, dir, grade) {
  record('Words', id, grade !== 'Again', grade, 8, grade, false, day(), dir)
}
test('pre-2.9 schedules keep their due date and scores without fabricating a retention estimate', () => {
  const old = { level: 4, due: Date.now() - 1000 }
  state.reviews['Words|书'] = old
  assert.equal(reviewFor('书', 'read'), old)
  assert.equal(retrievability(old), null)
  rate('书', 'listen', 'Again')
  assert.equal(reviewFor('书', 'read'), old)
  assert.equal(remainingNew(), 10)
  assert.equal(reviewedCards().length, 2)
  assert.deepEqual(dueCards(), [{ id: '书', direction: 'read', due: old.due }])
  assert.equal(validMemory(state, skills), true)
})
test('FSRS forecasts are deterministic, direction-specific and survive a JSON backup', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 28, 10) })
  const next = cardSchedule(undefined, 'Good')
  rate('学生', 'read', 'Good')
  const read = reviewFor('学生')
  assert.equal(next.due, read.due)
  assert.equal(read.reps, 1)
  assert.ok(retrievability(read, Date.now() + 30 * 86400000) < 0.9)
  rate('学生', 'listen', 'Again')
  assert.equal(remainingNew(), 9)
  const pending = daily()
  t.mock.timers.tick(600001)
  assert.notEqual(daily(), pending)
  assert.deepEqual(daily().plan[0], ['Words', '学生', 'listen'])
  for (let i = 0; i < 8; i++) rate('学生', 'read', 'Hard')
  assert.equal(reviewFor('学生').history.length, 5)
  assert.deepEqual(outstanding(), [['Words', '学生', 'listen']])
  const data = JSON.parse(JSON.stringify(state))
  assert.ok(validMemory(data, skills))
  reset(data)
  assert.equal(reviewFor('学生', 'listen').level, 0)
  rate('学生', 'listen', 'Good')
  assert.equal(outstanding().length, 0)
  assert.equal(reviewFor('学生', 'read').reps, 9)
  data.reviews['Words|学生'].cards.listen.stability = -1
  assert.equal(validMemory(data, skills), false)
})
test('wrong answers outlive the activity window and only a matching first try clears them', () => {
  state.log = [{ kind: 'Grammar', id: 'order', date: day(), right: false }]
  rate('学生', 'listen', 'Again')
  rate('学生', 'listen', 'Again')
  rate('学生', 'read', 'Good')
  record('Writing', '人', false)
  for (let i = 0; i < 3000; i++) record('Tones', 'ma1', true, '1', 1, 'Standard', false)
  assert.equal(state.log.length, 3000)
  assert.equal(mistakeInfo('Words', '学生', 'listen').count, 2)
  assert.deepEqual(outstanding(), [
    ['Words', '学生', 'listen'],
    ['Grammar', 'order'],
  ])
  rate('学生', 'listen', 'Good')
  assert.deepEqual(outstanding(), [['Grammar', 'order']])
})
test('correcting a personal headword carries notes, schedules, decks, history and remaining tasks', () => {
  state.saved = ['学上']
  state.decks = { campus: ['学上'] }
  rate('学上', 'recall', 'Again')
  state.daily = { plan: [['Words', '学上', 'recall']], index: 0 }
  moveWord(state, '学上', '学生子')
  assert.equal(reviewFor('学上', 'recall'), undefined)
  assert.equal(reviewFor('学生子', 'recall').reps, 1)
  assert.equal(state.log[0].id, '学生子')
  assert.equal(mistakeInfo('Words', '学生子', 'recall').count, 1)
  assert.deepEqual(state.saved, state.decks.campus)
  assert.deepEqual(state.daily.plan, [['Words', '学生子', 'recall']])
  moveWord(state, '学生子', null)
  assert.deepEqual(outstanding(), [])
  assert.equal(reviewedCards().length, 0)
})
test('independent notebook edits merge and conflicting grades, changed notes or missing ancestors do not', () => {
  const start = structuredClone(initial)
  const a = { ...start, saved: ['字'], extra: [{ hanzi: '甲', note: 'x' }] }
  const b = { ...start, saved: ['词'], extra: [{ hanzi: '乙', note: 'y' }] }
  assert.deepEqual(mergeNotebook(start, a, b).saved, ['字', '词'])
  assert.equal(mergeNotebook(start, a, b).extra.length, 2)
  assert.equal(mergeNotebook(start, a, { ...b, extra: [{ hanzi: '甲', note: 'y' }] }), null)
  assert.equal(mergeNotebook(null, a, b), null)
  rate('我', 'recall', 'Good')
  const base = structuredClone(state)
  rate('我', 'recall', 'Again')
  const left = structuredClone(state)
  reset(base)
  rate('学生', 'listen', 'Good')
  const mixed = mergeNotebook(base, left, state)
  assert.equal(mixed.log.length, 3)
  assert.equal(mixed.totals[day()].attempts, 3)
  assert.equal(Object.keys(mixed.issues).length, 1)
  assert.ok(validMemory(mixed, skills))
  rate('我', 'recall', 'Hard')
  assert.equal(mergeNotebook(base, left, state), null)
})

test('active users can merge independent practice when the 3000-row log rolls over', () => {
  for (let i = 0; i < 3000; i++) record('Tones', 'ma1', true, '1', 1, 'Standard', false)
  const base = structuredClone(state)
  rate('我', 'recall', 'Good')
  const left = structuredClone(state)
  reset(base)
  rate('学生', 'listen', 'Again')
  const merged = mergeNotebook(base, left, state)
  assert.equal(merged.log.length, 3000)
  assert.equal(merged.totals[day()].attempts, 3002)
  assert.equal(Object.keys(merged.issues).length, 1)
  assert.equal(merged.reviews['Words|学生'].cards.listen.level, 0)
  state.log[120].right = false
  assert.equal(mergeNotebook(base, left, state), null)
})
