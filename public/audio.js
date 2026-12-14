import { words } from './lessons.js'

// Each course word has a bundled clip. Traditional spellings use the same recording.
// AUDIO.md lists the sources, including seven clips assembled from shorter recordings.
export const tones = ['ma', 'ba', 'yi', 'shi', 'wen', 'xue', 'shui', 'shu', 'li', 'hao']
const clips = new Map()
for (const { hanzi, traditional } of words) {
  const id = fileId(hanzi)
  clips.set(hanzi, id)
  if (traditional) clips.set(traditional, id)
}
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
    const timer = setTimeout(cancel, 30000)
    try {
      if (id) {
        const audio = new Audio(new URL('./audio/' + id + '.mp3', import.meta.url).href)
        audio.playbackRate = rate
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
