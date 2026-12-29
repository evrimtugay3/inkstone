import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../public/sin107-2.js'

test('HSK 2 follows the scanned contents and first exercise headings', () => {
  assert.deepEqual(
    lessons.map((l) => l.exercises),
    [25, 33, 40, 49, 56, 65, 73, 81, 89, 96, 105, 114, 121, 130, 137],
  )
  for (const [i, l] of lessons.entries()) {
    const first = 21 + i * 8
    assert.deepEqual([l.id, l.start, l.notes, l.end], [i + 1, first, first + 3, first + 7])
    assert.ok(l.notes <= l.exercises && l.exercises <= l.end)
  }
  assert.equal(lessons.at(-1).end + 1, 141, 'vocabulary index follows the Spring Festival page')
})

test('HSK 2 review cards have unique prompts and distinct answer choices', () => {
  const prompts = new Set()
  for (const l of lessons) {
    assert.match(l.zh, /\p{Script=Han}/u)
    for (const field of [l.title, l.aim]) assert.match(field, /[a-z]/i)
    assert.ok(l.pattern.trim().length > 0)
    assert.ok(l.words.length >= 6)
    assert.equal(new Set(l.words.map((w) => w[0])).size, l.words.length)
    assert.equal(new Set(l.words.map((w) => w[2])).size, l.words.length)
    for (const [word, pinyin, gloss] of l.words) {
      assert.match(word, /^\p{Script=Han}+$/u)
      assert.match(pinyin, /^[\p{Script=Latin} ']+$/u)
      assert.match(gloss, /[a-z]/i)
    }
    assert.ok(l.items.length >= 5)
    for (const [prompt, meaning, correct, b, c, reason] of l.items) {
      assert.equal(prompt.split('□').length, 2)
      assert.ok(!prompts.has(prompt), prompt)
      prompts.add(prompt)
      assert.equal(new Set([correct, b, c]).size, 3, prompt)
      for (const option of [correct, b, c]) assert.match(option, /^\p{Script=Han}+$/u)
      for (const field of [meaning, reason]) assert.match(field, /[a-z]/i)
    }
  }
})
