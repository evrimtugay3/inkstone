// Bundled Audio-CMN recordings and their sources are listed in AUDIO.md.
export const tones = ['ma', 'ba', 'yi', 'shi', 'wen', 'xue', 'shui', 'shu', 'li', 'hao']
const words = new Set(
  [
    '学生 老师 大学 中文 学 书 汉字 学校 同学 看',
    '我 你 他 她 我们 他们 人 朋友 家 名字',
    '你好 好 谢谢 再见 请 对不起 没关系 叫 谁 什么',
    '是 吗 不 呢 也 都 在 有 的 很',
    '今天 明天 昨天 现在 上午 下午 点 分钟 天 星期',
    '水 茶 米饭 苹果 喝 吃 喜欢 想 杯 牛奶',
    '教室 介绍 咖啡 开始 考试 可能 快 快乐 累 旁边 生日 题',
    '中 文 生 一 大 木 汉学',
  ]
    .join(' ')
    .split(' '),
)
const syllables = new Set(tones.flatMap((s) => [1, 2, 3, 4].map((i) => s + i)))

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
  const id = words.has(text)
    ? [...text].map((ch) => ch.codePointAt(0).toString(16)).join('-')
    : syllables.has(text)
      ? text
      : null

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
      const voice = synth
        ?.getVoices()
        .find((v) => v.localService && /^(zh[-_]CN|cmn(?:[-_]Hans)?[-_]CN)$/i.test(v.lang))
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
