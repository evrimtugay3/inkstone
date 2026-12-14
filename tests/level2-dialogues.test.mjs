import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import test from 'node:test'
import { dialogues } from '../public/level2-dialogues.js'
import { level2Headwords } from '../public/level2-list.js'
import { headwords } from '../public/lexicon.js'

test('HSK 2 dialogues cover the 17 tasks in order with distinct supported questions', () => {
  const tasks =
    'name birthday bag sky hotel thanks order airport pants visit swim breakfast writing team office newyear address'
  assert.deepEqual(
    dialogues.map((d) => d.id),
    tasks.split(' ').map((t) => 'hsk2-' + t),
  )
  for (const field of ['topic', 'title', 'intro']) {
    assert.equal(new Set(dialogues.map((d) => d[field])).size, dialogues.length)
  }
  for (const { id, genre, level, lines, questions } of dialogues) {
    assert.equal(genre, 'Dialogue')
    assert.equal(level, 'HSK 2')
    assert.ok(lines.length >= 3 && lines.length <= 5, id)
    assert.equal(questions.length, 3, id)
    assert.equal(new Set(questions.map((q) => q.evidence)).size, 3, id)
    for (const { question, answer, other, evidence } of questions) {
      assert.match(question, /\?$/)
      assert.match(answer, /^\p{Script=Han}+$/u)
      assert.match(other, /^\p{Script=Han}+$/u)
      assert.notEqual(answer, other, question)
      assert.ok(Number.isInteger(evidence) && lines[evidence], question)
      assert.ok(lines[evidence][0].replaceAll(' ', '').includes(answer), question)
    }
  }
})

// Retain tone marks while allowing connected speech and pinyin word boundaries.
const compact = (py) => py.toLowerCase().replace(/[\s\p{P}]/gu, '')
const first = new Map(headwords)
const readings = new Map([...headwords, ...level2Headwords].map(([h, py]) => [h, [compact(py)]]))
readings.set('一', ['yī', 'yí', 'yì'])
readings.set('不', ['bù', 'bú'])
readings.set('个', ['gè', 'ge'])
readings.set('过', ['guò'])

function matches(tokens, py) {
  if (!tokens.length) return !py
  return readings
    .get(tokens[0])
    ?.some((p) => py.startsWith(p) && matches(tokens.slice(1), py.slice(p.length)))
}

test('every dialogue introduces HSK 2 and every word has matching pinyin and local audio', () => {
  const used = new Set()
  for (const { id, lines } of dialogues) {
    const newWords = new Set()
    for (const [source, py, en] of lines) {
      assert.match(source, /^“ .+ [。！？] ”$/u)
      assert.match(en, /[a-z]/i)
      const tokens = source.split(' ').filter((t) => !/^\p{P}$/u.test(t))
      for (const t of tokens) {
        assert.ok(readings.has(t), source + ' ' + t)
        if (!first.has(t)) newWords.add(t)
        used.add(t)
      }
      assert.ok(matches(tokens, compact(py)), source + ' ' + py)
    }
    assert.ok(newWords.size, id)
  }
  for (const t of used) {
    const name = [...t].map((c) => c.codePointAt(0).toString(16)).join('-')
    const url = new URL('../public/audio/' + name + '.mp3', import.meta.url)
    assert.ok(statSync(url).size > 0, t)
  }
})
