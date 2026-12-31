import { cleanClip, renderPrompt, waveform } from './prompt-track.js'
import { encodeWav } from './pcm.js'
import { sentenceFile, isListeningClip } from './voices.js'
import { catalog as words } from './glossary.js'
import { courseWords } from './course-words.js'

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
for (const word of courseWords) clips.set(word.entryKey, clips.get(word.hanzi))
clips.set('地~ground', clips.get('第')) // Both pronounced dì.
clips.set('种~kind', 'zhong3')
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

globalThis.window?.addEventListener?.('inkstone-audio-stop', stopAudio)
function beginPlayback() {
  stopAudio()
  globalThis.window?.dispatchEvent?.(new Event('inkstone-audio-stop'))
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
  beginPlayback()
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
        if (progress)
          audio.ontimeupdate = () => {
            if (!finished && audio.duration > 0)
              progress(Math.min(1, audio.currentTime / audio.duration))
          }
        if (onStart)
          audio.onplaying = () => {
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

// Decoded words contain no user audio. Keep Studio takes out of this cache.
let context
const decoded = new Map()
function wordUrl(text) {
  const id = clips.get(text)
  if (!id) throw Error('Missing recording')
  return new URL('./audio/' + id + '.mp3', import.meta.url).href
}
async function sample(ctx, text) {
  const url = wordUrl(text)
  if (decoded.has(url)) return decoded.get(url)
  const response = await fetch(url)
  if (!response.ok) throw Error('Recording unavailable')
  const samples = cleanClip(await ctx.decodeAudioData(await response.arrayBuffer()))
  if (decoded.size >= 70) decoded.delete(decoded.keys().next().value)
  decoded.set(url, samples)
  return samples
}

/**
 * @param {string[][]} lines
 * @param {(duration:number)=>void} ready
 * @param {{speed?:number, transcripts?:string[], recording?:(index:number)=>Promise<ArrayBuffer|null>,
 *   onTrack?:(levels:number[],recorded:boolean[])=>void,
 *   onProgress?:(index:number,progress:number)=>void,
 *   onInterrupted?:()=>void}} [options]
 */
export async function playPrompt(lines, ready, options = {}) {
  beginPlayback()
  const speed = options.speed || 1
  return new Promise((resolve) => {
    let done = false,
      started = false
    let stop, interval, url
    function finish(success) {
      if (done) return
      done = true
      clearTimeout(timeout)
      clearInterval(interval)
      cancel = null
      if (!success) stop?.()
      if (url) URL.revokeObjectURL(url)
      resolve(success)
    }
    cancel = () => {
      finish(false)
      options.onInterrupted?.()
    }
    const timeout = setTimeout(() => finish(false), 100000)
    function begin(duration) {
      if (done || started) return
      started = true
      ready(duration)
    }

    // The media element preserves Mandarin tones when changing speed.
    function playOne(src, onStart, next) {
      const audio = new Audio(src)
      audio.preservesPitch = true
      audio.playbackRate = speed
      audio.onplaying = () => {
        audio.onplaying = null
        if (!done) onStart(audio)
      }
      audio.onended = () => {
        if (!done) next()
      }
      audio.onerror = () => finish(false)
      stop = () => audio.pause()
      audio.play().catch(() => finish(false))
    }

    // Older browsers can still play the original files without a decoder.
    async function simple() {
      const parts = []
      const recorded = []
      for (const [index, line] of lines.entries()) {
        let bytes
        try {
          bytes = await options.recording?.(index)
        } catch {}
        if (done) return
        const whole = bytes?.byteLength >= 4
        recorded.push(whole)
        if (whole)
          parts.push({
            index,
            blob: new Blob([bytes], {
              type:
                new DataView(bytes).getUint32(0) === 0x52494646 /* RIFF */
                  ? 'audio/wav'
                  : 'audio/mpeg',
            }),
          })
        else for (const text of line) parts.push({ index, src: wordUrl(text) })
      }
      options.onTrack?.([], recorded)
      function playAt(i) {
        if (url) URL.revokeObjectURL(url)
        url = undefined
        if (!parts[i]) return finish(i > 0)
        const { index, src, blob } = parts[i]
        if (blob) url = URL.createObjectURL(blob)
        playOne(
          url || src,
          () => {
            begin(0)
            options.onProgress?.(index, i / parts.length)
          },
          () => playAt(i + 1),
        )
      }
      if (!done) playAt(0)
    }

    async function schedule() {
      if (!globalThis.AudioContext) return simple()
      const ctx = (context ??= new AudioContext())
      await ctx.resume()
      if (done) return
      const track = await renderPrompt(
        ctx,
        lines,
        (text) => sample(ctx, text),
        options.recording,
        options.transcripts,
      )
      if (done) return
      const { samples, starts, recorded } = track
      const seconds = samples.length / ctx.sampleRate
      options.onTrack?.(waveform(samples), recorded)
      if (done) return
      function follow(clock) {
        const update = () => {
          const position = clock()
          const index = starts.findLastIndex((at) => at <= position)
          options.onProgress?.(Math.max(0, index), Math.min(1, position / seconds))
        }
        interval = setInterval(update, 55)
        update()
        begin(seconds / speed)
      }
      if (speed !== 1) {
        url = URL.createObjectURL(encodeWav(samples, ctx.sampleRate))
        playOne(
          url,
          (audio) => follow(() => audio.currentTime),
          () => finish(true),
        )
        return
      }
      // Normal and timed playback start on the unlocked AudioContext, including
      // the first play on mobile. Nothing is charged while a track is loading.
      const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate)
      buffer.copyToChannel(samples, 0)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)
      source.onended = () => finish(true)
      const at = ctx.currentTime
      source.start(at)
      stop = () => source.stop()
      follow(() => ctx.currentTime - at)
    }
    schedule().catch(() => finish(false))
  })
}
