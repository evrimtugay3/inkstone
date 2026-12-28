import { examples } from '../public/glossary.js'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { beforeEach, test } from 'node:test'
import { hasRecording, play, playNarration } from '../public/audio.js'
import { readingChecks, validCollection } from '../public/collection.js'
import { wordKey } from '../public/levels.js'
import { readings } from '../public/readings.js'
import {
  courseLevel,
  editionKeys,
  findBooks,
  lastRead,
  nextRead,
  progress,
  readingStats,
  sequenceFor,
} from '../public/shelves.js'
import { deck, record, state } from '../public/study.js'

const book = (id) => readings.find((b) => b.id === id)
const words = new Map(deck().map((w) => [wordKey(w), w]))
const featured = book('world-0087')
const metrics = new Map(readings.map((b) => [b.id, readingStats(b, words, {})]))
const find = (options) => findBooks(options, metrics)
const initial = structuredClone(state)
beforeEach(() => {
  for (const key of Object.keys(state)) delete state[key]
  Object.assign(state, structuredClone(initial))
})

test('all 125 readings have unique review IDs and each answer can be found on its cited line', () => {
  assert.equal(readings.length, 125)
  assert.equal(new Set(readings.map((p) => p.id)).size, 125)
  assert.equal(new Set(readings.flatMap(readingChecks)).size, 375)
  for (const page of readings) {
    assert.deepEqual(readingChecks(page), [page.id, page.id + '~1', page.id + '~2'])
    for (const { answer, other, evidence } of page.questions) {
      assert.notEqual(answer, other)
      assert.ok(
        Number.isInteger(evidence) && page.lines[evidence]?.tokens.join('').includes(answer),
        page.id,
      )
    }
  }
  const lines = readings.flatMap((p) => p.lines)
  assert.equal(lines.length, 845)
  assert.equal(lines.filter((l) => l.image).length, 168)
  assert.equal(lines.filter((l) => l.audio).length, 110)
  assert.equal(readings.filter((p) => p.credit).length, 20)
  for (const p of readings.filter((p) => p.credit)) {
    assert.ok(p.credit.source && p.credit.author && p.credit.translator && p.credit.illustrator)
    assert.match(p.credit.license, /^CC BY [34]\.0$/)
    assert.ok(
      p.lines.every((l) => l.image && l.alt && Boolean(l.audio) === Boolean(p.credit.narrator)),
    )
  }
})

test('each reading links every Han token to a card and a bundled local audio file', async (t) => {
  // Capture the actual asset URLs chosen by the player, including exceptional filenames.
  const original = globalThis.Audio
  t.after(() => {
    if (original) globalThis.Audio = original
    else delete globalThis.Audio
  })
  let path
  globalThis.Audio = class {
    constructor(src) {
      path = src
    }
    async play() {
      this.onended()
    }
  }
  const used = new Set()
  for (const page of readings) {
    const keys = new Set()
    for (const { tokens, audio } of page.lines) {
      const resolved = editionKeys(page, tokens)
      assert.equal(resolved.length, tokens.length)
      tokens.forEach((token, i) => {
        if (!/\p{Script=Han}/u.test(token)) return
        const key = resolved[i]
        const word = words.get(key)
        assert.equal(word?.hanzi, token, page.id + ' ' + key)
        assert.ok(word.pinyin && word.english, key)
        keys.add(key)
        used.add(key)
      })
      if (audio) {
        assert.ok(await playNarration(audio))
        assert.equal(path, audio)
        assert.ok(statSync(new URL('../public' + path, import.meta.url)).size > 0)
      }
    }
    const info = metrics.get(page.id)
    assert.deepEqual(info.list.map(wordKey), [...keys])
    assert.equal(info.total, keys.size)
  }
  for (const word of words.values()) {
    if (word.topic === 'Library') assert.ok(used.has(wordKey(word)), wordKey(word))
  }
  for (const key of used) {
    assert.ok(hasRecording(key), key)
    assert.ok(await play(key), key)
    assert.match(path, /^file:.*\/audio\/[a-z0-9-]+\.mp3$/i)
    assert.ok(statSync(new URL(path)).size > 0, key)
    if (key === '只') assert.ok(path.endsWith('/53ea.mp3'))
    if (key === '只~only') assert.ok(path.endsWith('/53ea-only.mp3'))
  }
  assert.equal(await playNarration('https://example.org/extra.mp3'), false)
  assert.equal(await playNarration('/books/../private/file.mp3'), false)
})

test('a repeated line counts once per word and only successful vocabulary reviews count as familiar', () => {
  const baseline = readingStats(featured)
  assert.equal(baseline.total, 21)
  assert.equal(baseline.known, 0)
  assert.equal(baseline.percent, 0)
  const grade = (kind, key, rating) => record(kind, key, rating !== 'Again', '', 0, rating, false)
  grade('Writing', '念', 'Good')
  grade('Reading', featured.id, 'Good')
  assert.equal(readingStats(featured).known, 0)
  grade('Words', '念', 'Good')
  const one = readingStats(featured)
  assert.equal(one.known, 1)
  assert.equal(one.count, 20)
  assert.equal(one.percent, 5)
  assert.ok(!one.fresh.map(wordKey).includes('念'))
  for (const w of one.fresh) grade('Words', wordKey(w), 'Easy')
  const complete = readingStats(featured)
  assert.equal(complete.percent, 100)
  assert.deepEqual(complete.fresh, [])
  grade('Words', '念', 'Again')
  assert.deepEqual(readingStats(featured).fresh.map(wordKey), ['念'])
  assert.equal(readingStats(featured).percent, 95)
})

test('the classifier 只 and the adverb 只 have independent review histories and pronunciations', () => {
  const reviews = { 'Words|只': { level: 3 } }
  const animals = readingStats(book('world-0327'), words, reviews)
  const music = readingStats(book('daily-0024'), words, reviews)
  assert.equal(animals.known, 1)
  assert.equal(music.known, 0)
  assert.equal(animals.list.find((w) => w.hanzi === '只').pinyin, 'zhī')
  assert.equal(music.fresh.find((w) => w.hanzi === '只').pinyin, 'zhǐ')
  reviews['Words|只~only'] = { level: 1 }
  assert.equal(readingStats(book('daily-0024'), words, reviews).known, 1)
})

test('search, sections and level filters compose without labeling supplemental books as HSK coursework', () => {
  for (const query of [
    '我喜欢看书',
    '我喜歡看書',
    'I LIKE TO READ',
    'Wǒ xǐhuan kàn shū',
    'wo3 xi3huan kan4 shu1',
  ]) {
    assert.deepEqual(find({ query }), [featured])
    assert.deepEqual(find({ query, section: 'culture' }), [])
  }
  assert.equal(find({ section: 'illustrated' }).length, 20)
  assert.equal(find({ section: 'culture' }).length, 22)
  assert.equal(find({ section: 'world', level: 'Starter' }).length, 5)
  assert.equal(find({ section: 'daily' }).length, 8)
  assert.equal(find({ section: 'idioms' }).length, 3)
  assert.equal(find({ section: 'tales' }).length, 3)
  assert.equal(find({ level: 'HSK 1' }).length, 36)
  assert.equal(find({ level: 'HSK 2' }).length, 47)
  assert.deepEqual(find({ query: 'HSK2' }), find({ level: 'HSK 2' }))
  assert.deepEqual(find({ query: 'hsk 1' }), find({ level: 'HSK 1' }))
  assert.equal(find({ section: 'course' }).length, 83)
  assert.ok(readings.slice(83).every((page) => !courseLevel(page)))
})

test('sorting uses reading time, title or personal coverage without reordering the source library', () => {
  const original = readings.slice()
  const short = find({ order: 'short' })
  const byName = find({ order: 'title' })
  for (let i = 1; i < readings.length; i++) {
    assert.ok(metrics.get(short[i - 1].id).minutes <= metrics.get(short[i].id).minutes)
    assert.ok(byName[i - 1].title.localeCompare(byName[i].title, 'en') <= 0)
  }
  const personal = new Map(metrics)
  personal.set(featured.id, { ...metrics.get(featured.id), percent: 75 })
  const ranked = findBooks({ order: 'familiar' }, personal)
  assert.equal(ranked[0], featured)
  for (let i = 2; i < ranked.length; i++) {
    assert.ok(personal.get(ranked[i - 1].id).count <= personal.get(ranked[i].id).count)
  }
  assert.deepEqual(readings, original)
})

test('all four chapter books follow chapter order and stop at their own final chapter', () => {
  const bird = ['two-bird-book', 'two-bird-door', 'two-bird-shirt', 'two-bird-flight']
  const trip = ['two-trip-tickets', 'two-trip-table', 'two-trip-watch']
  const shop = ['bookshop', 'seat', 'bookcat', 'readingclub']
  const year = ['culture-newyear', 'culture-boats', 'culture-moon']
  assert.deepEqual(
    find({ section: 'series' }).map((b) => b.id),
    [...bird, ...trip, ...shop, ...year],
  )
  for (const ids of [bird, trip, shop, year]) {
    for (const [i, id] of ids.entries()) {
      assert.deepEqual(sequenceFor(id).ids, ids)
      assert.equal(nextRead(book(id))?.id, ids[i + 1])
    }
  }
  assert.equal(nextRead(featured).id, 'world-0008')
  assert.equal(nextRead(book('hsk2-address')).id, 'two-race')
  assert.equal(nextRead(book('life-shelf')), undefined)
})

test('saved, finished and in-progress shelves overlap only where intended and resume the latest open book', () => {
  const entry = { place: 1, recent: 1, bookmarked: true, finished: false }
  state.shelf = {
    'world-0087': entry,
    'daily-0018': { ...entry, recent: 2, bookmarked: false },
    'culture-moon': { ...entry, recent: 3, finished: true },
    morning: { ...entry, recent: 0, place: 0 },
  }
  assert.ok(validCollection(state))
  assert.equal(lastRead().id, 'daily-0018')
  assert.equal(progress(featured), 'Line 2 of 8')
  assert.equal(progress(book('culture-moon')), 'Finished')
  const ids = (status) => find({ status }).map((b) => b.id)
  assert.deepEqual(ids('reading'), ['daily-0018', 'world-0087'])
  assert.deepEqual(ids('saved'), ['culture-moon', 'world-0087', 'morning'])
  assert.deepEqual(ids('finished'), ['culture-moon'])
  state.shelf['daily-0018'].finished = true
  assert.equal(lastRead(), featured)
  state.shelf['world-0087'].finished = true
  assert.equal(lastRead(), undefined)
  assert.ok(validCollection(JSON.parse(JSON.stringify(state))))
})

test('every supplemental word opens the line that illustrates it and all unique passages fit a notebook', () => {
  assert.equal(examples.size, 480)
  for (const [key, { id, line }] of examples) {
    const page = book(id)
    const entry = words.get(key)
    const passage = page.lines[line]
    assert.ok(editionKeys(page, passage.tokens).includes(key))
    if (entry.example) {
      assert.equal(entry.example, passage.tokens.join(''))
      assert.equal(entry.translation, passage.en)
      assert.equal(entry.examplePy, passage.py)
    }
  }
  const unique = new Map()
  for (const { lines } of readings)
    for (const { tokens, py, en } of lines) {
      const hanzi = tokens.join('')
      unique.set(hanzi, {
        id: 'saved-' + crypto.randomUUID(),
        hanzi,
        pinyin: py,
        english: en,
        tokens,
      })
    }
  assert.ok(validCollection({ clips: [...unique.values()] }))
  assert.equal(unique.size, 842)
})
