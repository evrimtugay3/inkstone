import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../public/sin107.js'
import { validCourseBooks } from '../public/classes.js'
import {
  sentenceFor,
  normalizedSentence,
  matchesSentence,
  scrambleChunks,
  labId,
  gradeLab,
  labOrder,
} from '../public/syntax-lab.js'

test('every lab model, English prompt, and explanation follows its source question', () => {
  let total = 0
  for (const { key, items } of lessons) {
    for (const [i, [gap, prompt, fill, , , why]] of items.entries()) {
      const row = sentenceFor(key, i)
      assert.equal(row.answer, gap.replace('□', fill))
      assert.equal(row.prompt, prompt)
      assert.equal(row.why, why)
      assert.equal(row.chunks.join(''), normalizedSentence(row.answer))
      assert.ok(
        row.chunks.length >= 3 && row.chunks.every((chunk) => /^[\p{Script=Han}]+$/u.test(chunk)),
      )
      assert.ok(row.alternatives.length > 0)
      const accepted = [row.answer, ...row.alternatives]
      assert.equal(new Set(accepted.map(normalizedSentence)).size, accepted.length)
      for (const candidate of accepted) {
        assert.ok(matchesSentence(key, i, ' “ ' + candidate + '。” '))
        assert.ok(!matchesSentence(key, i, candidate + ' 还是'))
      }
      total++
    }
  }
  assert.equal(total, 150)
})

test('word banks preserve repeated chunks and never start with any accepted answer', () => {
  for (const { key, items } of lessons) {
    for (const i of items.keys()) {
      const pieces = sentenceFor(key, i).chunks.sort()
      for (const seed of [0, 1, 23, 99, 213120, 12345678, 2147483647]) {
        const bank = scrambleChunks(key, i, seed)
        assert.deepEqual(bank, scrambleChunks(key, i, seed))
        assert.equal(matchesSentence(key, i, bank.join('')), false)
        assert.deepEqual(bank.sort(), pieces)
      }
    }
  }
  assert.equal(scrambleChunks(30, 2, 1).filter((x) => x === '了').length, 1)
  assert.equal(scrambleChunks(25, 3, 1).filter((x) => x === '了').length, 2)
})

test('sentence matching allows time before the subject and rejects changed meanings', () => {
  assert.ok(matchesSentence(14, 0, '我昨天买了三个苹果。'))
  assert.ok(matchesSentence(14, 0, '昨天，我 买了 三个 苹果！'))
  assert.ok(matchesSentence(14, 0, '昨天我买了３个苹果'))
  assert.ok(matchesSentence(27, 3, '我姐姐比我走得快'))
  assert.ok(matchesSentence(15, 4, '我们是2024年5月6日认识的。'))
  for (const input of [
    '',
    '？！',
    '我昨天买了两个苹果。',
    '昨天我三个苹果买了',
    '我昨天买了三个苹果1',
    '我昨天买了三个苹果abc',
    '我昨天买了三个苹果🍎',
  ]) {
    assert.ok(!matchesSentence(14, 0, input))
  }
})

test('guided attempts do not alter mastery, and misses reappear before untried items', () => {
  const day = '2027-05-14',
    next = '2027-05-15'
  const good = gradeLab(undefined, true, false, day)
  const recovered = gradeLab(good, true, false, next)
  const missed = gradeLab(recovered, false, false, next)
  assert.equal(gradeLab(undefined, true, true, day), undefined)
  assert.equal(gradeLab(good, true, true, next), good)
  assert.equal(gradeLab(good, false, true, next), good)
  assert.deepEqual(good, { hits: 1, misses: 0, streak: 1, last: day })
  assert.deepEqual(missed, { hits: 2, misses: 1, streak: 0, last: next })
  const lab = {
    [labId('builder', 1, 0)]: good,
    [labId('builder', 1, 2)]: missed,
    [labId('translate', 1, 4)]: missed,
    [labId('translate', 30, 4)]: recovered,
  }
  assert.deepEqual(labOrder(lab, 'builder', 1), [2, 1, 3, 4, 0])
  assert.deepEqual(labOrder(lab, 'translate', 1), [4, 0, 1, 2, 3])
  assert.deepEqual(labOrder(lab, 'builder', 16), [0, 1, 2, 3, 4])
  assert.ok(validCourseBooks({ sin107: { lab } }))
})
