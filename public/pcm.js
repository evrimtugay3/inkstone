// One channel, little-endian signed PCM. All Studio uploads use 24 kHz.
export const studioRate = 24000
export const takeLimit = 18

/**
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @returns {Blob}
 */
export function encodeWav(samples, sampleRate) {
  const bytes = samples.length * 2
  const data = new DataView(new ArrayBuffer(44 + bytes))
  function tag(at, value) {
    for (let i = 0; i < value.length; i++) data.setUint8(at + i, value.charCodeAt(i))
  }
  tag(0, 'RIFF')
  data.setUint32(4, 36 + bytes, true)
  tag(8, 'WAVEfmt ')
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, 1, true)
  data.setUint32(24, sampleRate, true)
  data.setUint32(28, sampleRate * 2, true)
  data.setUint16(32, 2, true)
  data.setUint16(34, 16, true)
  tag(36, 'data')
  data.setUint32(40, bytes, true)
  for (let i = 0; i < samples.length; i++) {
    const value = Math.min(1, Math.max(-1, samples[i]))
    data.setInt16(44 + i * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true)
  }
  return new Blob([data.buffer], { type: 'audio/wav' })
}

/**
 * Process only the chosen excerpt. The margins keep quiet initial consonants
 * and breathy endings. Preserve pauses within the line.
 * @param {Float32Array} source One mono line, resampled to studioRate.
 */
export function prepareTake(source) {
  if (source.length < studioRate / 4) throw Error('Too short. Record a complete line.')
  if (source.length > studioRate * takeLimit) throw Error('Choose a line up to 18 seconds long.')
  let mean = 0,
    clipped = 0
  for (const value of source) {
    if (!Number.isFinite(value)) throw Error('This audio could not be read.')
    mean += value
    if (Math.abs(value) >= 0.999) clipped++
  }
  if (clipped >= source.length / 1000)
    throw Error('Audio is clipping. Lower the input level and try again.')
  mean /= source.length
  const frame = studioRate / 100
  const levels = []
  for (let i = 0; i < source.length; i += frame) {
    let energy = 0
    const end = Math.min(i + frame, source.length)
    for (let j = i; j < end; j++) energy += (source[j] - mean) ** 2
    levels.push(Math.sqrt(energy / (end - i)))
  }
  const threshold = Math.max(0.002, Math.max(...levels) * 0.03)
  const above = (level) => level > threshold
  if (levels.filter(above).length < 8)
    throw Error('No clear audio. Move closer to the microphone and try again.')
  const start = Math.max(0, (levels.findIndex(above) - 8) * frame)
  const end = Math.min(source.length, (levels.findLastIndex(above) + 13) * frame)
  const trimmed = source.slice(start, end)
  if (trimmed.length < studioRate / 4) throw Error('Too short. Record a complete line.')
  let peak = 0
  const fade = studioRate * 0.005
  for (let i = 0; i < trimmed.length; i++) {
    const gain = Math.min(1, i / fade, (trimmed.length - i - 1) / fade)
    trimmed[i] = (trimmed[i] - mean) * gain
    peak = Math.max(peak, Math.abs(trimmed[i]))
  }
  const gain = Math.min(12, 0.8 / peak)
  for (let i = 0; i < trimmed.length; i++) trimmed[i] *= gain
  return { wav: encodeWav(trimmed, studioRate), seconds: trimmed.length / studioRate }
}
