import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../public/sin107-1.js'

test('SIN 107 HSK 1 opens each scanned section and stops before the vocabulary appendix', () => {
  // The first lesson starts at printed page 2. The first two lessons use pinyin drills.
  assert.deepEqual(
    lessons.map((l) => l.start - 19),
    [2, 8, 14, 22, 30, 40, 48, 56, 64, 72, 82, 90, 98, 104, 112],
  )
  assert.deepEqual(
    lessons.map((l) => l.notes),
    [22, 28, 34, 42, 51, 61, 69, 77, 85, 93, 103, 111, 119, 125, 133],
  )
  assert.deepEqual(
    lessons.map((l) => l.exercises),
    [23, 29, 35, 43, 52, 62, 70, 78, 86, 94, 104, 112, 120, 127, 134],
  )
  for (const [i, lesson] of lessons.entries()) {
    assert.equal(lesson.id, i + 1)
    assert.equal(lesson.end + 1, lessons[i + 1]?.start ?? 139)
    assert.ok(
      lesson.start < lesson.notes &&
        lesson.notes < lesson.exercises &&
        lesson.exercises <= lesson.end,
    )
  }
})

test('SIN 107 HSK 1 gives every lesson a study cue, pronunciation and reusable practice', () => {
  const prompts = new Set()
  for (const { title, zh, aim, pattern, words, items } of lessons) {
    assert.match(title, /[a-z]/i)
    assert.match(zh, /^\p{Script=Han}+$/u)
    assert.match(aim, /[a-z]/i)
    assert.match(pattern, /\p{Script=Han}/u)
    assert.ok(words.length >= 6)
    assert.equal(new Set(words.map(([word]) => word)).size, words.length)
    for (const [word, pinyin, gloss] of words) {
      assert.match(word, /^\p{Script=Han}+$/u)
      assert.match(pinyin, /^[\p{Script=Latin} '’]+$/u)
      assert.match(gloss, /[a-z]/i)
    }
    assert.ok(items.length >= 5)
    for (const [prompt, translation, answer, other, third, explanation] of items) {
      assert.equal(prompts.has(prompt), false, prompt)
      prompts.add(prompt)
      assert.equal(prompt.split('□').length, 2, prompt)
      assert.match(translation, /[a-z]/i)
      assert.match(explanation, /[a-z]/i)
      const choices = new Set([answer, other, third])
      assert.equal(choices.size, 3, prompt)
      for (const option of choices) assert.match(option, /^\p{Script=Han}+$/u)
    }
  }
})
