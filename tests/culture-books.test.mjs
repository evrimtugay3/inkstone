import assert from 'node:assert/strict'
import test from 'node:test'
import { cultureBooks, cultureWords } from '../public/culture-books.js'
import { words } from '../public/lessons.js'

const compact = (py) =>
  py
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\p{P}\s]/gu, '')
const isHanzi = (t) => /^\p{Script=Han}+$/u.test(t)
const tokens = (cn) => cn.split(' ').filter(isHanzi)
const course = new Map(words.map((w) => [w.hanzi, w.pinyin]))
const glosses = new Map(cultureWords.map((w) => [w.hanzi, w.pinyin]))
const pron = new Map([...course, ...glosses].map(([h, p]) => [h, [compact(p)]]))
// Connected speech changes the tone of 一 and 不. Unstressed classifiers,
// localizers and the second syllable of a reduplicated verb can lose a tone.
pron.set('一', ['yī', 'yí', 'yì'])
pron.set('不', ['bù', 'bú'])
pron.set('个', ['ge', 'gè'])
pron.set('上', ['shang', 'shàng'])
pron.set('里', ['li', 'lǐ'])
pron.set('看', ['kàn', 'kan'])
function matches(parts, py) {
  if (!parts.length) return py === ''
  const [first, ...rest] = parts
  return pron
    .get(first)
    ?.some((prefix) => py.startsWith(prefix) && matches(rest, py.slice(prefix.length)))
}

test('the twelve culture readings keep their series order, learning levels and source notes', () => {
  const order = 'newyear boats moon pear elephant mencius rabbit snake monkeys confucius libai sushi'
  assert.deepEqual(
    cultureBooks.map((b) => b.id),
    order.split(' ').map((k) => 'culture-' + k),
  )
  for (const field of ['title', 'zhTitle', 'topic', 'intro', 'context']) {
    assert.equal(new Set(cultureBooks.map((b) => b[field])).size, cultureBooks.length, field)
  }
  for (const { id, title, zhTitle, level, genre, intro, context, lines, source } of cultureBooks) {
    assert.match(title, /^[A-Z]/u, id)
    assert.match(zhTitle, /\p{Script=Han}/u, id)
    assert.ok(['Starter', 'Core', 'Stretch'].includes(level), id)
    assert.ok(['Culture', 'Traditional tale', 'Idiom'].includes(genre), id)
    assert.match(intro, /^[A-Z].{1,99}$/u, id)
    assert.match(context, /[A-Za-z]+ .+[.?!]$/u, id)
    assert.equal(new URL(source).protocol, 'https:', id)
    assert.ok(lines.length >= 6 && lines.length <= 8, id)
  }
})

test('every culture line has known tokens, matched tone marks and an English translation', () => {
  const used = new Set()
  const mistakes = []
  assert.equal(glosses.size, 48)
  for (const { hanzi, traditional, pinyin, english } of cultureWords) {
    assert.ok(!course.has(hanzi), hanzi)
    assert.ok(isHanzi(hanzi) && isHanzi(traditional), hanzi)
    assert.match(pinyin, /\p{Script=Latin}/u)
    assert.match(english, /[a-z]/i)
  }
  for (const { id, lines } of cultureBooks) {
    for (const [cn, py, en] of lines) {
      assert.ok(
        cn.split(' ').every((t) => isHanzi(t) || /^\p{P}$/u.test(t)),
        id + ' ' + cn,
      )
      assert.match(en, /[A-Za-z]/u, id)
      assert.equal(py.normalize('NFC'), py)
      const parts = tokens(cn)
      for (const t of parts) {
        assert.ok(pron.has(t), id + ' ' + t)
        used.add(t)
      }
      if (!matches(parts, compact(py)))
        mistakes.push([cn, py, parts.map((t) => pron.get(t)[0]).join(' ')])
    }
  }
  assert.deepEqual(mistakes, [])
  assert.deepEqual(
    [...glosses.keys()].filter((t) => !used.has(t)),
    [],
  )
})

test('all 36 culture questions have different choices, clear evidence and separate line references', () => {
  for (const { id, questions, lines } of cultureBooks) {
    assert.equal(questions.length, 3, id)
    assert.equal(new Set(questions.map((q) => q.question)).size, 3, id)
    assert.equal(new Set(questions.map((q) => q.evidence)).size, 3, id)
    for (const { question, answer, other, evidence } of questions) {
      assert.match(question, /\?$/, id)
      assert.ok(isHanzi(answer) && isHanzi(other), id)
      assert.notEqual(answer, other, question)
      assert.ok(Number.isInteger(evidence) && lines[evidence], question)
      const line = lines[evidence][0].replaceAll(' ', '')
      assert.ok(line.includes(answer), question)
      assert.ok(!line.includes(other), question)
    }
  }
})
