import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { play, playRecording, stopAudio } from '../public/audio.js'
import { voiceSets, voiceQuestions, isListeningClip, sentenceFile } from '../public/voices.js'
import { validCollection } from '../public/collection.js'
import { missesFor, record, state } from '../public/study.js'
import { translatePhrase } from '../public/phrases.js'
import { questions } from '../public/exams.js'

const items = voiceSets.flatMap((s) => s.items)
const lines = items.flatMap((q) => q.lines)
const paths = new Set([...items.map((q) => q.audio), ...lines.map(([p]) => p)])

test('80 listening questions have stable keys and timed cues separate from exam reports', () => {
  assert.equal(new Set(voiceSets.map((s) => s.slug)).size, 10)
  assert.ok(voiceSets.every((s) => s.items.length === 8))
  assert.equal(items.length, 80)
  assert.equal(voiceQuestions.size, items.length)
  for (const q of items) {
    assert.equal(voiceQuestions.get(q.id), q)
    assert.equal(questions.has(q.id), false)
    assert.ok(q.audio.endsWith('/' + q.id + '.mp3'))
    assert.ok(q.ask.endsWith('?'))
    assert.equal(q.options.length, 3)
    assert.equal(new Set(q.options).size, 3)
    assert.ok(q.options.every((text) => text.trim()))
    assert.match(q.wave, /^[0-9]{60}$/)
    assert.ok(q.wave.includes('9'))
    assert.equal(q.starts.length, q.lines.length)
    assert.equal(q.starts[0], 0)
    assert.ok(q.starts.every((x, i) => x < q.seconds && (!i || x > q.starts[i - 1])))
    if (q.id.startsWith('pair-')) {
      const speakers = q.lines.map(([file]) => file.slice(8, 15))
      assert.equal(new Set(speakers).size, 2)
    }
  }
})

test('all audio, per-turn recordings, and source notices ship together', () => {
  const credits = readFileSync(new URL('../VOICES.md', import.meta.url), 'utf8')
  const files = readdirSync(new URL('../public/voices/', import.meta.url)).sort()
  assert.deepEqual(
    [...paths]
      .filter((p) => p.startsWith('/voices/'))
      .map((p) => p.slice(8))
      .sort(),
    files,
  )
  assert.equal(files.length, 165)
  for (const path of paths) {
    assert.ok(isListeningClip(path))
    assert.match(path, /^\/(voices|books)\/[a-z0-9-]+\.mp3$/)
    assert.ok(statSync(new URL('../public' + path, import.meta.url)).size > 1000)
    if (path.startsWith('/voices/ssb')) assert.ok(credits.includes(path.slice(8, -4).toUpperCase()))
  }
  assert.ok(credits.includes('Wen-Hua Teng') && credits.includes('Apache License'))
})

test('every transcript can be bookmarked, looked up and replayed by its complete text', () => {
  for (const [, hanzi, pinyin, english] of lines) {
    assert.ok(english.trim() && pinyin.trim())
    const tokens = translatePhrase(hanzi, 'zh')?.tokens
    const clip = {
      id: 'saved-12345678-1234-1234-1234-123456789012',
      hanzi,
      pinyin,
      english,
      tokens,
    }
    assert.ok(validCollection({ clips: [clip] }), hanzi)
    assert.ok(isListeningClip(sentenceFile(hanzi)), hanzi)
  }
  assert.equal(sentenceFile(' 我 们 是 朋 友！'), sentenceFile('我们是朋友。'))
  assert.equal(sentenceFile('我们不是朋友。'), undefined)
  assert.equal(sentenceFile('你好吗123'), undefined)
})

test('recordings are local, preserve pitch and can be interrupted without stale playback', async (t) => {
  const instances = []
  const oldAudio = globalThis.Audio
  t.after(() => {
    stopAudio()
    globalThis.Audio = oldAudio
  })
  globalThis.Audio = class {
    constructor(src) {
      this.src = src
      instances.push(this)
    }
    async play() {
      this.onplaying?.()
    }
    pause() {
      this.stopped = true
    }
  }
  const events = []
  for (const invalid of [
    'https://example.org/voice.mp3',
    '/voices/../private.mp3',
    '/voices/no.mp3',
  ])
    assert.equal(await playRecording(invalid, 1, () => {}), false)
  assert.equal(instances.length, 0)
  const first = playRecording(items[0].audio, 0.75, (x) => events.push(x))
  const a = instances[0]
  assert.equal(a.playbackRate, 0.75)
  assert.equal(a.preservesPitch, true)
  a.duration = 2
  a.currentTime = 1
  a.ontimeupdate()
  const second = play('你好吗？')
  assert.equal(await first, false)
  assert.equal(a.stopped, true)
  assert.equal(instances[1].src, '/voices/tx02-01.mp3')
  a.ontimeupdate()
  a.onended()
  assert.deepEqual(events, [0, 0.5])
  instances[1].onended()
  assert.equal(await second, true)
})

test('listening misses clear on a correct retry without altering an exam', () => {
  const { id, options } = items[0]
  const log = (right) =>
    record('Listening', id, right, options[right ? 0 : 1], 4, 'Standard', false)
  log(false)
  assert.deepEqual(missesFor(state.log), [['Listening', id]])
  log(true)
  assert.deepEqual(missesFor(state.log), [])
  assert.equal(state.tests, undefined)
})
