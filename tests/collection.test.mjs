import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import {
  canKeep,
  keepWord,
  practiceSentence,
  readingChecks,
  sentences,
  shelfItem,
  toggleSentence,
  updateStory,
  validCollection,
} from '../public/collection.js'
import { patterns, words } from '../public/lessons.js'
import { catalog } from '../public/glossary.js'
import { courseReadings as readings } from '../public/readings.js'
import { deck, record, state } from '../public/study.js'

// The collection dispatches refresh events. Importing the review queue also binds dialog events.
globalThis.document = Object.assign(new EventTarget(), { querySelector: () => new EventTarget() })
const { reviewSet } = await import('../public/sessions.js')
const initial = structuredClone(state)
beforeEach(() => {
  for (const key of Object.keys(state)) delete state[key]
  Object.assign(state, structuredClone(initial))
})

function clip({ tokens, py, en }) {
  return { hanzi: tokens.join(''), pinyin: py, english: en, tokens }
}

test('all 530 graded reader lines can be saved together and restored with their original text', () => {
  const lines = readings.flatMap((page) => page.lines.map(clip))
  const original = readings.slice(0, 43)
  assert.equal(original.filter((r) => r.course === 'HSK 1').flatMap((r) => r.lines).length, 165)
  assert.equal(original.flatMap((r) => r.lines).length, 248)
  assert.equal(readings.filter((r) => r.course === 'HSK 1').flatMap((r) => r.lines).length, 237)
  assert.equal(lines.length, 530)
  for (const line of lines) toggleSentence(line)
  const restored = JSON.parse(JSON.stringify(state))
  assert.ok(validCollection(restored))
  assert.equal(new Set(restored.clips.map((c) => c.id)).size, lines.length)
  assert.deepEqual(
    restored.clips.map(({ id, ...line }) => line),
    lines.reverse(),
  )
  state.clips = restored.clips
  for (const c of sentences()) {
    const tokens = c.tokens.filter((t) => /\p{Script=Han}/u.test(t))
    const exercise = practiceSentence(c.id)
    if (new Set(tokens).size < 2) {
      assert.equal(exercise, undefined, c.hanzi)
    } else {
      assert.deepEqual(exercise.tokens, tokens, c.hanzi)
      assert.equal(exercise.en, c.english)
      assert.equal(exercise.hint, c.pinyin)
      assert.equal(
        exercise.end,
        c.tokens.findLast((t) => ['。', '！', '？'].includes(t)),
        c.hanzi,
      )
    }
  }
})

test('a saved quotation keeps the final sentence mark without adding commas or quotes', () => {
  const tokens = ['你', '看']
  for (const [hanzi, expected] of [
    ['“你看！”', '！'],
    ['‘你看？’', '？'],
    ['「你看。」', '。'],
    ['「『你看！』」', '！'],
    ['你看，', ''],
    ['你看', ''],
  ]) {
    toggleSentence({ hanzi, tokens, english: 'Look', pinyin: 'Nǐ kàn' })
    assert.equal(practiceSentence(sentences()[0].id).end, expected, hanzi)
  }
  assert.ok(validCollection(state))
})

test('numeric course patterns and saved sentences have separate exercise IDs', () => {
  patterns.forEach((pattern, i) => assert.deepEqual(practiceSentence(i), pattern))
  assert.equal(practiceSentence('0'), undefined)
  assert.equal(practiceSentence(patterns.length), undefined)
  const line = clip(readings[0].lines[0])
  toggleSentence(line)
  const { id } = sentences()[0]
  assert.deepEqual(practiceSentence(id), {
    tokens: ['今天', '星期', '一'],
    en: line.english,
    end: '。',
    hint: line.pinyin,
  })
  record('Sentences', 0, false)
  record('Sentences', id, false)
  assert.deepEqual(reviewSet(), [
    ['Sentences', id],
    ['Sentences', 0],
  ])
  toggleSentence({ ...line, english: 'Another translation' })
  assert.deepEqual(sentences(), [])
  assert.equal(practiceSentence(id), undefined)
  assert.deepEqual(reviewSet(), [['Sentences', 0]])
  toggleSentence(line)
  assert.notEqual(sentences()[0].id, id)
  assert.deepEqual(reviewSet(), [['Sentences', 0]])
})

test('the first check keeps its original review ID and later checks are independent', () => {
  const ids = readings.flatMap(readingChecks)
  assert.equal(
    new Set(readings.filter((r) => r.course === 'HSK 1').flatMap(readingChecks)).size,
    108,
  )
  assert.equal(new Set(ids).size, 249)
  for (const page of readings) {
    assert.deepEqual(readingChecks(page), [page.id, page.id + '~1', page.id + '~2'])
  }
  for (const id of ids) record('Reading', id, false)
  record('Reading', 'morning~3', false)
  record('Reading', 'morning~1', true)
  assert.deepEqual(
    reviewSet(),
    ids
      .reverse()
      .filter((id) => id !== 'morning~1')
      .map((id) => ['Reading', id]),
  )
})

test('shelf updates preserve bookmarks and reject unknown stories and invalid positions on import', () => {
  assert.ok(validCollection({}))
  const page = readings[0]
  const item = { place: page.lines.length - 1, bookmarked: true, finished: true, recent: 10 }
  updateStory(page.id, { bookmarked: true })
  updateStory(page.id, { place: item.place, finished: true, recent: 10 })
  assert.deepEqual(shelfItem(page.id), item)
  assert.deepEqual(shelfItem(readings[1].id), {
    place: 0,
    bookmarked: false,
    finished: false,
    recent: 0,
  })
  assert.ok(validCollection(JSON.parse(JSON.stringify(state))))
  assert.equal(validCollection({ shelf: [] }), false)
  assert.equal(validCollection({ shelf: { unknown: item } }), false)
  for (const patch of [
    { place: -1 },
    { place: page.lines.length },
    { place: 0.5 },
    { recent: -1 },
    { recent: Number.MAX_SAFE_INTEGER + 1 },
    { bookmarked: 'yes' },
    { finished: 0 },
  ]) {
    assert.equal(validCollection({ shelf: { [page.id]: { ...item, ...patch } } }), false)
  }
})

test('clip imports enforce unique IDs and text, bounds, and matching token order', () => {
  const [a, b] = readings[0].lines.slice(0, 2).map((line) => ({
    ...clip(line),
    id: 'saved-' + crypto.randomUUID(),
  }))
  assert.ok(validCollection({ clips: [a, b] }))
  assert.ok(validCollection({ clips: [{ ...a, tokens: a.tokens.slice(0, -1) }] }))
  for (const clips of [
    {},
    [null],
    [a, { ...b, id: a.id }],
    [a, { ...a, id: b.id }],
    [{ ...a, id: '0' }],
    [{ ...a, id: 'saved-' + '-'.repeat(36) }],
    [{ ...a, hanzi: 'No Chinese', tokens: ['n/a'] }],
    [{ ...a, hanzi: '？', tokens: ['？'] }],
    [{ ...a, tokens: [] }],
    [{ ...a, tokens: a.tokens.slice().reverse() }],
    [{ ...a, tokens: [a.hanzi, 1] }],
    [{ ...a, tokens: [...a.tokens, ''] }],
    [{ ...a, pinyin: '' }],
    [{ ...a, english: 'a'.repeat(1501) }],
  ])
    assert.equal(validCollection({ clips }), false)
})

test('dictionary saves are idempotent, preserve built-in entries and retain attribution', () => {
  const entry = { hanzi: '图书馆', traditional: '圖書館', pinyin: 'túshūguǎn', english: 'library' }
  assert.ok(canKeep(entry.hanzi))
  assert.ok(canKeep('字'.repeat(12)))
  for (const hanzi of ['', '字'.repeat(13), '中文!', 'abc', ['我'], null]) {
    assert.equal(canKeep(hanzi), false)
    keepWord({ ...entry, hanzi })
  }
  keepWord(entry)
  keepWord({ ...entry, english: 'A duplicate' })
  const courseWord = words.find((w) => w.hanzi === '我')
  keepWord({ ...courseWord, english: 'Do not replace' })
  assert.deepEqual(state.saved, ['图书馆', '我'])
  assert.equal(state.extra.length, 1)
  const saved = state.extra[0]
  for (const [key, value] of Object.entries(entry)) assert.equal(saved[key], value)
  assert.match(saved.note, /CC-CEDICT.*CC BY-SA 4\.0/)
  assert.equal(
    deck().find((w) => w.hanzi === '我'),
    courseWord,
  )
  assert.equal(deck().length, catalog.length + 1)
})
