import assert from 'node:assert/strict'
import test from 'node:test'
import { catalog, examples } from '../public/glossary.js'
import { heritageWords } from '../public/heritage.js'
import { wordKey, levels } from '../public/levels.js'
import { courseReadings, readings } from '../public/readings.js'
import { editionKeys, findBooks, readingStats, sequenceFor } from '../public/shelves.js'

const index = new Map(catalog.map((w) => [wordKey(w), w]))
const added = readings.filter((b) => /^(one|two|life|heritage)-/.test(b.id))
const keys = (b) =>
  b.lines.flatMap((l) => editionKeys(b, l.tokens)).filter((k) => /\p{Script=Han}/u.test(k))

test('50 new readers keep the original 75 titles and review targets distinct', () => {
  // Saved positions and older review plans reference these IDs. The existing
  // dialogue and edition tests check the other 49 pre-2.11 IDs.
  const original = readings.filter((b) => !added.includes(b))
  assert.equal(original.length, 75)
  assert.equal(original.flatMap((p) => p.lines).length, 504)
  assert.deepEqual(
    original.filter((b) => b.course === 'HSK 1').map((b) => b.id),
    (
      'morning lunch cat rain shop movie breakfast names snow apples bookshop seat call train ' +
      'clothes teacher song tea bookcat lostphone visit taxi lunchbox readingclub letter reunion'
    ).split(' '),
  )
  assert.equal(added.length, 50)
  for (const field of ['title', 'intro'])
    assert.equal(new Set(readings.map((p) => p[field])).size, 125)
  assert.equal(new Set(added.map((p) => p.zhTitle)).size, 50)
  assert.equal(added.flatMap((p) => p.lines).length, 341)
  assert.equal(added.flatMap((p) => p.questions).length, 150)
  const byGenre = Object.fromEntries(
    Object.entries(Object.groupBy(added, (b) => b.genre)).map(([g, books]) => [g, books.length]),
  )
  assert.deepEqual(byGenre, {
    Story: 25,
    Diary: 3,
    Letter: 2,
    Messages: 5,
    Campus: 5,
    History: 5,
    Culture: 5,
  })
  for (const [level, count] of [
    ['HSK 1', 10],
    ['HSK 2', 15],
  ]) {
    const stories = added.filter((b) => b.genre === 'Story' && b.course === level)
    assert.equal(stories.length, count)
    assert.ok(stories.every((b) => findBooks({ level, section: 'stories' }).includes(b)))
  }
  for (const page of added) {
    const { id, lines, questions } = page
    assert.match(page.zhTitle, /\p{Script=Han}/u, id)
    assert.ok(lines.length >= 5, id)
    assert.equal(new Set(questions.map((q) => q.evidence)).size, 3, id)
    assert.equal(new Set(questions.map((q) => q.question)).size, 3, id)
    for (const q of questions) {
      assert.match(q.question, /\?$/, id)
      assert.match(q.answer, /^\p{Script=Han}+$/u, id)
      assert.match(q.other, /^\p{Script=Han}+$/u, id)
      assert.notEqual(q.answer, q.other, id)
      assert.ok(lines[q.evidence]?.tokens.join('').includes(q.answer), id)
    }
  }
})

test('each course includes every syllabus sense for its level in the passages themselves', () => {
  const seen = new Set()
  for (const level of [1, 2]) {
    const pages = courseReadings.filter((b) => b.course === 'HSK ' + level)
    const used = new Set(pages.flatMap(keys))
    const expected = Object.keys(levels).filter((k) => levels[k] === level)
    assert.equal(expected.length, level === 1 ? 300 : 200)
    assert.deepEqual(new Set([...used].filter((k) => levels[k] === level)), new Set(expected))
    for (const k of used) {
      assert.ok(levels[k] <= level, k)
      seen.add(k)
    }
    for (const page of pages.filter((b) => added.includes(b)))
      assert.ok(
        keys(page).some((k) => levels[k] === level),
        page.id,
      )
  }
  assert.equal(seen.size, 500)
})

test('reading coverage distinguishes all three HSK 2 homographs without showing internal IDs', () => {
  for (const [id, base, sense] of [
    ['two-trip-table', '点', '点~336'],
    ['two-flowers', '花', '花~358'],
    ['two-bird-book', '过', '过~351'],
  ]) {
    const page = added.find((b) => b.id === id)
    const line = page.lines.find((l) => editionKeys(page, l.tokens).includes(sense))
    assert.ok(line, id)
    assert.ok(line.tokens.includes(base))
    const initial = readingStats(page, index, { ['Words|' + base]: { level: 2 } })
    assert.ok(
      initial.fresh.some((w) => wordKey(w) === sense),
      id,
    )
    const after = readingStats(page, index, {
      ['Words|' + base]: { level: 2 },
      ['Words|' + sense]: { level: 1 },
    })
    assert.equal(after.known, initial.known + 1)
    assert.equal(after.total, initial.total)
    assert.ok(!after.fresh.some((w) => wordKey(w) === sense))
  }
})

// Match full tone-marked syllables, allowing connected speech and unstressed
// classifiers and localizers. Never substitute the other reading of 过.
const compact = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
const variants = {
  一: ['yí', 'yì'],
  不: ['bú'],
  个: ['ge'],
  上: ['shang'],
  里: ['li'],
  那边: ['nàbian'],
  后面: ['hòumian'],
}
test('pinyin tracks the resolved card senses and token order on every new line', () => {
  for (const page of added)
    for (const { tokens, py, en } of page.lines) {
      const label = page.id + ' ' + tokens.join('')
      assert.equal(py.normalize('NFC'), py, label)
      assert.match(en, /[A-Za-z]/, label)
      assert.ok(!tokens.join('').includes('~'), label)
      let remaining = compact(py)
      for (const [i, key] of editionKeys(page, tokens).entries()) {
        if (/^\p{P}$/u.test(tokens[i])) continue
        const word = index.get(key)
        assert.equal(word?.hanzi, tokens[i], label)
        const choices = [compact(word.pinyin), ...(variants[key] || [])]
        const match = choices.find((s) => remaining.startsWith(s))
        assert.ok(match, label + ' · ' + key + ' · ' + py)
        remaining = remaining.slice(match.length)
      }
      assert.equal(remaining, '', label)
    }
})

test('chapter numbering, message threads and campus selections remain searchable by level', () => {
  for (const [section, count] of [
    ['messages', 5],
    ['letters', 5],
    ['campus', 5],
    ['series', 7],
  ]) {
    assert.equal(findBooks({ section, level: 'HSK 2' }).length, count)
  }
  for (const page of added) {
    if (page.series) {
      const group = sequenceFor(page.id)
      assert.equal(group.title, page.series)
      assert.equal(group.ids[page.chapter - 1], page.id)
      assert.ok(findBooks({ query: page.series }).includes(page))
    }
    if (page.genre === 'Messages') {
      assert.ok(
        page.lines.every((l) => l.speaker?.trim() && !l.audio),
        page.id,
      )
      assert.equal(new Set(page.lines.map((l) => l.speaker)).size, 2, page.id)
    } else {
      assert.ok(
        page.lines.every((l) => !l.speaker),
        page.id,
      )
    }
  }
})

test('heritage readings cite distinct sources and give each new glossary word an example', () => {
  const pages = findBooks({ section: 'heritage' })
  assert.equal(pages.length, 10)
  assert.equal(new Set(pages.map((b) => b.source)).size, 10)
  assert.equal(findBooks({ section: 'heritage', level: 'HSK 2' }).length, 0)
  const vocabulary = new Set(heritageWords.map(wordKey))
  assert.equal(vocabulary.size, 42)
  for (const page of pages) {
    assert.equal(page.course, '')
    assert.match(page.source, /^https:\/\/(?:whc|ich)\.unesco\.org\/en\//)
    assert.ok(page.context.length > 40)
    assert.ok(
      keys(page).some((k) => vocabulary.has(k)),
      page.id,
    )
  }
  for (const key of vocabulary) {
    const entry = index.get(key)
    assert.equal(entry.topic, 'Library', key)
    assert.ok(entry.english && entry.pinyin && entry.traditional, key)
    const example = examples.get(key)
    assert.ok(
      pages.some((b) => b.id === example?.id),
      key,
    )
  }
})
