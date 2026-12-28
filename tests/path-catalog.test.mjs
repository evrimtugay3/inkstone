import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { hasRecording, play } from '../public/audio.js'
import { grammarById, grammarQuestions } from '../public/grammar-bank.js'
import { canWrite } from '../public/ink.js'
import { levels, senseKeys, wordKey } from '../public/levels.js'
import { strokes } from '../public/strokes.js'
import { pathOne } from '../public/path-one.js'
import { pathTwo } from '../public/path-two.js'
import {
  chapters,
  courseWords,
  pageByKey,
  pathPages,
  pathReadings,
  pathUrl,
  units,
} from '../public/path-catalog.js'

test('the two guided paths introduce all 300 and 200 current HSK entries exactly once', () => {
  assert.equal(units.length, 50)
  assert.equal(new Set(units.map((u) => u.title)).size, units.length)
  for (const [level, source, count] of [
    [1, pathOne, 30],
    [2, pathTwo, 20],
  ]) {
    const section = units.filter((u) => u.level === level)
    assert.equal(source.length, count)
    assert.equal(section.length, count)
    const syllabus = Object.keys(levels).filter((key) => levels[key] === level)
    assert.equal(syllabus.length, count * 10)
    assert.deepEqual(section.flatMap((u) => u.words).sort(), syllabus.sort())
    section.forEach((unit, i) => {
      assert.equal(unit.number, i + 1)
      assert.equal(unit.key, level + '/' + (i + 1))
      assert.deepEqual(unit.words, source[i].words)
      assert.equal(unit.words.length, 10, unit.key)
      assert.match(unit.title, /[a-z]/i)
      assert.match(unit.goal, /[a-z]/i)
      for (const key of unit.words) {
        const word = courseWords.get(key)
        assert.ok(word, key)
        assert.equal(wordKey(word), key)
        assert.ok(word.hanzi && word.pinyin && word.english, key)
      }
    })
  }
  const keys = units.flatMap((u) => u.words)
  for (const sense of Object.values(senseKeys)) {
    const base = courseWords.get(sense).hanzi
    assert.ok(keys.includes(base) && keys.includes(sense), sense)
    assert.notEqual(courseWords.get(base).english, courseWords.get(sense).english, sense)
  }
})

test('every chapter links five consecutive lessons and a checkpoint over those same lessons', () => {
  assert.equal(pathUrl(), '#courses/path')
  assert.equal(chapters.length, 10)
  assert.equal(pathPages.length, 60)
  assert.equal(pageByKey.size, pathPages.length)
  assert.deepEqual(
    pathPages,
    chapters.flatMap((ch) => ch.items),
  )
  assert.deepEqual(
    pathPages.filter((p) => !p.checkpoint).flatMap((p) => p.units),
    units,
  )
  const sequence = [0, 0, 0]
  for (const chapter of chapters) {
    const { items, level, number } = chapter
    assert.equal(number, ++sequence[level])
    assert.equal(items.length, 6)
    const lessonPages = items.slice(0, -1)
    const checkpoint = items.at(-1)
    lessonPages.forEach((page, i) => {
      assert.equal(page.checkpoint, false)
      assert.equal(page.key, level + '/' + ((number - 1) * 5 + i + 1))
      assert.equal(page.units.length, 1)
      assert.equal(page.units[0].key, page.key)
      assert.equal(page.title, page.units[0].title)
    })
    assert.equal(checkpoint.checkpoint, true)
    assert.equal(checkpoint.key, level + '/check-' + number)
    assert.deepEqual(
      checkpoint.units,
      lessonPages.flatMap((page) => page.units),
    )
    for (const page of items) {
      assert.equal(page.level, level)
      assert.equal(pageByKey.get(page.key), page)
      assert.equal(pathUrl(page.key), '#courses/path/' + page.key)
    }
  }
  assert.deepEqual(sequence.slice(1), [6, 4])
})

test('each unit teaches its own grammar lesson and a writable character from its vocabulary', () => {
  assert.equal(new Set(units.map((u) => u.grammar)).size, units.length)
  for (const unit of units) {
    const lesson = grammarById.get(unit.grammar)
    assert.equal(lesson?.level, unit.level, unit.key)
    assert.ok(lesson.pattern && lesson.note && lesson.examples.length, unit.key)
    // Guided practice and retakes draw from the first four question types.
    assert.deepEqual(
      lesson.items.slice(0, 4).map((q) => q.type),
      ['match', 'gap', 'correct', 'usage'],
    )
    for (const q of lesson.items.slice(0, 4)) {
      assert.equal(grammarQuestions.get(q.id), q)
      assert.ok(q.prompt && q.answer && q.other && q.answer !== q.other, q.id)
    }
    const c = unit.writing
    assert.match(c, /^\p{Script=Han}$/u)
    assert.ok(
      unit.words.some((k) => courseWords.get(k).hanzi.includes(c)),
      unit.key,
    )
    assert.ok(canWrite(c), c)
    assert.ok(strokes[c].strokes.length > 0, c)
    assert.equal(strokes[c].medians.length, strokes[c].strokes.length, c)
  }
})

test('every guided reading has a stable ID, aligned translations and a three-way comprehension check', () => {
  assert.equal(pathReadings.size, units.length)
  assert.ok(units.flatMap((u) => u.lines).length >= 192)
  assert.equal(new Set(units.map((u) => u.question)).size, units.length)
  // Proper names can appear before their constituent characters are taught.
  const introduced = new Set('李明林安王')
  for (const u of units) {
    assert.equal(u.reading, 'path-' + u.level + '-' + u.number)
    assert.equal(pathReadings.get(u.reading), u)
    assert.ok(u.lines.length >= 2, u.key)
    const words = u.words.map((k) => courseWords.get(k).hanzi)
    for (const ch of words.join('')) introduced.add(ch)
    assert.ok(
      words.some((w) => u.lines.some(([zh]) => zh.includes(w))),
      u.key,
    )
    for (const line of u.lines) {
      assert.equal(line.length, 3)
      const [zh, py, en] = line
      assert.match(zh, /\p{Script=Han}/u)
      for (const ch of zh.match(/\p{Script=Han}/gu))
        assert.ok(introduced.has(ch), u.key + ' · ' + ch)
      assert.match(py, /^[\p{Script=Latin}\p{P}\s]+$/u)
      assert.match(py.normalize('NFD'), /[\u0300\u0301\u0304\u030c]/u)
      assert.match(en, /[a-z]/i)
    }
    assert.match(u.question, /\?$/)
    assert.equal(u.choices.length, 3)
    assert.equal(new Set(u.choices.map((s) => s.trim().toLowerCase())).size, 3)
    assert.ok(
      u.choices.every((s) => s.trim()),
      u.key,
    )
    assert.ok(Number.isInteger(u.answer) && u.choices[u.answer], u.key)
  }
})

test('all 500 guided listening and speaking keys resolve to bundled audio, including both readings of 过', async (t) => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'Audio')
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'Audio', prior)
    else delete globalThis.Audio
  })
  let requested
  globalThis.Audio = class {
    constructor(url) {
      requested = url
    }
    async play() {
      this.onended()
    }
  }
  const folder = new URL('../public/audio/', import.meta.url)
  const files = new Map()
  for (const key of units.flatMap((u) => u.words)) {
    assert.ok(hasRecording(key), key)
    requested = undefined
    assert.ok(await play(key), key)
    assert.equal(new URL('.', requested).href, folder.href, key)
    assert.ok(statSync(new URL(requested)).size > 0, key)
    files.set(key, requested)
  }
  assert.equal(files.size, 500)
  assert.notEqual(files.get('过'), files.get('过~351'))
  assert.equal(files.get('花'), files.get('花~358'))
  assert.equal(files.get('点'), files.get('点~336'))
})
