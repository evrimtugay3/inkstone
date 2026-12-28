import test from 'node:test'
import assert from 'node:assert/strict'
import { voiceSets } from '../public/voices.js'
import { conversations, speakingTurns, speakingPath } from '../public/speaking.js'
import {
  glossParts,
  readHistory,
  writeHistory,
  readingOf,
  remember,
} from '../public/translate-tools.js'
import { wordInfo } from '../public/word-tools.js'
import { translatePhrase } from '../public/phrases.js'

test('every reference line links to its own speaking exercise', () => {
  let n = 0
  for (const topic of voiceSets) {
    const turns = speakingTurns(topic)
    assert.deepEqual(
      turns.map((t) => t.line),
      topic.items.flatMap((i) => i.lines),
    )
    turns.forEach(({ line, cue, closing }, index) => {
      assert.equal(speakingPath(line[0]), '#practice/speaking/' + topic.slug + '/' + (index + 1))
      assert.equal(cue, null)
      assert.equal(closing, null)
      n++
    })
  }
  assert.equal(n, 149)
  assert.equal(speakingPath('/madeup.mp3'), '')
})
test('each side of each roleplay reconstructs the complete conversation with partner cues and endings', () => {
  assert.equal(conversations.flatMap((s) => s.items).length, 32)
  for (const topic of conversations) {
    for (const role of [0, 1]) {
      const turns = speakingTurns(topic, role)
      topic.items.forEach(({ lines }, dialogue) => {
        const selected = turns.filter((t) => t.dialogue === dialogue)
        assert.deepEqual(
          selected.map((t) => t.line),
          lines.filter((_, i) => i % 2 === role),
        )
        assert.deepEqual(
          selected.flatMap((t) => [t.cue, t.line, t.closing].filter(Boolean)),
          lines,
        )
      })
    }
  }
})
test('only bounded, valid recent queries are retained per notebook within this tab', () => {
  let entries = []
  const row = (i) => ({ text: String(i), preview: 'word ' + i, pinyin: false, from: 'zh' })
  for (let i = 0; i < 30; i++) entries = remember(entries, row(i))
  entries = remember(entries, row(20))
  assert.equal(entries.length, 20)
  assert.equal(entries[0].text, '20')
  assert.equal(entries[1].text, '29')
  assert.deepEqual(remember(entries, { ...row(5), text: 'x'.repeat(501) }), entries)
  const storage = new Map()
  globalThis.sessionStorage = {
    setItem: (k, v) => storage.set(k, v),
    getItem: (k) => storage.get(k),
    removeItem: (k) => storage.delete(k),
  }
  try {
    assert.ok(writeHistory('a', entries))
    assert.deepEqual(readHistory('a'), entries)
    assert.deepEqual(readHistory('b'), [])
    assert.equal(writeHistory('', entries), false)
    assert.ok(writeHistory('a', []))
    assert.equal(storage.size, 0)
  } finally {
    delete globalThis.sessionStorage
  }
  assert.equal(writeHistory('a', entries), false)
  assert.deepEqual(readHistory('a'), [])
})
test('word cards expose classifier readings without dictionary markup and keep punctuation', () => {
  assert.deepEqual(glossParts('library; CL:家[jiā],個|个[gè]'), {
    meaning: 'library',
    counters: ['家 jiā', '个 gè'],
  })
  assert.equal(
    readingOf([
      { entries: [{ pinyin: 'shū' }], text: '书' },
      { entries: [], text: '？' },
    ]),
    'shū?',
  )
  assert.deepEqual(translatePhrase('你有时间吗？', 'zh').tokens, ['你', '有', '时间', '吗'])
  for (const place of ['图书馆', '火车站', '地铁站', '公园', '钱包', '钥匙', '咖啡店']) {
    const info = wordInfo(place)
    assert.ok(info.counters.length)
    const example = info.examples[0]
    assert.ok(example.hanzi.includes(place) && example.english.length && example.pinyin.length)
  }
})
