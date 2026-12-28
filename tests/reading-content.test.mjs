import { level2Headwords } from '../public/level2-list.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { headwords } from '../public/lexicon.js'
import { courseReadings as readings } from '../public/readings.js'

const originalIds = ['morning', 'lunch', 'cat', 'rain', 'shop', 'movie']

test('existing reading IDs and the first comprehension question work in review plans', () => {
  assert.deepEqual(
    readings.slice(0, originalIds.length).map((r) => r.id),
    originalIds,
  )
  for (const { id, question, answer, other, evidence, questions } of readings) {
    assert.deepEqual({ question, answer, other, evidence }, questions[0], id)
  }
})

test('each reading has a grade, a genre, a short hook and a complete passage', () => {
  const grades = ['Starter', 'Core', 'Stretch']
  const genres = ['Story', 'Dialogue']
  const secondGenres = [...genres, 'Diary', 'Letter', 'Messages', 'Campus']
  for (const level of grades) {
    for (const genre of genres) {
      assert.ok(
        readings.some((r) => r.level === level && r.genre === genre),
        level + ' ' + genre,
      )
    }
  }
  for (const { id, level, genre, title, topic, intro, lines } of readings) {
    assert.ok(
      level === 'HSK 2'
        ? secondGenres.includes(genre)
        : grades.includes(level) && genres.includes(genre),
      id,
    )
    assert.ok(title.trim() && topic.trim(), id)
    assert.match(intro, /^[A-Z].{1,99}$/, id)
    const minimum = level === 'HSK 2' ? 3 : originalIds.includes(id) ? 4 : 5
    const endings = lines.flatMap(({ tokens }) => tokens.filter((t) => /[。？！]/u.test(t)))
    assert.ok(lines.length >= minimum && endings.length >= minimum && endings.length <= 10, id)
  }
})

test('the pinyin in every line covers the linked vocabulary in order', () => {
  const pronunciation = new Map([...level2Headwords, ...headwords])
  // Keep ü distinct from u, but allow connected speech to change tones and word spacing.
  const spelling = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/u\u0308/g, 'v')
      .replace(/[^a-z]/g, '')
  for (const { id, lines } of readings) {
    for (const { tokens, py } of lines) {
      const label = id + ' ' + tokens.join('')
      assert.equal(py.normalize('NFC'), py, label)
      assert.match(py.normalize('NFD'), /[\u0300\u0301\u0304\u030c]/, label)
      assert.equal(spelling(py), spelling(tokens.map((t) => pronunciation.get(t)).join('')), label)
    }
  }
})
