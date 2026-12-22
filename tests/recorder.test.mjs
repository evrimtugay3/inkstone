import { test } from 'node:test'
import assert from 'node:assert/strict'
import { encodeWav, prepareTake, studioRate, takeLimit } from '../public/pcm.js'

function tone(seconds, volume = 0.25) {
  return Float32Array.from(
    { length: seconds * studioRate },
    (_, i) => volume * Math.sin((2 * Math.PI * 200 * i) / studioRate),
  )
}

test('Studio produces canonical 24 kHz PCM16 WAV including correct signed sample bounds', async () => {
  const wav = encodeWav(Float32Array.of(-1.2, -0.5, 0, 0.5, 1.2), studioRate)
  const bytes = Buffer.from(await wav.arrayBuffer())
  assert.equal(wav.type, 'audio/wav')
  assert.equal(bytes.length, 54)
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.readUInt32LE(4), 46)
  assert.equal(bytes.toString('ascii', 8, 16), 'WAVEfmt ')
  assert.equal(bytes.readUInt32LE(16), 16)
  assert.equal(bytes.readUInt16LE(20), 1)
  assert.equal(bytes.readUInt16LE(22), 1)
  assert.equal(bytes.readUInt32LE(24), 24000)
  assert.equal(bytes.readUInt32LE(28), 48000)
  assert.equal(bytes.readUInt16LE(32), 2)
  assert.equal(bytes.readUInt16LE(34), 16)
  assert.equal(bytes.toString('ascii', 36, 40), 'data')
  assert.equal(bytes.readUInt32LE(40), 10)
  assert.deepEqual(
    [44, 46, 48, 50, 52].map((i) => bytes.readInt16LE(i)),
    [-32768, -16384, 0, 16384, 32767],
  )
})

test('Take processing removes outer silence, leaves pauses intact and normalizes a copy', async () => {
  const source = new Float32Array(studioRate * 2)
  source.set(tone(0.25), studioRate / 2)
  source.set(tone(0.25), studioRate)
  const copy = source.slice()
  const { wav, seconds } = prepareTake(source)
  assert.equal(seconds, 0.95)
  assert.equal(wav.size, 44 + studioRate * 2 * seconds)
  const samples = new Int16Array(await wav.arrayBuffer(), 44)
  assert.ok(Math.abs(Math.max(...samples) / 32767 - 0.8) < 0.001)
  assert.ok(samples.slice(studioRate * 0.34, studioRate * 0.56).every((v) => v === 0))
  assert.deepEqual(source, copy)
})

test('Rejects damaged, short, long, clipped and silent takes before sending', () => {
  assert.throws(() => prepareTake(tone(0.24)), /short/)
  assert.throws(() => prepareTake(tone(takeLimit + 0.01)), /18 seconds/)
  assert.throws(() => prepareTake(tone(1, 1)), /clipping/)
  assert.throws(() => prepareTake(tone(1, 0)), /No clear/)
  assert.throws(() => prepareTake(tone(1).fill(0.14)), /No clear/)
  assert.throws(() => prepareTake(tone(1).fill(NaN)), /could not/)
  assert.equal(prepareTake(tone(0.25)).seconds, 0.25)
  assert.equal(prepareTake(tone(takeLimit)).seconds, takeLimit)
})
