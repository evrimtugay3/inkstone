import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import {
  activityTotals,
  day,
  learningStatus,
  missesFor,
  record,
  schedule,
  state,
} from '../public/study.js'
import { comparePinyin } from '../public/pinyin.js'
import { grammar, pairs, tonePairs, tonesNames, contours } from '../public/material.js'
import { words } from '../public/lessons.js'

beforeEach(() => {
  Object.assign(state, { saved: [], extra: [], reviews: {}, log: [], daily: null })
  delete state.totals
})

test('Try again skips both historical and new handwriting misses without deleting activity', () => {
  state.log.push({ date: '2025-01-01', kind: 'Writing', id: '好', right: false })
  record('Words', '好', false)
  record('Writing', '好', false, '', 12)
  record('Writing', '人', false, '', 5)
  assert.deepEqual(missesFor(state.log), [['Words', '好']])
  assert.equal(state.log.length, 4)
  assert.equal(activityTotals()['2025-01-01'].attempts, 1)
  assert.equal(activityTotals()[day()].seconds, 17)
})

test('only the latest answer per skill and item counts, in reverse chronological order', () => {
  const log = [
    ['Words', '牛奶', false],
    ['Tone pairs', '牛奶', false],
    ['Sentences', 0, false],
    ['Words', '牛奶', true],
    ['Grammar', 'order', false],
    ['Grammar', 'order', false],
    ['Tones', 'ma1', true],
    ['Tones', 'ma1', false],
    ['Retired', 'old-id', false],
  ].map(([kind, id, right]) => ({ kind, id, right }))
  const original = structuredClone(log)
  assert.deepEqual(missesFor(log), [
    ['Tones', 'ma1'],
    ['Grammar', 'order'],
    ['Sentences', 0],
    ['Tone pairs', '牛奶'],
  ])
  assert.deepEqual(log, original)
})

test('Again waits ten minutes while Hard, Good and Easy use local calendar days', () => {
  const now = new Date(2026, 11, 31, 23, 54, 32)
  for (const level of [undefined, 1, 4, 6]) {
    const previous = level === undefined ? undefined : { level }
    assert.deepEqual(schedule(previous, 'Again', now), {
      level: 0,
      interval: 0,
      due: new Date(2027, 0, 1, 0, 4, 32).getTime(),
    })
  }
  for (const [before, grade, after, days] of [
    [undefined, 'Hard', 1, 1],
    [undefined, 'Good', 1, 3],
    [undefined, 'Easy', 2, 7],
    [4, 'Hard', 3, 7],
    [4, 'Good', 5, 30],
    [4, 'Easy', 6, 60],
    [6, 'Hard', 5, 30],
    [6, 'Good', 6, 90],
    [6, 'Easy', 6, 120],
  ]) {
    const previous = before === undefined ? undefined : { level: before }
    assert.deepEqual(
      schedule(previous, grade, now),
      {
        level: after,
        interval: days,
        due: new Date(2027, 0, days).getTime(),
      },
      grade + ' from ' + before,
    )
  }
  assert.equal(now.getTime(), new Date(2026, 11, 31, 23, 54, 32).getTime())
})

test('record applies grades, then resets a missed mastered word for a short retry', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 14, 10) })
  assert.equal(learningStatus('我'), 'New')
  record('Words', '我', true, 'Easy', 14, 'Easy')
  assert.equal(learningStatus('我'), 'Learning')
  assert.equal(state.reviews['Words|我'].level, 2)
  assert.equal(state.reviews['Words|我'].cards.read.interval, 8)
  assert.equal(state.reviews['Words|我'].due, new Date(2026, 11, 22, 10).getTime())
  t.mock.timers.setTime(new Date(2026, 11, 21, 10).getTime())
  record('Words', '我', true, 'Easy', 6, 'Easy')
  assert.equal(learningStatus('我'), 'Mastered')
  record('Words', '我', false, 'Again', 7, 'Again')
  assert.equal(learningStatus('我'), 'Learning')
  assert.equal(state.reviews['Words|我'].level, 0)
  assert.equal(state.reviews['Words|我'].due, Date.now() + 600_000)
})

test('a legacy log migrates once and counts missing elapsed times as zero', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 14, 9) })
  state.log = [
    { date: '2026-12-13', kind: 'Words', id: '人', right: true },
    { date: '2026-12-14', kind: 'Tones', id: 'ma2', right: false, seconds: 4 },
  ]
  assert.deepEqual(activityTotals(), {
    '2026-12-13': { attempts: 1, right: 1, seconds: 0 },
    '2026-12-14': { attempts: 1, right: 0, seconds: 4 },
  })
  record('Dictation', '人', true, 'ren2', 12.6)
  record('Grammar', 'order', true, '', -3)
  record('Writing', '水', false, '', 999)
  assert.deepEqual(
    state.log.slice(-3).map((row) => row.seconds),
    [13, 0, 300],
  )
  assert.deepEqual(state.totals, {
    '2026-12-13': { attempts: 1, right: 1, seconds: 0 },
    '2026-12-14': { attempts: 4, right: 2, seconds: 317 },
  })
  t.mock.timers.setTime(new Date(2026, 11, 15, 9).getTime())
  record('Tones', 'ma2', true, 2, 2)
  assert.deepEqual(activityTotals()[day()], { attempts: 1, right: 1, seconds: 2 })
  assert.equal(activityTotals()['2026-12-14'].attempts, 4)
})

test('activity totals survive the rolling 3,000-row log limit', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 14, 9) })
  state.log = Array.from({ length: 3000 }, () => ({
    date: day(),
    kind: 'Words',
    id: '人',
    right: true,
    seconds: 2,
  }))
  record('Tones', 'ma2', false, 3, 4)
  assert.equal(state.log.length, 3000)
  assert.deepEqual(activityTotals()[day()], { attempts: 3001, right: 3000, seconds: 6004 })
  record('Tones', 'ma2', true, 2, 5)
  assert.deepEqual(activityTotals()[day()], { attempts: 3002, right: 3001, seconds: 6009 })
})

test('dictation converts numbers to marks on the correct vowel and accepts neutral tones', () => {
  for (const [input, answer] of [
    [' XUE2SHENG1 ', 'xuéshēng'],
    ['Ni3-hao3', 'nǐ hǎo'],
    ['hao3', 'hǎo'],
    ['xie4 xie5', 'xièxie'],
    ['peng2you0', 'péngyou'],
    ['kou3', 'kǒu'],
    ['shui3', 'shuǐ'],
    ['niu2 nai3', 'niúnǎi'],
    ['nü3 er2', 'nǚ’ér'],
    ["nv3'er2", 'nǚ’ér'],
    ['nu:3er2', 'nǚ’ér'],
    ['nu\u0308\u030c', 'nǚ'],
    ['lü4', 'lǜ'],
    ['ma5', 'ma'],
  ])
    assert.equal(comparePinyin(input, answer), true, input)
})

test('dictation rejects omitted tones, shifted marks and ordinary u in place of ü', () => {
  for (const [input, answer] of [
    ['xuesheng', 'xuéshēng'],
    ['mai4', 'mǎi'],
    ['shǔi', 'shuǐ'],
    ['nu3', 'nǚ'],
    ['ma2', 'ma'],
    ['ma6', 'mǎ'],
    ['', 'shū'],
  ])
    assert.equal(comparePinyin(input, answer), false, input)
})

test('grammar and character drills have stable identifiers and distinct choices', () => {
  assert.equal(new Set(grammar.map((item) => item[0])).size, grammar.length)
  assert.ok(grammar.length >= 34)
  for (const item of grammar) {
    assert.equal(item.length, 10, item[0])
    assert.ok(
      item.every((field) => field.trim()),
      item[0],
    )
    assert.notEqual(item[8], item[9], item[0])
    assert.match(item[4], /\p{Script=Han}/u)
  }
  assert.ok(pairs.length >= 15)
  const seen = new Set()
  for (const item of pairs) {
    assert.equal(item.length, 7)
    assert.ok(item.every((field) => field.trim()))
    assert.notEqual(item[0], item[3])
    seen.add([item[0], item[3]].sort().join(''))
  }
  assert.equal(seen.size, pairs.length)
})

test('all two-syllable tone prompts agree with the lexicon, including unstressed endings', () => {
  assert.equal(tonesNames.length, 5)
  assert.equal(contours.length, tonesNames.length)
  const readings = new Map(words.map((word) => [word.hanzi, word.pinyin]))
  const marks = ['\u0304', '\u0301', '\u030c', '\u0300']
  const expected = new Set()
  for (const first of '1234') {
    for (const second of '12345') if (first + second !== '33') expected.add(first + second)
  }
  assert.deepEqual(new Set(Object.values(tonePairs)), expected)
  for (const [hanzi, pair] of Object.entries(tonePairs)) {
    assert.equal([...hanzi].length, 2)
    const reading = readings.get(hanzi)
    assert.ok(reading, hanzi)
    const tones = [...reading.normalize('NFD')].filter((mark) => marks.includes(mark))
    assert.equal(
      tones
        .map((mark) => marks.indexOf(mark) + 1)
        .join('')
        .padEnd(2, '5'),
      pair,
      hanzi,
    )
  }
})

test('all graded reading passages use level-appropriate vocabulary and support each answer', async () => {
  const { courseReadings: readings } = await import('../public/readings.js')
  const { levels } = await import('../public/levels.js')
  const { editionKeys } = await import('../public/shelves.js')
  assert.equal(readings.filter((r) => r.level !== 'HSK 2').length, 36)
  assert.equal(readings.length, 83)
  assert.equal(new Set(readings.map((r) => r.id)).size, readings.length)
  for (const page of readings) {
    for (const { tokens, py, en } of page.lines) {
      assert.ok(py.trim() && en.trim(), page.id)
      for (const token of editionKeys(page, tokens)) {
        if (!/^\p{P}$/u.test(token))
          assert.ok(
            page.level === 'HSK 2' ? [1, 2].includes(levels[token]) : levels[token] === 1,
            page.id + ' ' + token,
          )
      }
    }
    assert.equal(page.questions.length, 3, page.id)
    assert.equal(new Set(page.questions.map((q) => q.question)).size, 3, page.id)
    for (const { question, answer, other, evidence } of page.questions) {
      assert.match(question, /\?$/, page.id)
      assert.match(answer, /^\p{Script=Han}+$/u, question)
      assert.match(other, /^\p{Script=Han}+$/u, question)
      assert.notEqual(answer, other, question)
      assert.ok(Number.isInteger(evidence) && page.lines[evidence], question)
      assert.ok(page.lines[evidence].tokens.join('').includes(answer), question)
    }
  }
})
