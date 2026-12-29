import test from 'node:test'
import assert from 'node:assert/strict'
import { characterIndex, units } from '../public/sin123.js'

test('SIN 123 navigates to the start of each section in the scanned PDF', () => {
  // The book restarts the printed page count after the introduction.
  assert.deepEqual(
    units.map((u) => u.start - 17),
    [1, 6, 12, 18, 25, 32, 39, 48, 55, 63, 71, 79, 87, 95, 104],
  )
  assert.deepEqual(
    units.map((u) => u.exercise),
    [20, 26, 31, 38, 45, 52, 59, 67, 75, 83, 91, 99, 108, 115, 124],
  )
  assert.deepEqual(
    units.map((u) => u.writing),
    [21, 27, 32, 40, 47, 53, 62, 70, 78, 85, 94, 101, 110, 118, 127],
  )
  for (const [i, u] of units.entries()) {
    assert.equal(u.id, i + 1)
    assert.equal(u.end + 1, units[i + 1]?.start ?? 130)
    assert.ok(u.start < u.exercise && u.exercise < u.writing && u.writing <= u.end)
    // Unit 13 starts on page 132 and continues on 133.
    assert.equal(u.answers, i < 4 ? 130 : i < 8 ? 131 : i < 13 ? 132 : 133)
    assert.ok(u.title && u.aim && u.radicals)
  }
})

test('SIN 123 covers every standalone character once, plus the introductory numerals', () => {
  const numerals = '一二三四五六七八九十'
  const taught = units.map((u) => u.chars).join('')
  assert.equal(taught.length, 219)
  assert.equal(new Set(taught).size, 219)
  assert.deepEqual(new Set(Object.keys(characterIndex)), new Set(numerals + taught))
  for (const c of numerals) assert.equal(characterIndex[c][2], 12)
  assert.deepEqual(characterIndex['女'], ['nǚ', 'woman', 19])
  assert.deepEqual(characterIndex['烟'], ['yān', 'smoke', 124])
  for (const u of units) {
    for (const c of u.chars) {
      const [pinyin, gloss, page] = characterIndex[c]
      assert.match(pinyin, /^\p{Script=Latin}+$/u)
      assert.match(gloss, /[a-z]/i)
      assert.ok(page >= u.start && page <= u.exercise, c)
    }
    assert.equal(new Set(u.focus.map(([c]) => c)).size, 6)
    for (const [c, pinyin, gloss] of u.focus) {
      assert.ok(u.chars.includes(c))
      assert.deepEqual(characterIndex[c].slice(0, 2), [pinyin, gloss])
    }
  }
})
