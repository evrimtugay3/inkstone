import assert from 'node:assert/strict'
import test from 'node:test'
import { grammar } from '../public/material.js'
import { grammarBank, grammarById, grammarQuestions } from '../public/grammar-bank.js'

const hanzi = /^[\p{Script=Han}，、。！？]+$/u
const types = ['match', 'gap', 'correct', 'usage', 'order']
const plain = (zh) => zh.replace(/\p{P}/gu, '')

test('all lesson links and legacy notebook IDs resolve to the original questions', () => {
  assert.deepEqual(
    grammarBank.map((g) => g.id),
    grammar.map((row) => row[0]),
  )
  assert.equal(grammarById.size, 89)
  assert.equal(grammarQuestions.size, 445)
  assert.deepEqual(
    [1, 2].map((level) => grammarBank.filter((g) => g.level === level).length),
    [34, 55],
  )
  for (const [id, title, pattern, note, zh, py, en, prompt, answer, other] of grammar) {
    const g = grammarById.get(id)
    assert.equal(encodeURIComponent(id), id)
    assert.equal(g.level, id.startsWith('l2-') ? 2 : 1)
    assert.deepEqual([g.title, g.pattern, g.note], [title, pattern, note])
    assert.deepEqual(g.examples[0], { zh, py, en })
    const original = grammarQuestions.get(id)
    assert.equal(original, g.items[0])
    assert.deepEqual([original.prompt, original.answer, original.other], [prompt, answer, other])
  }
})

test('each lesson teaches with two bilingual examples, marked pinyin and a distinct tip', () => {
  const tips = new Set()
  for (const { id, note, tip, examples } of grammarBank) {
    assert.equal(examples.length, 2, id)
    assert.notEqual(tip, note, id)
    assert.match(tip, /[A-Za-z]/, id)
    assert.ok(!tips.has(tip), id)
    tips.add(tip)
    assert.notEqual(plain(examples[0].zh), plain(examples[1].zh), id)
    for (const { zh, py, en } of examples) {
      assert.match(zh, hanzi, id)
      assert.match(py.normalize('NFD'), /[\u0300\u0301\u0304\u030c]/u, id)
      assert.doesNotMatch(py, /[\p{Script=Han}0-9]/u, id)
      assert.match(en, /[A-Za-z]/, id)
      for (const line of [zh, py, en, tip]) assert.equal(line, line.trim(), id)
    }
  }
})

test('each exercise has a stable review key, its own answer and shuffle-safe feedback', () => {
  const seen = new Set()
  for (const g of grammarBank) {
    assert.deepEqual(
      g.items.map((q) => q.type),
      types,
      g.id,
    )
    for (const q of g.items) {
      assert.equal(q.lesson, g.id)
      assert.equal(q.id, q.type === 'match' ? g.id : g.id + '~' + q.type)
      assert.equal(encodeURIComponent(q.id), q.id)
      assert.equal(grammarQuestions.get(q.id), q)
      assert.match(q.prompt, /[A-Za-z]/, q.id)
      assert.match(q.explanation, /[A-Za-z]/, q.id)
      if (q.type !== 'match') assert.ok(![g.tip, g.note].includes(q.explanation), q.id)
      if (q.type === 'usage')
        assert.doesNotMatch(
          q.explanation,
          /\b(first|second) (option|choice|answer|sentence)\b/i,
          q.id,
        )
      assert.match(q.answer, hanzi, q.id)
      assert.match(q.solution, hanzi, q.id)
      assert.ok(!seen.has(plain(q.solution)), q.id)
      seen.add(plain(q.solution))
      if (q.type !== 'gap') assert.equal(q.solution, q.answer, q.id)
      if (q.type !== 'order') {
        assert.deepEqual(q.tiles, [], q.id)
        assert.match(q.other, hanzi, q.id)
        assert.notEqual(plain(q.answer), plain(q.other), q.id)
      }
      if (!['gap', 'correct'].includes(q.type)) assert.equal(q.zh, '', q.id)
    }
  }
})

test('the gap reconstructs the worked example and corrections supply two fresh choices', () => {
  for (const g of grammarBank) {
    const [, gap, correction] = g.items
    assert.equal(gap.zh.split('___').length, 2, g.id)
    assert.equal(gap.zh.replace('___', gap.answer), g.examples[1].zh, g.id)
    assert.equal(gap.solution, g.examples[1].zh, g.id)
    assert.equal(gap.prompt, g.examples[1].en, g.id)
    assert.match(gap.zh.replace('___', gap.other), hanzi, g.id)
    assert.match(correction.zh, hanzi, g.id)
    assert.notEqual(plain(correction.zh), plain(correction.answer), g.id)
    assert.notEqual(plain(correction.zh), plain(correction.other), g.id)
  }
})

test('order tiles form complete, punctuated sentences without a hidden separator', () => {
  for (const { items, id } of grammarBank) {
    const { tiles, answer, other } = items.at(-1)
    assert.ok(tiles.length >= 3, id)
    assert.equal(tiles.join(''), answer, id)
    assert.equal(other, '', id)
    assert.match(answer, /[。！？]$/u, id)
    for (const tile of tiles) assert.match(tile, /\p{Script=Han}/u, id)
  }
})
