import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { hasRecording, play } from '../public/audio.js'
import { nextWords, wordKey } from '../public/levels.js'

const directory = new URL('../public/audio/', import.meta.url)

function recording(word) {
  if (word.hanzi === '过' && word.pinyin === 'guo') return '8fc7-neutral.mp3'
  return [...word.hanzi].map((char) => char.codePointAt(0).toString(16)).join('-') + '.mp3'
}

test('all 200 Level 2 senses resolve locally, including the neutral particle 过', async (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'Audio')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'Audio', previous)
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

  assert.equal(nextWords.length, 200)
  const files = new Set()
  for (const word of nextWords) {
    const key = wordKey(word)
    assert.ok(hasRecording(key), key)
    assert.ok(hasRecording(word.traditional), word.traditional)
    requested = undefined
    assert.ok(await play(key), key)
    const expected = recording(word)
    assert.equal(requested, new URL(expected, directory).href, key)
    files.add(expected)
  }
  // 花 has a second sense with the same pronunciation. 过 has two readings.
  assert.equal(files.size, 199)
  assert.notDeepEqual(
    readFileSync(new URL('8fc7-neutral.mp3', directory)),
    readFileSync(new URL('8fc7.mp3', directory)),
  )
})

test('every Level 2 file begins with an MP3 frame after any ID3 metadata', () => {
  for (const name of new Set(nextWords.map(recording))) {
    const bytes = readFileSync(new URL(name, directory))
    let offset = 0
    if (bytes.toString('ascii', 0, 3) === 'ID3') {
      // ID3v2 encodes the tag size in four seven-bit groups.
      offset = 10 + bytes.subarray(6, 10).reduce((n, b) => n * 128 + b, 0)
    }
    assert.ok(bytes.length - offset > 2000, name)
    assert.equal(bytes[offset], 0xff, name)
    assert.equal(bytes[offset + 1] & 0xe6, 0xe2, name)
  }
})
