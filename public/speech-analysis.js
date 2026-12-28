// Both curves use the full playback timeline. Only the timing estimate drops
// leading and trailing silence and counts long gaps between sounds.
const framesPerSecond = 50
const pauseFrames = Math.ceil(0.25 * framesPerSecond)

function median(sorted) {
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

// Use a 40 ms window around the frame centre. Average adjacent samples to
// limit the pitch search to about 6 kHz, keeping short clips cheap on mobile.
function pitchDetector(samples, rate) {
  const step = Math.max(1, Math.round(rate / 6000))
  const hz = rate / step
  const window = new Float32Array(Math.round(hz * 0.04))
  const minLag = Math.floor(hz / 500)
  const maxLag = Math.ceil(hz / 65)
  const correlation = new Float32Array(maxLag + 2)
  return (center) => {
    const left = center - Math.floor(window.length / 2) * step
    const start = Math.max(0, Math.min(left, samples.length - window.length * step))
    const size = Math.min(window.length, Math.floor((samples.length - start) / step))
    if (size < maxLag * 2) return null
    let mean = 0
    for (let i = 0; i < size; i++) {
      let sum = 0
      for (let j = 0; j < step; j++) sum += samples[start + i * step + j]
      window[i] = sum / step
      mean += window[i]
    }
    for (let i = 0; i < size; i++) window[i] -= mean / size

    // Normalized autocorrelation. Compare each lag over its actual overlap
    // so that low notes with longer periods are not penalized.
    let strongest = 0
    for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
      let product = 0,
        energy = 0
      for (let i = lag; i < size; i++) {
        const a = window[i],
          b = window[i - lag]
        product += a * b
        energy += a * a + b * b
      }
      correlation[lag] = energy ? (2 * product) / energy : 0
      strongest = Math.max(strongest, correlation[lag])
    }

    // Pick the first strong peak rather than a multiple of the period.
    // Interpolate between samples to avoid staircase contours on a glide.
    const threshold = Math.max(0.72, strongest * 0.92)
    for (let lag = minLag; lag <= maxLag; lag++) {
      const left = correlation[lag - 1],
        peak = correlation[lag],
        right = correlation[lag + 1]
      if (peak >= threshold && peak > left && peak >= right) {
        return hz / (lag + (right - left) / (2 * (2 * peak - left - right)))
      }
    }
    return null
  }
}

/**
 * Estimate timing from sound levels and pitch from periodic frames. Pitch
 * values are semitones relative to this speaker's median, with null gaps.
 * @param {Float32Array} samples Decoded mono PCM.
 * @param {number} rate Sample rate in Hz.
 * @returns {{seconds:number, speechStart:number, speechEnd:number,
 *   speakingSeconds:number, pauses:number, waveform:number[], pitch:(number|null)[]}}
 */
export function analyzeSpeech(samples, rate) {
  if (!samples.length || !Number.isFinite(rate) || rate < 4000)
    throw Error('Could not read this audio.')
  const seconds = samples.length / rate
  const step = rate / framesPerSecond
  const levels = []
  let peak = 0
  for (let frame = 0; Math.round(frame * step) < samples.length; frame++) {
    const start = Math.round(frame * step)
    const end = Math.min(samples.length, Math.round((frame + 1) * step))
    let sum = 0,
      energy = 0
    for (let i = start; i < end; i++) {
      sum += samples[i]
      energy += samples[i] ** 2
    }
    const count = end - start
    const level = Math.sqrt(Math.max(0, energy / count - (sum / count) ** 2))
    if (!Number.isFinite(level)) throw Error('Could not read this audio.')
    levels.push(level)
    peak = Math.max(peak, level)
  }

  // Adapt to room tone but keep sustained vowels in continuous speech.
  const quiet = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.1)]
  const gate = Math.max(0.0015, peak * 0.04, Math.min(quiet * 2.5, peak * 0.18))
  const waveform = levels.map((level) => (peak < 0.0015 ? 0 : level / peak))
  const above = levels.map((level) => level >= gate)
  const sounding = above.map((active, i) => active && (above[i - 1] || above[i + 1]))
  const detect = pitchDetector(samples, rate)
  const raw = sounding.map((active, i) => (active ? detect(Math.round((i + 0.5) * step)) : null))
  // Reject isolated spikes (often an octave error at a consonant) without
  // drawing a line through silence or flattening sustained pitch changes.
  const frequencies = raw.map((value, i) => {
    if (value === null) return null
    const nearby = [raw[i - 1], raw[i + 1]].some(
      (other) => other != null && Math.abs(12 * Math.log2(value / other)) <= 5,
    )
    return nearby ? value : null
  })
  const voiced = frequencies.filter((value) => value !== null).sort((a, b) => a - b)
  const base = voiced.length ? median(voiced) : 1
  const pitch = frequencies.map((value) => (value === null ? null : 12 * Math.log2(value / base)))

  let first = -1,
    last = -1,
    pauses = 0,
    silent = 0
  for (let i = 0; i < sounding.length; i++) {
    if (!sounding[i]) continue
    if (first < 0) first = i
    else if (i - last - 1 >= pauseFrames) {
      pauses++
      silent += i - last - 1
    }
    last = i
  }
  // A steady, aperiodic background alone does not establish a speech span.
  if (first < 0 || (voiced.length < 2 && peak < quiet * 2)) {
    return { seconds, speechStart: 0, speechEnd: 0, speakingSeconds: 0, pauses: 0, waveform, pitch }
  }
  const speechStart = first / framesPerSecond
  const speechEnd = Math.min(seconds, (last + 1) / framesPerSecond)
  const speakingSeconds = speechEnd - speechStart - silent / framesPerSecond
  return { seconds, speechStart, speechEnd, speakingSeconds, pauses, waveform, pitch }
}
