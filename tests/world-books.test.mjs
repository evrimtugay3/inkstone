import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { worldBooks, worldWords } from '../public/world-books.js'
import { words } from '../public/lessons.js'

// These IDs and license versions come from each source colophon and the
// Global Storybooks audio manifest, independently of the story parser.
const licenses = {
  '3.0': ['0087', '0008', '0327', '0156', '0302', '0001', '0095', '0004', '0006'],
  '4.0': ['0089', '0027', '0296'],
}

test('illustrated stories have matching attribution, permissions and evidence for all 36 checks', () => {
  const credits = readFileSync(new URL('../BOOKS.md', import.meta.url), 'utf8')
  const ids = worldBooks.map((book) => book.id.slice(6))
  assert.deepEqual([...ids].sort(), Object.values(licenses).flat().sort())
  for (const { id, title, zhTitle, credit, lines, questions } of worldBooks) {
    const key = id.slice(6)
    assert.match(id, /^world-\d{4}$/)
    assert.match(zhTitle, /\p{Script=Han}/u)
    assert.ok(title.trim())
    assert.equal(credit.source, 'https://storybookscanada.ca/stories/zh/' + key + '/')
    assert.ok(credits.includes(credit.source), id)
    for (const name of ['author', 'illustrator', 'translator', 'narrator']) {
      assert.ok(credit[name].trim() && credits.includes(credit[name]), id + ' ' + name)
    }
    const version = Object.keys(licenses).find((v) => licenses[v].includes(key))
    assert.equal(credit.license, 'CC BY ' + version)
    assert.ok(credits.includes('https://creativecommons.org/licenses/by/' + version + '/'))
    assert.equal(questions.length, 3)
    assert.equal(new Set(questions.map((q) => q.evidence)).size, 3)
    for (const { question, answer, other, evidence } of questions) {
      assert.match(question, /\?$/)
      assert.match(answer, /^\p{Script=Han}+$/u)
      assert.match(other, /^\p{Script=Han}+$/u)
      assert.notEqual(answer, other)
      assert.ok(lines[evidence][0].replaceAll(' ', '').includes(answer), id + ' ' + question)
    }
  }
})

test('every illustrated page has a matched local MP3, WebP and image description', () => {
  assert.equal(worldBooks.flatMap((b) => b.lines).length, 110)
  for (const { id, cover, audioSeconds, lines } of worldBooks) {
    assert.ok(audioSeconds > lines.length)
    assert.ok(lines.some((line) => line[4] === cover), cover)
    for (const [i, [, , , mp3, webp, alt]] of lines.entries()) {
      const stem = '/books/' + id.slice(6) + '-' + String(i + 2).padStart(2, '0')
      assert.equal(mp3, stem + '.mp3')
      assert.equal(webp, stem + '.webp')
      assert.ok(alt.trim().length >= 8)
      const art = readFileSync(new URL('../public' + webp, import.meta.url))
      assert.equal(art.toString('ascii', 8, 12), 'WEBP')
      assert.equal(art.readUInt32LE(4) + 8, art.length)
      const sound = readFileSync(new URL('../public' + mp3, import.meta.url))
      assert.ok(sound.length > 1000)
      assert.ok(sound.toString('ascii', 0, 3) === 'ID3' || (sound.readUInt16BE(0) & 0xffe0) === 0xffe0)
    }
  }
})

// Ignore tone sandhi and neutral tones, but keep ü distinct from u.
const spelling = (s) => s.toLowerCase().normalize('NFD').replace(/u\u0308/g, 'v').replace(/[^a-z]/g, '')
test('the illustrated books link every word and preserve each Pinyin reading in order', () => {
  const base = new Map(words.map((w) => [w.hanzi, w.pinyin]))
  const added = new Set()
  for (const { hanzi, traditional, english, pinyin } of worldWords) {
    assert.match(hanzi, /^\p{Script=Han}+$/u)
    assert.match(traditional, /^\p{Script=Han}+$/u)
    assert.ok(english.trim() && spelling(pinyin))
    assert.ok(!base.has(hanzi), hanzi)
    base.set(hanzi, pinyin)
    added.add(hanzi)
  }
  for (const { lines } of worldBooks) {
    for (const [cn, py, en] of lines) {
      const words = cn.split(' ').filter((t) => !/^\p{P}$/u.test(t))
      for (const w of words) {
        assert.ok(base.has(w), w)
        added.delete(w)
      }
      assert.match(en, /[a-z]/i)
      assert.equal(py, py.normalize('NFC'))
      assert.equal(spelling(py), spelling(words.map((w) => base.get(w)).join('')), cn)
    }
  }
  assert.equal(added.size, 0)
})
