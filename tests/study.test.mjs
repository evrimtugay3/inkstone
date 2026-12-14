import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {beforeEach, test} from 'node:test'
import {play, tones} from '../public/audio.js'
import {words, patterns} from '../public/lessons.js'
import {levels, nextWords,wordKey} from '../public/levels.js'
import {strokes} from '../public/strokes.js'
import {chars, daily, day, dueWords, normalize, record, search, state} from '../public/study.js'

beforeEach(() => {
  Object.assign(state, {saved: [], extra: [], reviews: {}, log: [], daily: null})
})

test('503 distinct cards include all 300 HSK 1 entries, 200 HSK 2 and three extras', () => {
  assert.equal(words.length, 503)
  assert.equal(new Set(words.map(wordKey)).size, words.length)
  for (const word of words) {
    assert.match(word.hanzi, /^\p{Script=Han}+$/u)
    assert.ok(word.example.includes(word.hanzi), word.hanzi)
    for (const field of ['pinyin', 'english', 'translation', 'topic']) {
      assert.ok(word[field].trim(), word.hanzi + ' ' + field)
    }
  }
  assert.equal(words.filter(word => levels[wordKey(word)] === 1).length, 300)
  assert.equal(nextWords.length, 200)
  assert.deepEqual(words.filter(word => levels[wordKey(word)] === 2), nextWords)
  assert.deepEqual(words.filter(word => !levels[wordKey(word)]).map(word => word.hanzi), ['杯', '北京', '小姐'])
})

test('all words, extra pronunciations and tone exercises resolve to local MP3s', async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'Audio')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'Audio', previous)
    else delete globalThis.Audio
  })
  let source
  globalThis.Audio = class {
    constructor(url) { source = url }
    async play() { this.onended() }
  }
  const extras = ['中', '文', '生', '一', '大', '木', '汉学']
  const recordings = [...words.map(word => word.hanzi), ...extras].map(hanzi => [
    hanzi, [...hanzi].map(ch => ch.codePointAt(0).toString(16)).join('-')
  ])
  assert.equal(new Set(tones).size, 10)
  for (const base of tones) {
    for (const tone of [1, 2, 3, 4]) recordings.push([base + tone, base + tone])
  }
  for (const [text, filename] of recordings) {
    source = undefined
    assert.equal(await play(text), true, text)
    const expected = new URL('../public/audio/' + filename + '.mp3', import.meta.url)
    assert.equal(String(source), expected.href, text)
    assert.ok(statSync(expected).size > 0, text)
  }
})

test('all vocabulary characters and writing choices have matching strokes and medians', () => {
  const available = new Set(chars())
  for (const {hanzi} of words) {
    for (const ch of hanzi) assert.ok(available.has(ch), ch)
  }
  for (const ch of available) {
    const entry = strokes[ch]
    assert.ok(entry?.strokes.length, ch)
    assert.equal(entry.medians.length, entry.strokes.length, ch)
    assert.ok(entry.strokes.every(path => path.startsWith('M')), ch)
    assert.ok(entry.medians.every(points => points.length >= 2), ch)
  }
})

test('pinyin search handles tone marks, numbers, apostrophes and alternate ü input', () => {
  for (const query of ['xuéshēng', 'XUE2 SHENG1', 'xue sheng']) {
    assert.equal(normalize(query), 'xuesheng')
    assert.ok(search(words, query).some(word => word.hanzi === '学生'))
  }
  for (const query of ['nǚ', 'nu:3', 'NV3', 'nu\u0308\u030c']) assert.equal(normalize(query), 'nv')
  assert.notEqual(normalize('nǚ'), normalize('nǔ'))
  assert.equal(normalize("Xī'ān"), normalize('xi1’an1'))
})

test('overdue cards come first, then saved new cards, with future reviews excluded', () => {
  const now = Date.now()
  const selection = words.slice(0, 6)
  const [ordinary, saved, dueNow, future, oldest, recent] = selection.map(word => word.hanzi)
  state.saved = [saved, recent, future]
  for (const [id, offset] of [[dueNow, 0], [future, 1], [oldest, -500], [recent, -200]]) {
    state.reviews['Words|' + id] = {level: 1, due: now + offset}
  }
  assert.deepEqual(dueWords(selection, now).map(word => word.hanzi),
    [oldest, recent, dueNow, saved, ordinary])
  assert.deepEqual(selection, words.slice(0, 6))
})

test('daily study links five cards to a tone, a relevant sentence and a writable character', t => {
  t.mock.timers.enable({apis: ['Date'], now: new Date(2026, 11, 14, 10)})
  state.saved = ['书']
  state.reviews['Words|水'] = {level: 2, due: Date.now() - 1000}
  const session = daily()
  const cards = dueWords().slice(0, 5).map(word => word.hanzi)
  assert.equal(session.date, day())
  assert.equal(session.index, 0)
  assert.equal(session.score, 0)
  assert.equal(session.plan.length, 8)
  assert.deepEqual(session.plan.slice(0, 5), cards.map(id => ['Words', id]))
  assert.deepEqual(session.plan[5], ['Tones', 'shui3'])
  const [sentenceKind, index] = session.plan[6]
  assert.equal(sentenceKind, 'Sentences')
  const matches = pattern => pattern.tokens.filter(token => cards.includes(token)).length
  assert.equal(matches(patterns[index]), Math.max(...patterns.filter(p=>p.course!=='HSK 2').map(matches)))
  const [writingKind, character] = session.plan[7]
  assert.equal(writingKind, 'Writing')
  assert.ok(cards.some(card => card.includes(character)))
  assert.ok(strokes[character])

  session.index = 2
  assert.strictEqual(daily(), session)
  t.mock.timers.setTime(new Date(2026, 11, 15).getTime())
  assert.equal(daily().date, '2026-12-15')
  assert.equal(daily().index, 0)
})

test('two correct reviews schedule local midnight after one and three days, then a miss resets', t => {
  t.mock.timers.enable({apis: ['Date'], now: new Date(2026, 11, 30, 14, 20)})
  const review = () => state.reviews['Words|学生']
  record('Words', '学生', true)
  assert.deepEqual(review(), {level: 1, due: new Date(2026, 11, 31).getTime()})
  t.mock.timers.setTime(new Date(2026, 11, 31, 9, 30).getTime())
  record('Words', '学生', true)
  assert.deepEqual(review(), {level: 2, due: new Date(2027, 0, 3).getTime()})
  t.mock.timers.setTime(new Date(2027, 0, 3, 17, 5).getTime())
  record('Words', '学生', false)
  assert.deepEqual(review(), {level: 0, due: Date.now() + 10 * 60_000})
  assert.deepEqual(state.log.map(entry => entry.right), [true, true, false])
})
