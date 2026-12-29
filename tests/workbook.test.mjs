import assert from 'node:assert/strict'
import test from 'node:test'
import { units, characterIndex } from '../public/sin123.js'
import { questionsFor } from '../public/workbook.js'

const targets = units.flatMap((u) => [...u.chars])
const rounds = [0, 1, 2, 3, 4].map((seed) => questionsFor(targets, seed))
const all = rounds.flat()
const numeral = '一二三四五六七八九十'

test('all 219 targets rotate through exercises with a single correct choice and a lesson link', () => {
  for (const row of rounds) {
    assert.deepEqual(
      row.map((q) => q.char),
      targets,
    )
    for (const q of row) {
      assert.ok(units[q.unit - 1].chars.includes(q.char))
      const [py, , page] = characterIndex[q.char]
      assert.equal(q.page, page)
      assert.equal(new Set(q.choices).size, 4)
      assert.equal(q.choices.length, 4)
      assert.ok(q.choices.every((c) => typeof c === 'string' && c.trim().length))
      assert.ok(q.choices.includes(q.answer))
      assert.ok(q.prompt.includes('?') || q.prompt.endsWith('.'))
      assert.ok(q.explain.includes(q.char) && q.explain.includes(py))
      assert.doesNotMatch(q.explain, /undefined|null/)
    }
  }
  const count = (kind) => new Set(all.filter((q) => q.kind === kind).map((q) => q.char)).size
  for (const kind of ['Meaning', 'Pinyin', 'Recognition']) assert.equal(count(kind), 219)
  assert.equal(count('In context'), 213)
  assert.equal(count('Components'), 117)
})

test('unit practice and the 1–13 final never introduce a later character or a later radical', () => {
  const scoped = new Set(numeral)
  for (const u of units) {
    for (const c of u.chars + u.radicals) scoped.add(c)
    for (const q of all.filter((q) => q.unit === u.id)) {
      const hanzi =
        [q.cue, q.prompt, q.explain, ...q.choices].join('').match(/\p{Script=Han}/gu) || []
      for (const h of hanzi) assert.ok(scoped.has(h), JSON.stringify(q))
    }
  }
  assert.equal(
    all.filter((q) => q.unit <= 13).every((q) => q.page < 112),
    true,
  )
})

test('context, components and tone feedback match the correct answers', () => {
  const base = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300\u0301\u0304\u030C]/gu, '')
      .normalize('NFC')
  for (const q of all) {
    if (q.kind === 'In context') {
      assert.equal(q.answer, q.char)
      assert.equal(q.cue.split('□').length, 2)
      assert.ok(!q.cue.includes(q.char))
      assert.ok(q.explain.includes(q.cue.replace('□', q.answer)))
    } else if (q.kind === 'Pinyin') {
      assert.equal(q.cue, q.char)
      assert.equal(q.answer, characterIndex[q.char][0])
      assert.ok(q.choices.every((py) => base(py) === base(q.answer)))
      assert.match(q.explain, /tone\./)
    } else if (q.kind === 'Recognition') {
      assert.equal(q.answer, q.char)
      assert.equal(q.cue, characterIndex[q.char][0])
    } else if (q.kind === 'Meaning') {
      assert.equal(q.cue, q.char)
      assert.ok(q.explain.includes(q.answer))
      assert.ok(q.choices.every((c) => !/\p{Script=Han}/u.test(c)))
    } else {
      assert.equal(q.kind, 'Components')
      assert.ok(!q.choices.includes(q.cue))
      assert.ok(q.explain.includes(q.answer))
      assert.ok(!q.choices.includes('口') || !q.choices.includes('囗'))
    }
  }
  const part = (c) => all.find((q) => q.char === c && q.kind === 'Components').answer
  assert.deepEqual([...'汉冰快他们问闻'].map(part), ['氵', '冫', '忄', '亻', '亻', '门', '门'])
  assert.deepEqual([...'给钱'].map(part), ['纟', '钅'])
})

test('a saved seed regenerates identical choices for resumed and repeated targets', () => {
  const input = Object.freeze([...'他她人人好种想女'])
  for (const seed of [-1, 0, 1, 5, 93214, 1943829132829]) {
    const result = questionsFor(input, seed)
    assert.deepEqual(
      result.map((q) => q.char),
      input,
    )
    assert.deepEqual(result, questionsFor([...input], seed))
    assert.notDeepEqual(result, questionsFor(input, seed + 1))
  }
  assert.deepEqual(questionsFor([], 1), [])
  assert.throws(() => questionsFor(['unknown'], 0), RangeError)
})
