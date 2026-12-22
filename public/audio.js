import { sentenceFile, isListeningClip } from './voices.js'
import { catalog as words } from './glossary.js'

// Each course word has a bundled clip. Traditional spellings use the same recording.
// AUDIO.md lists the sources, including clips assembled from shorter recordings.
export const tones = ['ma', 'ba', 'yi', 'shi', 'wen', 'xue', 'shui', 'shu', 'li', 'hao']
const clips = new Map()
for (const { hanzi, traditional, entryKey } of words) {
  if (entryKey) continue
  const id = fileId(hanzi)
  clips.set(hanzi, id)
  if (traditional) clips.set(traditional, id)
}
clips.set('只~only', '53ea-only')
// Distinct senses may share a recording.
clips.set('点~336', clips.get('点'))
clips.set('花~358', clips.get('花'))
clips.set('过~351', '8fc7-neutral')
for (const text of ['中', '文', '生', '木', '汉学']) clips.set(text, fileId(text))
clips.set('漢學', fileId('汉学'))
for (const s of tones) {
  for (let i = 1; i <= 4; i++) clips.set(s + i, s + i)
}

function fileId(text) {
  return [...text].map((ch) => ch.codePointAt(0).toString(16)).join('-')
}

/** True for a local recording, regardless of installed speech voices. */
export function hasRecording(text) {
  return clips.has(String(text ?? '').trim())
}

export function localVoice() {
  return globalThis.speechSynthesis
    ?.getVoices()
    .find((v) => v.localService && /^(zh[-_]CN|cmn(?:[-_]Hans)?[-_]CN)$/i.test(v.lang))
}

let cancel = null

export function stopAudio() {
  cancel?.()
}

/** Resolves true after the clip finishes. Interruptions and unavailable audio return false. */
export async function play(text, speed = 1) {
  const path = typeof text === 'string' && !clips.has(text.trim()) ? sentenceFile(text) : undefined
  return startAudio(text, speed, path)
}

/** @param {string} path
 * @param {number} speed
 * @param {(fraction:number)=>void} progress
 */
export async function playRecording(path, speed, progress) {
  if (!isListeningClip(path)) return false
  return startAudio(path, speed, path, () => progress(0), progress)
}
// Only package-owned narration paths can be requested by a reading.
export async function playNarration(path, speed = 1) {
  if (!/^\/(books|daily)\/[a-z0-9/_-]+\.mp3$/i.test(path)) return false
  return startAudio(path, speed, path)
}
function startAudio(text, speed, path = undefined, onStart = undefined, progress = undefined) {
  stopAudio()
  text = String(text ?? '').trim()
  if (!text) return false
  const rate = Math.max(0.5, Math.min(1.5, Number(speed) || 1))
  const id = clips.get(text)

  return new Promise((resolve) => {
    let stop
    let finished = false
    const finish = (success) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      cancel = null
      if (!success) stop?.()
      resolve(success)
    }
    cancel = () => finish(false)
    const timer = setTimeout(cancel, path ? 180000 : 30000)
    try {
      if (path || id) {
        const audio = new Audio(path || new URL('./audio/' + id + '.mp3', import.meta.url).href)
        audio.playbackRate = rate
        audio.preservesPitch = true
        if (progress) audio.ontimeupdate = () => {
          if (!finished && audio.duration > 0) progress(Math.min(1, audio.currentTime / audio.duration))
        }
        if (onStart) audio.onplaying = () => {
          audio.onplaying = null
          if (!finished) onStart()
        }
        audio.onended = () => finish(true)
        audio.onerror = cancel
        stop = () => audio.pause()
        audio.play().catch(cancel)
        return
      }

      // Never send custom study text to a remote speech service.
      const synth = globalThis.speechSynthesis
      const voice = localVoice()
      if (!voice || !/[\u3400-\u9fff]/u.test(text)) return finish(false)
      const speech = new SpeechSynthesisUtterance(text)
      speech.lang = voice.lang
      speech.voice = voice
      speech.rate = rate
      speech.onend = () => finish(true)
      speech.onerror = cancel
      stop = () => synth.cancel()
      synth.speak(speech)
    } catch {
      finish(false)
    }
  })
}

// Decode a whole prompt before playing. The network then has no effect on
// the spacing between words, even when the first request is slow.
let context
const decoded = new Map()
async function sample(ctx, text) {
  const id = clips.get(text)
  if (!id) throw Error('Missing recording')
  if (decoded.has(id)) return decoded.get(id)
  const response = await fetch(new URL('./audio/' + id + '.mp3', import.meta.url))
  if (!response.ok) throw Error('Recording unavailable')
  const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
  const channel = buffer.getChannelData(0)
  let start = 0,
    end = channel.length,
    peak = 0
  for (const value of channel) peak = Math.max(peak, Math.abs(value))
  if (!peak) throw Error('Silent recording')
  const threshold = peak * 0.012
  while (start < end && Math.abs(channel[start]) < threshold) start++
  while (end > start && Math.abs(channel[end - 1]) < threshold) end--
  const offset = Math.max(0, start / buffer.sampleRate - 0.045)
  const duration = Math.min(buffer.duration, end / buffer.sampleRate + 0.065) - offset
  const clip = { buffer, offset, duration, gain: Math.min(3, 0.86 / peak) }
  if (decoded.size >= 70) decoded.delete(decoded.keys().next().value)
  decoded.set(id, clip)
  return clip
}

/** @param {string[][]} lines
 * @param {(duration:number)=>void} ready
 */
export async function playPrompt(lines, ready) {
  stopAudio()
  if (!globalThis.AudioContext) {
    for (const [i, token] of lines.flat().entries()) {
      const started = i === 0 ? () => ready(0) : undefined
      if (!(await startAudio(token, 1, undefined, started))) return false
    }
    return true
  }
  const sources = []
  return new Promise((resolve) => {
    let done = false
    const finish = (success) => {
      if (done) return
      done = true
      if (!success) for (const source of sources) source.stop()
      clearTimeout(timeout)
      cancel = null
      resolve(success)
    }
    cancel = () => finish(false)
    const timeout = setTimeout(cancel, 60000)
    async function schedule() {
      const ctx = (context ??= new AudioContext())
      await ctx.resume()
      const clips = await Promise.all(lines.map((line) => Promise.all(line.map((t) => sample(ctx, t)))))
      if (done) return
      const start = ctx.currentTime + 0.04
      let at = start
      for (const line of clips) {
        for (const { buffer, gain, offset, duration } of line) {
          const source = ctx.createBufferSource()
          source.buffer = buffer
          const volume = ctx.createGain()
          volume.gain.value = gain
          source.connect(volume).connect(ctx.destination)
          source.start(at, offset, duration)
          sources.push(source)
          at += duration + 0.035
        }
        at += 0.48
      }
      sources.at(-1).onended = () => finish(true)
      ready(at - start - 0.515)
    }
    schedule().catch(() => finish(false))
  })
}
