import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { day, deck, record, state } from '../public/study.js'

// Only the event targets are needed to inspect the two faces of a card.
const target = { addEventListener() {}, querySelector: () => target }
globalThis.document = target
const { flash, flashDecks } = await import('../public/flash.js')

beforeEach(() => {
  Object.assign(state, {
    saved: [],
    extra: [],
    reviews: {},
    log: [],
    issues: {},
    daily: null,
    totals: {},
    preferences: { level: 1, minutes: 5, focus: 'Balanced', newLimit: 3 },
  })
})

function rate(id, direction, grade) {
  record('Words', id, grade !== 'Again', grade, 4, grade, false, day(), direction)
}

test('the daily mix observes a shared new-word budget while manual decks stay accessible', () => {
  state.saved.push('好')
  const first = flashDecks('read')['Daily mix']
  assert.equal(first.length, 3)
  assert.equal(first[0].id, '好')
  rate('好', 'read', 'Good')
  rate('好', 'listen', 'Again')
  const remaining = flashDecks('listen')['Daily mix']
  assert.equal(remaining.length, 2)
  assert.ok(remaining.every((r) => r.id !== '好' && r.direction === 'listen'))
  state.preferences.newLimit = 0
  assert.deepEqual(flashDecks('mixed')['Daily mix'], [])
  assert.equal(flashDecks('mixed')['HSK 1 · 3.0'].length, 300)
})

test('mixed due sessions keep each overdue direction and its own recall estimate', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 10, 10, 10) })
  rate('好', 'listen', 'Again')
  rate('好', 'read', 'Easy')
  assert.equal(flashDecks('mixed')['Due now'].length, 0)
  assert.equal(flashDecks('listen')['Difficult words'][0].id, '好')
  t.mock.timers.tick(86400000)
  state.preferences.level = 2
  const daily = flashDecks('mixed')['Daily mix']
  assert.equal(daily[0].direction, 'listen')
  assert.equal(daily[0].id, '好')
  const risk = flashDecks('mixed')['At risk']
  assert.equal(risk.length, 1)
  assert.equal(risk[0].direction, 'listen')
  assert.ok(risk[0].recall < 0.9)
  assert.equal(flashDecks('read')['Due now'].length, 0)
  t.mock.timers.tick(30 * 86400000)
  assert.deepEqual(
    flashDecks('mixed')['Due now'].map((r) => r.direction),
    ['listen', 'read'],
  )
  assert.equal(flashDecks('mixed')['HSK 1 · 3.0'].filter((r) => r.id === '好').length, 1)
})

test('only available recordings appear in a listening session, including personal decks', () => {
  const custom = { hanzi: '我的笔记', pinyin: 'wǒ de bǐjì', english: 'my notes' }
  state.extra.push(custom)
  state.decks = { 'Week 3': ['我的笔记', '好'] }
  rate('我的笔记', 'listen', 'Again')
  assert.equal(flashDecks('listen')['My words'].length, 0)
  assert.equal(flashDecks('listen')['Deck · Week 3'].length, 1)
  assert.equal(flashDecks('mixed')['Difficult words'].length, 0)
  assert.notEqual(flashDecks('mixed', [custom])['Your selection'][0].direction, 'listen')
})

test('revealing keeps the primary translation ahead of optional pinyin and direction history', () => {
  const word = deck().find((w) => w.hanzi === '学生')
  rate('学生', 'listen', 'Again')
  let markup, actions
  const screen = (content, events) => {
    markup = content
    actions = events
  }
  flash(word, 'read', screen)
  assert.doesNotMatch(markup, /student|flash-pinyin/)
  actions.reveal()
  assert.match(markup, /class="translation">student/)
  assert.match(markup, /id="flash-pinyin" hidden>[^<]+/)
  assert.ok(markup.indexOf('student') < markup.indexOf('View example'))
  assert.doesNotMatch(markup, /flash-memory/)
  for (let i = 0; i < 6; i++) rate('学生', 'read', 'Good')
  flash(word, 'read', screen)
  actions.reveal()
  assert.match(markup, /Recent review/)
  assert.match(markup, /Difficulty/)
  assert.equal((markup.match(/<li>/g) || []).length, 5)
  assert.match(markup, /10 min/)
})
