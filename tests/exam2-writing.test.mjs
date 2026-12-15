import assert from 'node:assert/strict'
import test from 'node:test'
import { handwriting } from '../public/chars.js'
import { writingTwo } from '../public/exam2-writing.js'
import { level2Headwords } from '../public/level2-list.js'
import { headwords } from '../public/lexicon.js'
import { levels } from '../public/levels.js'
import { strokes } from '../public/strokes.js'

const rows = writingTwo.flat()
const vocabulary = [...headwords, ...level2Headwords]
const readings = new Map(vocabulary)

test('five HSK 2 writing papers have 50 different prompts with review links', () => {
  assert.equal(writingTwo.length, 5)
  assert.equal(new Set(rows.map((q) => q.prompt)).size, 50)
  assert.equal(new Set(rows.map((q) => q.focus)).size, 50)
  for (const paper of writingTwo) {
    assert.equal(paper.length, 10)
    for (const { prompt, py, explanation, english, focus, choices, answer } of paper) {
      assert.ok(Number.isInteger(answer) && answer >= 0 && answer < choices.length, prompt)
      assert.ok([1, 2].includes(levels[focus]), focus)
      assert.match(english, /[A-Za-z]/)
      assert.doesNotMatch(english, /＿|\p{Script=Han}/u)
      assert.match(explanation, /[a-z]{3}/)
      assert.ok(explanation.includes(choices[answer].text), explanation)
      assert.equal(py.normalize('NFC'), py)
    }
  }
})

test('each six-component bank removes the right numbered strokes from five distinct characters', () => {
  // Each pair specifies the full character and the missing component.
  const solutions = [
    '姓生 机几 视见 妻女 跑包',
    '体本 记己 早十 泳永 昨日',
    '红工 因大 题是 洗先 课果',
    '鸡鸟 息自 院完 地也 足口',
    '校木 眼目 字子 啡非 明月',
  ]
  for (const [i, paper] of writingTwo.entries()) {
    const section = paper.slice(0, 5)
    const bank = section[0].choices
    assert.equal(bank.length, 6)
    assert.equal(new Set(bank.map((c) => c.text)).size, 6)
    assert.equal(new Set(section.map((q) => q.answer)).size, 5)
    for (const { text, py } of bank) {
      assert.equal(text.length, 1)
      assert.equal(py, '')
      assert.ok(strokes[text], text)
    }
    for (const [j, q] of section.entries()) {
      const { prompt, py, choices, answer, targetIndex, missingStrokes } = q
      assert.equal(q.focus, prompt)
      assert.equal(readings.get(prompt), py)
      assert.deepEqual(choices, bank)
      assert.ok(Number.isInteger(targetIndex))
      const glyph = prompt[targetIndex]
      const component = choices[answer].text
      assert.equal(glyph + component, solutions[i].split(' ')[j])
      const all = strokes[glyph].strokes
      assert.equal(missingStrokes.length, strokes[component].strokes.length)
      assert.ok(missingStrokes.length > 0 && missingStrokes.length < all.length)
      assert.equal(new Set(missingStrokes).size, missingStrokes.length)
      for (const n of missingStrokes) assert.ok(Number.isInteger(n) && all[n], glyph)
      const radical = strokes[glyph].radStrokes
      if (radical) {
        const complement = all.map((_, n) => n).filter((n) => !radical.includes(n))
        const removed = missingStrokes.includes(radical[0]) ? radical : complement
        assert.deepEqual(missingStrokes, removed, glyph)
      }
    }
  }
})

// Match pronunciation against the course, permitting neutral tones in speech.
const compact = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
const terms = [...vocabulary, ['里', 'li'], ['个', 'ge']].map(([word, py]) => [word, compact(py)])
function matches(text, pinyin) {
  if (!text.length) return pinyin === ''
  return terms.some(
    ([word, py]) =>
      text.startsWith(word) &&
      pinyin.startsWith(py) &&
      matches(text.slice(word.length), pinyin.slice(py.length)),
  )
}

test('25 different pinyin blanks stay within the handwriting list and use course readings', () => {
  const keys = ['小国口打写', '日和长还学', '茶年比有来', '边说上习分', '么午时同生']
  const clues = [
    'xiǎo guó kǒu dǎ xiě',
    'rì hé cháng hái xué',
    'chá nián bǐ yǒu lái',
    'biān shuō shàng xí fēn',
    'me wǔ shí tóng shēng',
  ]
  assert.equal(new Set(keys.join('')).size, 25)
  for (const [i, paper] of writingTwo.entries()) {
    for (const [j, q] of paper.slice(5).entries()) {
      const { prompt, py, clue, choices, answer, focus } = q
      const text = keys[i][j]
      const completed = prompt.replace('＿', text)
      assert.equal(prompt.split('＿').length, 2, prompt)
      assert.ok(handwriting.includes(text) && strokes[text]?.strokes.length, text)
      assert.equal(clue, clues[i].split(' ')[j])
      assert.equal(answer, 0)
      assert.deepEqual(choices, [{ text, py: clue }])
      assert.ok(completed.includes(focus) && focus.includes(text), completed)
      assert.ok(py.toLowerCase().includes(clue))
      assert.ok(matches(compact(completed), compact(py)), completed + ' ' + py)
    }
  }
})
