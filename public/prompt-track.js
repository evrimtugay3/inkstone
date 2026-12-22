// A prompt is rendered locally before it starts. Never leave a network gap in
// the middle of a dialogue or mix words into an already complete turn.
export function cleanClip(buffer, whole = false) {
  const source = buffer.getChannelData(0)
  const rate = buffer.sampleRate
  let start = 0
  let end = source.length
  let peak = 0
  for (const v of source) peak = Math.max(peak, Math.abs(v))
  if (!peak) throw Error('Silent recording')
  const threshold = peak * 0.012
  while (start < end && Math.abs(source[start]) < threshold) start++
  while (end > start && Math.abs(source[end - 1]) < threshold) end--
  // Keep extra room for the onset and tail of a continuous reading.
  start = Math.max(0, start - Math.round(rate * (whole ? 0.08 : 0.045)))
  end = Math.min(source.length, end + Math.round(rate * (whole ? 0.12 : 0.065)))
  const samples = source.slice(start, end)
  const gain = Math.min(3, 0.86 / peak)
  const fade = Math.max(1, Math.round(rate * 0.003))
  for (let i = 0; i < samples.length; i++)
    samples[i] *= gain * Math.min(1, i / fade, (samples.length - i - 1) / fade)
  return samples
}

export function waveform(samples) {
  const width = samples.length / 62
  return Array.from({ length: 62 }, (_, i) => {
    let peak = 0
    const end = Math.floor((i + 1) * width)
    for (let n = Math.floor(i * width); n < end; n++) peak = Math.max(peak, Math.abs(samples[n]))
    return Math.min(100, 8 + Math.round(96 * Math.sqrt(peak)))
  })
}

// Punctuation lives in the transcript, not the word keys. Keep the cadence
// of complete recordings untouched and separate clauses on fallback tracks.
function gapsFor(tokens, hanzi, rate) {
  let at = 0
  return tokens.map((token, i) => {
    const punctuation = hanzi?.[at]
    const comma = punctuation === '，'
    const end = ['。', '？', '！'].includes(punctuation)
    if (comma || end) at++
    at += token.split('~')[0].length
    if (!i) return 0
    return Math.round(rate * (end ? 0.28 : comma ? 0.16 : 0.035))
  })
}

export async function renderPrompt(context, lines, word, recording, transcripts = []) {
  const rate = context.sampleRate
  const turns = await Promise.all(
    lines.map(async (tokens, index) => {
      if (recording) {
        try {
          const bytes = await recording(index)
          // Decoding detaches the input. Never detach the stored copy.
          if (bytes) {
            const buffer = await context.decodeAudioData(bytes.slice(0))
            return { whole: true, parts: [cleanClip(buffer, true)] }
          }
        } catch {
          // A local word track remains available if a take is missing or damaged.
        }
      }
      if (!tokens.length) throw Error('Empty line')
      return { whole: false, parts: await Promise.all(tokens.map(word)) }
    }),
  )
  const turnPause = Math.round(rate * 0.48)
  const parts = []
  let size = 0
  const starts = turns.map(({ parts: clips }, index) => {
    if (index) size += turnPause
    const start = size / rate
    const gaps = gapsFor(lines[index], transcripts[index], rate)
    clips.forEach((samples, n) => {
      size += gaps[n]
      parts.push({ samples, at: size })
      size += samples.length
    })
    return start
  })
  if (!size) throw Error('Empty prompt')
  const samples = new Float32Array(size)
  for (const part of parts) samples.set(part.samples, part.at)
  return { samples, starts, recorded: turns.map((turn) => turn.whole) }
}
