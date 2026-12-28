import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyzeSpeech } from '../public/speech-analysis.js'
import { studioRate } from '../public/pcm.js'

function near(actual, expected, tolerance = 1e-6) {
  assert.ok(
    Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${actual} ≈ ${expected}`,
  )
}

function tone(seconds, hz, amplitude = 0.3) {
  return Float32Array.from(
    { length: seconds * studioRate },
    (_, i) => amplitude * Math.sin((2 * Math.PI * hz * i) / studioRate),
  )
}

test('Waveform and pitch share the full playback timeline, including silent margins', () => {
  const source = new Float32Array(2 * studioRate)
  source.set(tone(0.4, 150), studioRate * 0.2)
  source.set(tone(0.6, 300, 0.15), studioRate)
  const original = source.slice()
  const result = analyzeSpeech(source, studioRate)
  const { seconds, speechStart, speechEnd, speakingSeconds, pauses, waveform, pitch } = result
  assert.deepEqual(source, original)
  assert.equal(seconds, 2)
  near(speechStart, 0.2)
  near(speechEnd, 1.6)
  near(speakingSeconds, 1)
  assert.equal(pauses, 1)
  assert.equal(waveform.length, 100)
  assert.equal(pitch.length, 100)
  assert.ok(waveform.every((v) => v >= 0 && v <= 1))
  near(waveform[20], 1)
  near(waveform[60], 0.5)
  near(pitch[20], -12, 0.1)
  near(pitch[60], 0, 0.1)
  for (const i of [0, 9, 30, 40, 49, 80, 99]) {
    assert.equal(pitch[i], null)
    assert.equal(waveform[i], 0)
  }
})

test('Short gaps stay in the speech span and only internal pauses count', () => {
  const source = new Float32Array(3 * studioRate)
  for (const at of [0.2, 0.64, 1.1, 1.8]) source.set(tone(0.2, 200), at * studioRate)
  const stats = analyzeSpeech(source, studioRate)
  assert.equal(stats.pauses, 2)
  near(stats.speakingSeconds, 1.04)
  near(stats.speechEnd - stats.speechStart, 1.8)
  assert.equal(stats.pitch[26], null)
})

test('Harmonic glides keep their contour across octaves, levels and sample rates', () => {
  for (const [rate, hz, level] of [
    [24000, 85, 0.2],
    [44100, 170, 0.02],
    [48000, 220, 0.1],
  ]) {
    const source = Float32Array.from({ length: rate }, (_, i) => {
      const t = i / rate
      const phase = 2 * Math.PI * hz * (t + (t * t) / 2)
      return (
        0.01 + level * (Math.sin(phase) + 1.5 * Math.sin(2 * phase) + 0.5 * Math.sin(3 * phase))
      )
    })
    const { pitch } = analyzeSpeech(source, rate)
    for (let i = 1; i < pitch.length - 1; i++) {
      const time = (i + 0.5) / 50
      near(pitch[i], 12 * Math.log2((1 + time) / 1.5), 0.15)
    }
  }
})

test('Silence, DC offset, isolated clicks and steady noise do not create a pitch trace', () => {
  const click = new Float32Array(studioRate)
  click[350] = 1
  let state = 7
  const noise = Float32Array.from({ length: studioRate }, () => {
    state = (state * 16807) % 2147483647
    return (state / 2147483647 - 0.5) * 0.06
  })
  for (const input of [tone(1, 0), tone(1, 0).fill(0.1), click, noise]) {
    const { pitch, speakingSeconds, pauses } = analyzeSpeech(input, studioRate)
    assert.equal(speakingSeconds, 0)
    assert.equal(pauses, 0)
    assert.ok(pitch.every((v) => v === null))
  }
})

test('Partial frames keep the exact clip length and invalid audio fails cleanly', () => {
  const source = tone(0.315, 125)
  const { seconds, speechEnd, waveform } = analyzeSpeech(source, studioRate)
  assert.equal(waveform.length, 16)
  near(seconds, 0.315)
  near(speechEnd, seconds)
  for (const input of [new Float32Array(), Float32Array.of(NaN), Float32Array.of(Infinity)])
    assert.throws(() => analyzeSpeech(input, studioRate), /read/)
  assert.throws(() => analyzeSpeech(source, 0), /read/)
})
