import { useCallback, useEffect, useRef, useState } from 'react'
import { analyzeSpeech } from '../public/speech-analysis.js'
import { encodeWav, studioRate } from '../public/pcm.js'
import { decode } from './recorder'

export const recordingLimit = 30
export type SpeechStats = ReturnType<typeof analyzeSpeech>
type Take = SpeechStats & { url: string }
type Stage = 'idle' | 'request' | 'record' | 'decode'
type Session = { release?: () => void; recording?: boolean }
const interruption = 'inkstone-audio-stop'

function micError(err: unknown) {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError')
      return 'Allow microphone access in site settings and try again.'
    if (err.name === 'NotFoundError') return 'Connect a microphone and try again.'
    if (err.name === 'NotReadableError')
      return 'The microphone is busy. Close other recording apps and try again.'
  }
  return 'Could not start the microphone. Check your input device and try again.'
}

function release(session: Session) {
  const free = session.release
  session.release = undefined
  session.recording = false
  free?.()
}

function closeTracks(stream?: MediaStream) {
  stream?.getTracks().forEach((track) => track.stop())
}

export function useSpeechAudio(referenceUrl?: string | null) {
  const [reference, setReference] = useState<SpeechStats | null>(null)
  const [referenceError, setReferenceError] = useState('')
  const [take, setTake] = useState<Take | null>(null)
  const [stage, setStage] = useState<Stage>('idle')
  const [meter, setMeter] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState('')
  const active = useRef<Session | null>(null)
  const url = useRef<string | null>(null)

  const discard = useCallback(() => {
    const session = active.current
    active.current = null
    if (session) release(session)
  }, [])

  const cancel = useCallback(() => {
    discard()
    setStage('idle')
    setMeter(0)
    setElapsed(0)
  }, [discard])

  const forget = useCallback(() => {
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = null
  }, [])

  const clear = useCallback(() => {
    cancel()
    forget()
    setTake(null)
    setError('')
  }, [cancel, forget])

  useEffect(() => {
    const hide = () => {
      if (document.hidden) cancel()
    }
    const dialog = document.querySelector('dialog')
    const opened = () => {
      if (dialog?.open) cancel()
    }
    dialog?.addEventListener('toggle', opened)
    window.addEventListener(interruption, cancel)
    window.addEventListener('hashchange', cancel)
    window.addEventListener('pagehide', cancel)
    document.addEventListener('visibilitychange', hide)
    return () => {
      dialog?.removeEventListener('toggle', opened)
      window.removeEventListener(interruption, cancel)
      window.removeEventListener('hashchange', cancel)
      window.removeEventListener('pagehide', cancel)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [cancel])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    clear()
    setReference(null)
    setReferenceError('')
    async function readReference(path: string) {
      try {
        const res = await fetch(path, { signal, mode: 'same-origin' })
        if (!res.ok) throw Error()
        const samples = await decode(await res.blob())
        if (!signal.aborted) setReference(analyzeSpeech(samples, studioRate))
      } catch {
        if (!signal.aborted) setReferenceError('Could not analyze the reference audio.')
      }
    }
    if (referenceUrl) void readReference(referenceUrl)
    return () => {
      controller.abort()
      discard()
      forget()
    }
  }, [referenceUrl, clear, discard, forget])

  const stop = useCallback(() => {
    const session = active.current
    if (!session?.recording) return
    setStage('decode')
    release(session)
  }, [])

  // Keep the previous take on cancellation or failure. Only the prompt is
  // fetched. A new take exists solely as an in-memory local playback URL.
  async function start(onRecording?: () => void | (() => void)) {
    window.dispatchEvent(new Event(interruption))
    setError('')
    if (
      !navigator.mediaDevices?.getUserMedia ||
      !window.MediaRecorder ||
      !window.AudioContext ||
      !window.OfflineAudioContext
    ) {
      setError('Recording requires a supported browser and a secure connection.')
      return
    }
    const session: Session = {}
    active.current = session
    setStage('request')
    function fail(message: string) {
      if (active.current !== session) return
      cancel()
      setError(message)
    }
    let mic: MediaStream | undefined
    let recorder: MediaRecorder | undefined
    let timer: number | undefined
    let stopShadow: (() => void) | void
    try {
      const ctx = new AudioContext()
      session.release = () => {
        clearInterval(timer)
        try {
          if (recorder?.state === 'recording') recorder.stop()
        } catch {
          fail('Could not finish this take. Please record again.')
        }
        closeTracks(mic)
        void ctx.close().catch(() => {})
        stopShadow?.()
      }
      void ctx.resume().catch(() => {})
      mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
      // A permission request may resolve after navigation or cancellation.
      if (active.current !== session) return closeTracks(mic)
      const track = mic.getAudioTracks()[0]
      const disconnected = () => fail('Microphone disconnected. Please record again.')
      if (!track || track.readyState === 'ended') return disconnected()
      track.onended = disconnected

      const analyser = ctx.createAnalyser()
      analyser.fftSize = 2048
      ctx.createMediaStreamSource(mic).connect(analyser)
      const data = new Float32Array(analyser.fftSize)
      const chunks: Blob[] = []
      recorder = new MediaRecorder(mic)
      const mime = recorder.mimeType
      recorder.ondataavailable = ({ data }) => {
        if (active.current === session && data.size) chunks.push(data)
      }
      recorder.onerror = () => fail('Could not capture this take. Please try again.')
      recorder.onstop = async () => {
        if (active.current !== session) return
        stop()
        if (!chunks.length) return fail('No audio captured. Try recording again.')
        try {
          const samples = await decode(new Blob(chunks, { type: chunks[0].type || mime }))
          if (active.current !== session) return
          const stats = analyzeSpeech(samples, studioRate)
          if (stats.speakingSeconds < 0.12)
            return fail('No clear audio. Move closer to the microphone and try again.')
          // A local WAV gives the player a seekable timeline even when the
          // browser records a WebM stream with unknown duration.
          const next = URL.createObjectURL(encodeWav(samples, studioRate))
          forget()
          url.current = next
          setTake({ ...stats, url: next })
          cancel()
        } catch {
          fail('Could not read this take. Please record again.')
        }
      }
      recorder.start()
      session.recording = true
      setStage('record')
      const started = performance.now()
      timer = window.setInterval(() => {
        if (active.current !== session || !session.recording) return
        const seconds = (performance.now() - started) / 1000
        if (seconds >= recordingLimit) return stop()
        setElapsed(seconds)
        analyser.getFloatTimeDomainData(data)
        let power = 0
        for (const sample of data) power += sample * sample
        const db = 10 * Math.log10(Math.max(1e-10, power / data.length))
        setMeter(Math.round(Math.min(100, Math.max(0, (db + 60) * 2))))
      }, 75)
      stopShadow = onRecording?.()
    } catch (err) {
      fail(micError(err))
    }
  }

  return {
    stage,
    meter,
    elapsed,
    error,
    take,
    reference,
    referenceError,
    start,
    stop,
    cancel,
    clear,
  }
}
