import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons, related, lessonAt } from '../public/sin107.js'
import {
  patterns,
  findPatterns,
  grammarTopics,
  exampleParts,
  exampleText,
} from '../public/syntax-grammar.js'

test('every Standard Course lesson opens its own study notes and a matching second level', () => {
  assert.deepEqual(
    patterns.map((p) => p.lesson),
    lessons,
  )
  assert.equal(patterns.length, 30)
  assert.equal(new Set(patterns.map((p) => p.title)).size, 15)
  assert.equal(new Set(patterns.map((p) => p.note.title)).size, 30)
  for (const { lesson, other, contrast, topic, title, note } of patterns) {
    const pair = patterns[other.key - 1]
    assert.equal(related(lesson), other)
    assert.equal(pair.other, lesson)
    assert.notEqual(lesson.level, other.level)
    assert.equal(lessonAt(lesson.level, lesson.notes), lesson)
    assert.equal(pair.contrast, contrast)
    assert.equal(pair.topic, topic)
    assert.equal(pair.title, title)
    assert.ok(contrast.length > 50)
    assert.match(note.formula, /\p{Script=Han}/u)
    assert.ok(note.tip.length > 30 && note.use.length > 40)
  }
})
test('all sixty examples have Chinese highlighting, a plain audio cue, pinyin and English', () => {
  const lines = patterns.flatMap(({ note }) => [note.model, note.extra])
  const seen = new Set()
  for (const [line, py, en] of lines) {
    const parts = exampleParts(line)
    assert.ok(parts.length >= 3 && parts.length % 2 === 1, line)
    for (const focus of parts.filter((_, i) => i % 2)) assert.match(focus, /^\p{Script=Han}+$/u)
    const text = exampleText(line)
    assert.equal(text, parts.join(''))
    assert.doesNotMatch(text, /\[|\]|［|］/)
    assert.match(text, /\p{Script=Han}/u)
    assert.match(py, /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/iu)
    assert.doesNotMatch(py, /\p{Script=Han}/u)
    assert.match(en, /[a-z]/i)
    seen.add(text)
  }
  assert.equal(seen.size, 60)
})
test('grammar search handles tones, Chinese, English, lesson labels and combined filters', () => {
  const keys = (...params) => findPatterns(...params).map((item) => item.lesson.key)
  assert.equal(findPatterns().length, 30)
  for (const level of [1, 2]) {
    assert.equal(findPatterns('', level).length, 15)
    const byTopic = grammarTopics.flatMap((t) => findPatterns('', level, t))
    assert.equal(byTopic.length, 15)
    assert.equal(new Set(byTopic).size, 15)
    assert.ok(byTopic.every((p) => p.lesson.level === level))
  }
  for (const term of ['xie de', 'XiĚ DE', 'xie3de5', '写得']) assert.deepEqual(keys(term), [27])
  assert.deepEqual(keys('nǐ hǎo'), [1])
  assert.deepEqual(keys('ni3hao3'), [1])
  assert.deepEqual(keys('HSK 2 · L07'), [22])
  assert.deepEqual(keys('比', 1), [])
  assert.deepEqual(keys('比', 2, 'Actions'), [27])
  assert.deepEqual(keys('distance', 2), [22])
  assert.deepEqual(keys('zzqq'), [])
})
