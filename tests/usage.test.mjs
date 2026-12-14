import test from 'node:test'
import assert from 'node:assert/strict'
import { usagePairs, usageItems, usageItem } from '../public/usage.js'
import { pairs } from '../public/material.js'
import { missesFor } from '../public/study.js'

test('word usage and character contrasts have independent, stable review IDs', () => {
  const characters = pairs.flatMap(([a, , , b]) => [a, b])
  const ids = usageItems.map((item) => item.id)
  assert.equal(usagePairs.length, 10)
  assert.equal(new Set(ids).size, 20)
  for (const id of ids) {
    assert.match(id, /^usage-[a-z]+-[a-z]+$/)
    assert.ok(!characters.includes(id))
    assert.equal(usageItem(id).id, id)
  }
  assert.equal(usageItem('他'), undefined)
  const [a, b] = usagePairs.find((pair) => pair.key === 'pronoun').items
  const log = [
    ['他', false],
    [a.id, false],
    [b.id, false],
    [a.id, true],
  ].map(([id, right]) => ({ kind: 'Confusing words', id, right }))
  assert.deepEqual(missesFor(log), [
    ['Confusing words', b.id],
    ['Confusing words', '他'],
  ])
})

test('every contrast has examples and fresh sentence completions in both directions', () => {
  for (const { items, note } of usagePairs) {
    const [a, b] = items
    assert.notEqual(a.word, b.word)
    assert.equal(a.word, b.other)
    assert.equal(b.word, a.other)
    for (const item of items) {
      assert.ok(note.includes(item.word))
      assert.ok(item.example.includes(item.word))
      assert.match(item.translation, /[a-z]/)
      assert.match(item.prompt, /[a-z]/)
      assert.ok(item.pinyin && item.meaning)
      assert.equal(item.gap.split('___').length, 2)
      assert.equal(item.gap.replace('___', item.word), item.sentence)
      assert.notEqual(item.example, item.sentence)
    }
  }
})
