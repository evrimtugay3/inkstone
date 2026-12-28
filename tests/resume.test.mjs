import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { grammarBank } from '../public/grammar-bank.js'
import { mergeNotebook } from '../public/merge.js'
import { newRound, recoverRound, validResume } from '../public/resume.js'
import { deck, state } from '../public/study.js'
import { flush, initialize } from '../public/sync.js'
import { voiceSets } from '../public/voices.js'

// Exercise the real dialog event handlers and the notebook sync queue.
const owner = 'a'.repeat(32)
const storage = () => {
  const values = new Map()
  return {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  }
}
for (const key of ['sessionStorage', 'localStorage'])
  Object.defineProperty(globalThis, key, { value: storage(), configurable: true })
const element = Object.assign(new EventTarget(), { scrollIntoView() {} })
const dialog = Object.assign(new EventTarget(), {
  contains: () => true,
  querySelector: () => element,
  querySelectorAll: () => [],
  replaceChildren() {},
  showModal() {
    this.open = true
  },
  close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  },
})
globalThis.window = new EventTarget()
globalThis.document = Object.assign(new EventTarget(), {
  querySelector: (s) => (s === 'dialog' ? dialog : element),
  body: { append() {} },
})
const click = (action) => {
  document.closest = () => ({ dataset: { action } })
  document.dispatchEvent(new Event('click'))
}
let saved,
  version = 0
globalThis.fetch = async (_, { body }) => {
  if (!body)
    return Response.json({ data: null, version }, { headers: { 'X-Inkstone-Notebook': owner } })
  saved = JSON.parse(body).data
  return Response.json({ version: ++version })
}
const {
  start,
  pendingSessions,
  resumeSession,
  dismissSession,
  registerGrammar,
  registerListening,
} = await import('../public/sessions.js')
await initialize(state)
const initial = structuredClone(state)
function restore(data) {
  for (const k of Object.keys(state)) delete state[k]
  Object.assign(state, structuredClone(data))
}
beforeEach(async () => {
  localStorage.setItem('inkstone.notebook.v3', owner)
  dialog.close()
  await flush()
  restore(initial)
})

const cards = [
  ['Words', '花~358', 'recall'],
  ['Words', '学生', 'spell'],
  ['Words', '花', 'read'],
]
const grammar = grammarBank[0].items.map((q) => ['Grammar', q.id])
const listening = voiceSets[0].items.map((q) => ['Listening', q.id])

test('a shuffled flashcard round survives close and reload with its cursor, score and missed directions', async () => {
  start(cards, 'Flashcards')
  click('reveal')
  dialog.close()
  await flush()
  assert.equal(saved.resume.cards.index, 0)
  assert.deepEqual(saved.resume.cards.plan, cards)
  assert.equal(saved.log.length, 0)
  assert.ok(resumeSession('cards'))
  click('reveal')
  click('rate:0')
  assert.match(dialog.innerHTML, /2 of 3/)
  dialog.close()
  await flush()
  assert.equal(saved.log.length, 1)
  assert.deepEqual(saved.resume.cards.missed, [0])
  restore(saved)
  assert.equal(pendingSessions()[0].index, 1)
  assert.ok(resumeSession('cards'))
  assert.match(dialog.innerHTML, /学生/)
  assert.match(dialog.innerHTML, /Chinese → Pinyin/)
  click('reveal')
  click('rate:2')
  click('reveal')
  click('rate:3')
  await flush()
  assert.match(dialog.innerHTML, /2 of 3 on the first try/)
  assert.equal(saved.resume.cards, undefined)
  assert.deepEqual(pendingSessions(), [])
  assert.deepEqual(
    saved.log.map((row) => [row.kind, row.id, row.direction]),
    cards,
  )
  click('retry')
  assert.match(dialog.innerHTML, /1 of 1/)
  assert.match(dialog.innerHTML, /English → Chinese/)
  assert.equal(state.log.length, 3)
})

test('grading a listening question advances before Next and resuming never grades again', async () => {
  let question
  registerListening((_, item, grade, next) => {
    question = { item, grade, next }
  })
  start(cards, 'Flashcards')
  dialog.close()
  start(listening, voiceSets[0].title)
  question.grade(false, 'temporary choice')
  question.grade(true)
  dialog.close()
  await flush()
  assert.equal(saved.resume.exercise.index, 1)
  assert.equal(saved.log.length, 1)
  assert.doesNotMatch(JSON.stringify(saved.resume), /temporary choice|\.mp3|audio/)
  restore(saved)
  assert.ok(resumeSession('exercise'))
  assert.equal(question.item.id, listening[1][1])
  assert.equal(state.log.length, 1)
  const old = question
  dialog.close()
  assert.ok(resumeSession('exercise'))
  old.grade(true)
  assert.equal(state.log.length, 1)
  dialog.close()
  assert.equal(pendingSessions().length, 2)
  assert.ok(dismissSession('exercise'))
  assert.equal(dismissSession('exercise'), false)
  await flush()
  assert.deepEqual(Object.keys(saved.resume), ['cards'])
  assert.equal(saved.log.length, 1)
})

test('manual grammar resumes independently of Daily study, warm-ups and one-off questions', async () => {
  let grade
  registerGrammar((_, q, result) => {
    grade = result
  })
  start(grammar, grammarBank[0].title)
  grade(true)
  dialog.close()
  const before = structuredClone(state.resume)
  start(cards, 'Daily study', { index: 0, score: 0 })
  dialog.close()
  start(cards, 'Before you read', undefined, () => {})
  dialog.close()
  start(grammar.slice(0, 1), grammarBank[0].title)
  dialog.close()
  assert.deepEqual(state.resume, before)
  assert.ok(resumeSession('exercise'))
  assert.match(dialog.innerHTML, /2 of 5/)
  await flush()
  localStorage.setItem('inkstone.notebook.v3', 'b'.repeat(32))
  grade(true)
  assert.equal(state.log.length, 1)
  assert.deepEqual(pendingSessions(), [])
  assert.equal(resumeSession('exercise'), false)
  assert.equal(dismissSession('exercise'), false)
})

test('removed personal words are skipped without replaying previous grades', () => {
  state.extra.push({ hanzi: '我的笔记', english: 'my notes', pinyin: 'wǒ de bǐjì' })
  start([cards[0], ['Words', '我的笔记'], cards[1]], 'Flashcards')
  click('reveal')
  click('rate:2')
  dialog.close()
  state.extra = []
  assert.equal(pendingSessions()[0].total, 2)
  assert.ok(resumeSession('cards'))
  assert.match(dialog.innerHTML, /2 of 2/)
  assert.match(dialog.innerHTML, /学生/)
  assert.equal(state.log.length, 1)
})

test('word usage opens the next prompt after feedback and clears the round on the final answer', async () => {
  const plan = [
    ['Confusing words', 'usage-two-count'],
    ['Confusing words', 'usage-two-digit'],
  ]
  start(plan, 'Word usage')
  assert.match(dialog.innerHTML, /I bought two books/)
  click('choose:0')
  dialog.close()
  await flush()
  restore(saved)
  assert.ok(resumeSession('exercise'))
  assert.match(dialog.innerHTML, /This is lesson two/)
  click('choose:0')
  assert.deepEqual(pendingSessions(), [])
  assert.deepEqual(
    state.log.map(({ kind, id }) => [kind, id]),
    plan,
  )
})

test('independent saved rounds merge across devices and competing edits stay in conflict', () => {
  const a = newRound(cards, 'Flashcards')
  const b = newRound(grammar, 'Mixed grammar')
  const left = { ...initial, resume: { cards: a } }
  const right = { ...initial, resume: { exercise: b } }
  assert.deepEqual(mergeNotebook(initial, left, right).resume, { cards: a, exercise: b })
  const resumed = { ...initial, resume: { cards: { ...a, index: 1 } } }
  assert.equal(mergeNotebook(left, resumed, { ...initial, resume: {} }), null)
})

test('mixed exercises save stable identifiers and modes only, including handwriting dictation', () => {
  const word = deck().find((w) => w.hanzi === '好')
  const mixed = [
    ['Dictation', '好', 'pinyin'],
    ['Writing', '好', { ...word, pen: true, note: 'private note' }],
    ['Sentences', 0],
    ['Confusing words', 'usage-two-digit'],
    ['Tones', 'ma4'],
    grammar[0],
    listening[0],
  ]
  const round = newRound(mixed, 'Review mistakes')
  assert.deepEqual(round.plan[1], ['Writing', '好', 'pen'])
  assert.doesNotMatch(JSON.stringify(round), /private note|english|\.mp3|audio/)
  state.resume = { exercise: round }
  const { prompts } = recoverRound('exercise')
  assert.equal(prompts[1][2].pen, true)
  assert.equal(prompts[1][2].english, word.english)
  assert.deepEqual(prompts.slice(2), mixed.slice(2))
})

test('closing after a sentence hint counts one miss even when pagehide fires too', async () => {
  start(
    [
      ['Sentences', 1],
      ['Sentences', 0],
    ],
    'Sentence builder',
  )
  click('hint')
  window.dispatchEvent(new Event('pagehide'))
  dialog.close()
  await flush()
  assert.equal(saved.log.length, 1)
  assert.equal(saved.log[0].right, false)
  assert.equal(saved.resume.exercise.index, 1)
  assert.deepEqual(saved.resume.exercise.missed, [0])
  restore(saved)
  assert.ok(resumeSession('exercise'))
  assert.match(dialog.innerHTML, /2 of 2/)
})

test('deleted sentence clips leave remaining word questions in their original order', () => {
  const clip = 'saved-12345678-1234-1234-1234-123456789abc'
  const round = newRound([cards[0], ['Sentences', clip], cards[2]], 'Review mistakes')
  state.resume = { exercise: round }
  assert.equal(pendingSessions()[0].total, 2)
  assert.ok(resumeSession('exercise'))
  assert.ok(validResume(state.resume))
  assert.deepEqual(state.resume.exercise.plan, [cards[0], cards[2]])
  assert.equal(state.log.length, 0)
})

test('legacy backups load and invalid or unsafe checkpoints are rejected', () => {
  const round = newRound(cards, 'Flashcards')
  assert.ok(validResume(undefined))
  assert.ok(validResume({}))
  assert.ok(validResume({ cards: round }))
  for (const value of [null, 0, [], { bad: round }, { cards: false }])
    assert.equal(validResume(value), false)
  for (const change of [
    { title: 'User text' },
    { updated: -1 },
    { index: 3 },
    { index: 1.2 },
    { index: -1 },
    { missed: [0] },
    { index: 2, missed: [1, 1] },
    { index: 2, missed: [1, 0] },
    { rawInput: 'private' },
    { plan: [] },
    { plan: [null] },
    { plan: [{ audio: 'x' }] },
    { plan: [['Words', '花', '__proto__']] },
    { plan: [['Words', '花', 'read', 'extra']] },
    { plan: [['Words', '私人笔记', 'listen']] },
    { plan: Array(5001).fill(cards[0]) },
  ])
    assert.equal(validResume({ cards: { ...round, ...change } }), false)
  for (const item of [
    ['Grammar', 'retired'],
    ['Sentences', -1],
    ['Writing', '好', { pen: true }],
    ['Listening', '/audio/bad.mp3'],
  ])
    assert.equal(validResume({ exercise: { ...round, plan: [item] } }), false)
})

test('starting another deck protects a partially completed round until the learner chooses', () => {
  start(cards, 'Flashcards')
  click('reveal')
  click('rate:2')
  dialog.close()
  const first = structuredClone(state.resume.cards)
  const replacement = [...cards].reverse()
  start(replacement, 'Flashcards')
  assert.match(dialog.innerHTML, /Unfinished round/)
  assert.deepEqual(state.resume.cards, first)
  click('resumeRound')
  assert.match(dialog.innerHTML, /2 of 3/)
  dialog.close()
  start(replacement, 'Flashcards')
  click('replaceRound')
  assert.deepEqual(state.resume.cards.plan, replacement)
  assert.equal(state.resume.cards.index, 0)
  assert.equal(state.log.length, 1)
})
