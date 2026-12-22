import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanClip, renderPrompt, waveform } from '../public/prompt-track.js'
import { playPrompt, stopAudio } from '../public/audio.js'
import { scripts, builtIns } from '../public/exam-scripts.js'

const sampleRate = 1000
const sound = (length, level = 0.5) => new Float32Array(length).fill(level)
const buffer = (data) => ({ sampleRate, getChannelData: () => data })
const word = () => sound(180)
const lineAudio = new ArrayBuffer(8)
const decoder = {
  sampleRate,
  async decodeAudioData(bytes) {
    if (!bytes.byteLength) throw Error('Invalid recording')
    structuredClone(bytes, { transfer: [bytes] })
    return buffer(sound(750))
  },
}

test('complete turns bypass word playback, retain precise cue offsets and never detach a cached recording', async () => {
  const words = []
  const track = await renderPrompt(
    decoder,
    [['A', 'B'], ['C', 'D'], ['E']],
    (k) => {
      words.push(k)
      return word()
    },
    (i) => (i === 1 ? null : lineAudio),
  )
  assert.deepEqual(words, ['C', 'D'])
  assert.deepEqual(track.recorded, [true, false, true])
  assert.deepEqual(track.starts, [0, 1.23, 2.105])
  assert.equal(track.samples.length, 2855)
  assert.ok(track.samples.subarray(750, 1230).every((x) => x === 0))
  assert.ok(track.samples.subarray(1410, 1445).every((x) => x === 0))
  assert.equal(lineAudio.byteLength, 8)
  const bars = waveform(track.samples)
  assert.equal(bars.length, 62)
  assert.ok(bars.every((x) => x >= 8 && x <= 100))
  assert.ok(bars.some((x) => x === 8))
})
test('word fallbacks pause at clause boundaries, without altering full readings', async () => {
  const lines = [['花~358', '生日', '快乐']]
  const words = await renderPrompt(decoder, lines, word, undefined, ['花，生日快乐！'])
  assert.equal(words.samples.length, 3 * 180 + 160 + 35)
  assert.ok(words.samples.subarray(180, 340).every((x) => x === 0))
  const complete = await renderPrompt(decoder, lines, word, () => lineAudio, ['花，生日快乐！'])
  assert.equal(complete.samples.length, 750)
})

test('a damaged, silent or unavailable take falls back to words for that turn only', async () => {
  const ctx = {
    ...decoder,
    async decodeAudioData(bytes) {
      return bytes.byteLength === 1 ? buffer(sound(90, 0)) : decoder.decodeAudioData(bytes)
    },
  }
  let fallback = 0
  const track = await renderPrompt(
    ctx,
    [['A'], ['B'], ['C'], ['D']],
    () => {
      fallback++
      return word()
    },
    (i) => {
      if (i === 2) throw Error('Offline')
      return new ArrayBuffer(i)
    },
  )
  assert.deepEqual(track.recorded, [false, false, false, true])
  assert.equal(fallback, 3)
  const padded = sound(1200, 0)
  padded.fill(0.25, 400, 790)
  const normalized = cleanClip(buffer(padded), true)
  assert.equal(normalized.length, 590)
  assert.equal(normalized[100], 0.75)
  assert.equal(padded[430], 0.25)
  assert.throws(() => cleanClip(buffer(sound(90, 0))), /Silent/)
})

test('all 325 original listening prompts retain their complete turn order', async () => {
  for (const [, lines] of scripts) {
    const track = await renderPrompt(
      decoder,
      lines.map((line) => line.tokens),
      word,
      (i) => (builtIns.has(lines[i].id) ? lineAudio : null),
    )
    assert.deepEqual(
      track.recorded,
      lines.map((line) => builtIns.has(line.id)),
    )
    assert.equal(track.starts.length, lines.length)
    assert.equal(track.starts[0], 0)
    assert.ok(track.starts.every((p, i) => i === 0 || p > track.starts[i - 1]))
  }
  assert.equal(scripts.size, 325)
})

test('only audible starts count, even when loading is interrupted or slowed', async (t) => {
  const restore = { AudioContext: globalThis.AudioContext, Audio: globalThis.Audio }
  t.after(() => {
    stopAudio()
    Object.assign(globalThis, restore)
  })
  let starts = 0
  let source
  globalThis.AudioContext = class {
    sampleRate = sampleRate
    currentTime = 0
    async resume() {}
    decodeAudioData = decoder.decodeAudioData
    createBuffer() {
      return { copyToChannel() {} }
    }
    createBufferSource() {
      source = {
        connect() {},
        start() {},
        stop() {
          this.stopped = true
        },
      }
      return source
    }
  }
  const tick = () => new Promise((r) => setImmediate(r))
  let resolve
  const loading = new Promise((done) => (resolve = done))
  const ready = () => starts++
  const first = playPrompt([['一']], ready, { recording: () => loading })
  await tick()
  stopAudio()
  assert.equal(await first, false)
  resolve(lineAudio)
  await tick()
  assert.equal(starts, 0)
  assert.equal(source, undefined)
  const second = playPrompt([['一'], ['二']], ready, { recording: () => lineAudio })
  await tick()
  assert.equal(starts, 1)
  stopAudio()
  source.onended()
  assert.ok(source.stopped)
  assert.equal(await second, false)
  let audio
  globalThis.Audio = class {
    constructor(src) {
      this.src = src
      audio = this
    }
    async play() {}
    pause() {}
  }
  let duration
  const third = playPrompt(
    [['一']],
    (value) => {
      duration = value
      starts++
    },
    { recording: () => lineAudio, speed: 0.75 },
  )
  await tick()
  assert.equal(starts, 1)
  assert.equal(audio.playbackRate, 0.75)
  assert.equal(audio.preservesPitch, true)
  const request = await fetch(audio.src)
  assert.equal(request.headers.get('content-type'), 'audio/wav')
  audio.currentTime = 0
  audio.onplaying()
  assert.equal(duration, 1)
  audio.onended()
  assert.equal(await third, true)
  assert.equal(starts, 2)
  await assert.rejects(fetch(audio.src))
})

test('legacy playback uses only original files and counts a whole prompt once', async (t) => {
  const prior = { AudioContext: globalThis.AudioContext, Audio: globalThis.Audio }
  t.after(() => {
    stopAudio()
    Object.assign(globalThis, prior)
  })
  globalThis.AudioContext = undefined
  const urls = []
  globalThis.Audio = class {
    constructor(src) {
      urls.push(src)
    }
    async play() {
      this.onplaying()
      queueMicrotask(() => this.onended())
    }
    pause() {}
  }
  let started = 0
  let flags = []
  const ok = await playPrompt(
    [
      ['一', '二'],
      ['三', '四'],
    ],
    () => started++,
    {
      recording: (i) => (i === 1 ? lineAudio : null),
      onTrack: (_, recorded) => {
        flags = recorded
      },
    },
  )
  assert.equal(ok, true)
  assert.equal(started, 1)
  assert.deepEqual(flags, [false, true])
  assert.equal(urls.length, 3)
  assert.match(urls[0], /\/audio\/4e00\.mp3$/)
  assert.match(urls[1], /\/audio\/4e8c\.mp3$/)
  assert.match(urls[2], /^blob:/)
})
