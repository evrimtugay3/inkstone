import React, { useEffect, useRef, useState } from 'react'
import { prepareTake, studioRate, takeLimit } from '../public/pcm.js'

type Props = { onTake: (wav: Blob) => void; busy: boolean; label: string; allowImport?: boolean }
type Stage = 'idle' | 'request' | 'test' | 'countdown' | 'record' | 'decode'
type Take = ReturnType<typeof prepareTake>
type Selection = { samples: Float32Array; from: string; to: string }

const interruption = 'inkstone-audio-stop'
const duration = (samples: Float32Array) => samples.length / studioRate

// Web Audio resamples each input format before we downmix and trim it.
export async function decode(file: Blob) {
  if (file.size > 32 * 1024 * 1024) throw Error('Choose a recording smaller than 32 MB.')
  const ctx = new OfflineAudioContext(1, 1, studioRate)
  const decoded = await ctx.decodeAudioData(await file.arrayBuffer())
  if (decoded.duration > 360)
    throw Error('Split recordings longer than six minutes before importing.')
  const mono = new Float32Array(decoded.length)
  for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
    const values = decoded.getChannelData(ch)
    for (let i = 0; i < mono.length; i++) mono[i] += values[i] / decoded.numberOfChannels
  }
  return mono
}

function micFailure(err: unknown) {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError')
      return 'Allow microphone access in site settings and try again.'
    if (err.name === 'NotFoundError') return 'Connect a microphone and try again.'
    if (err.name === 'NotReadableError')
      return 'The microphone is busy. Close other recording apps and try again.'
  }
  return 'Could not start the microphone. Check your browser and input device.'
}

export function Recorder(props: Props) {
  return <VoiceInput {...props} />
}

export function ShadowRecorder() {
  return <VoiceInput busy={false} label="" />
}

function VoiceInput({
  onTake,
  busy,
  label,
  allowImport = false,
}: Omit<Props, 'onTake'> & { onTake?: Props['onTake'] }) {
  const personal = !onTake
  const [stage, setStage] = useState<Stage>('idle')
  const [meter, setMeter] = useState(0)
  const [clock, setClock] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [take, setTake] = useState<Take>()
  const [playing, setPlaying] = useState(false)
  const [selection, setSelection] = useState<Selection>()
  const input = useRef<HTMLInputElement>(null)
  const epoch = useRef(0)
  const release = useRef<(() => void) | null>(null)

  function free() {
    const close = release.current
    release.current = null
    close?.()
  }
  function abort() {
    epoch.current++
    free()
  }
  function cancel() {
    abort()
    setStage('idle')
    setPlaying(false)
  }

  useEffect(() => {
    function hide() {
      if (document.hidden) cancel()
    }
    window.addEventListener(interruption, cancel)
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', cancel)
    return () => {
      window.removeEventListener(interruption, cancel)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', cancel)
      abort()
    }
  }, [])

  function begin() {
    window.dispatchEvent(new Event(interruption))
    setError('')
    return ++epoch.current
  }

  function prepare(samples: Float32Array) {
    try {
      setTake(prepareTake(samples))
      setError('')
    } catch (err) {
      setTake(undefined)
      setError(err instanceof Error ? err.message : 'Please try again.')
    }
  }

  async function read(file: Blob, id: number, imported: boolean) {
    setStage('decode')
    try {
      const samples = await decode(file)
      if (id !== epoch.current) return
      const seconds = duration(samples)
      setSelection(
        imported
          ? { samples, from: '0', to: String(Math.min(takeLimit, Math.ceil(seconds * 100) / 100)) }
          : undefined,
      )
      if (imported && seconds > takeLimit) {
        setTake(undefined)
        setMessage('Select one complete line and check it before saving.')
      } else prepare(samples)
    } catch (err) {
      if (id !== epoch.current) return
      setError(
        err instanceof DOMException || !(err instanceof Error)
          ? 'Could not read this audio. Try another recording or a WAV file.'
          : err.message,
      )
    } finally {
      if (id === epoch.current) setStage('idle')
    }
  }

  async function openMic(test: boolean) {
    const id = begin()
    setMessage('')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !window.AudioContext) {
      setError('Microphone access requires a supported browser and a secure connection.')
      return
    }
    setStage('request')
    setMeter(0)
    setClock(0)
    let timer: number | undefined
    let mic: MediaStream | undefined
    let recorder: MediaRecorder | undefined
    function fail(reason: string) {
      if (id !== epoch.current) return
      cancel()
      setError(reason)
    }
    try {
      const ctx = new AudioContext()
      release.current = () => {
        clearInterval(timer)
        if (recorder?.state === 'recording') recorder.stop()
        mic?.getTracks().forEach((track) => track.stop())
        void ctx.close().catch(() => {})
      }
      const resumed = ctx.resume().catch(() => {})
      mic = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, autoGainControl: false },
      })
      if (id !== epoch.current) {
        mic.getTracks().forEach((track) => track.stop())
        return
      }
      await resumed
      if (id !== epoch.current) return
      mic.getAudioTracks()[0].onended = () => fail('Microphone disconnected. Please record again.')
      const input = ctx.createMediaStreamSource(mic)
      const analyser = ctx.createAnalyser()
      input.connect(analyser)
      analyser.fftSize = 2048
      const waveform = new Float32Array(analyser.fftSize)
      const chunks: Blob[] = []
      if (!test) {
        recorder = new MediaRecorder(mic)
        const mimeType = recorder.mimeType
        recorder.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data)
        }
        recorder.onerror = () => fail('Could not capture this take. Please try again.')
        recorder.onstop = () => {
          if (id !== epoch.current) return
          free()
          void read(new Blob(chunks, { type: chunks[0]?.type || mimeType }), id, false)
        }
      }
      setStage(test ? 'test' : 'countdown')
      let start = performance.now()
      let noisy = 0,
        peak = 0
      timer = window.setInterval(() => {
        if (id !== epoch.current) return
        const time = (performance.now() - start) / 1000
        analyser.getFloatTimeDomainData(waveform)
        let power = 0
        for (const value of waveform) power += value * value
        const rms = Math.sqrt(power / waveform.length)
        const db = 20 * Math.log10(Math.max(rms, 0.00001))
        setMeter(Math.round(Math.min(100, Math.max(0, (db + 60) * 2))))
        setClock(time)
        peak = Math.max(peak, rms)
        // A short room-tone check runs before recording. Count persistent
        // noise rather than rejecting a single rustle at microphone startup.
        if (
          recorder?.state !== 'recording' &&
          time > 0.35 &&
          time < 1.55 &&
          db > -34 &&
          ++noisy === 6
        )
          setMessage('Background sound detected. Find a quieter spot or move closer to the mic.')
        if (test) {
          if (time >= 6) {
            cancel()
            if (peak < 0.003) setError('No signal detected. Check your microphone input.')
            else if (noisy < 6) setMessage('Microphone ready.')
          }
        } else if (recorder?.state === 'inactive' && time >= 3) {
          try {
            recorder.start()
            start = performance.now()
            setStage('record')
            setClock(0)
          } catch (err) {
            fail(micFailure(err))
          }
        } else if (recorder?.state === 'recording' && time >= takeLimit - 0.2) {
          finish()
        }
      }, 75)
    } catch (err) {
      fail(micFailure(err))
    }
  }

  function finish() {
    setStage('decode')
    free()
  }

  function preview() {
    if (!take) return
    if (playing) return cancel()
    const id = begin()
    const url = URL.createObjectURL(take.wav)
    const audio = new Audio(url)
    release.current = () => {
      audio.pause()
      URL.revokeObjectURL(url)
    }
    const done = (failed: boolean) => {
      if (id !== epoch.current) return
      cancel()
      if (failed) setError('Playback unavailable. Try recording again.')
    }
    audio.onended = () => done(false)
    audio.onerror = () => done(true)
    setPlaying(true)
    audio.play().catch(() => done(true))
  }

  const countdown = stage === 'countdown'
  const active = stage === 'record'
  const test = stage === 'test'
  const recording = personal ? 'Record my voice' : 'Start recording'
  return (
    <section
      className={'voice-input' + (personal ? ' local-voice' : '')}
      aria-label={personal ? 'Shadowing' : 'Your recording'}
    >
      {personal && (
        <p>Say the line back, then compare it by ear. Your voice stays on this device.</p>
      )}
      {stage === 'idle' ? (
        <>
          {take && (
            <div className="capture-listen">
              <button type="button" className="text" disabled={busy} onClick={preview}>
                <span
                  className={playing ? 'capture-square' : 'capture-triangle'}
                  aria-hidden="true"
                />
                {playing ? 'Stop playback' : personal ? 'Play my voice' : 'Play take'}
              </button>
              <span>
                {take.seconds.toFixed(1)}s{!personal && ' · WAV · 24 kHz'}
              </span>
              <button
                type="button"
                className="text"
                disabled={busy}
                onClick={() => {
                  cancel()
                  setTake(undefined)
                  setSelection(undefined)
                  setError('')
                  setMessage('')
                }}
              >
                Clear
              </button>
            </div>
          )}
          {selection && (
            <details className="capture-edit" open={!take || undefined}>
              <summary>Trim audio · {duration(selection.samples).toFixed(2)}s</summary>
              <div className="capture-trim">
                {(['from', 'to'] as const).map((key) => (
                  <label key={key}>
                    {key === 'from' ? 'Start' : 'End'} (s)
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      value={selection[key]}
                      disabled={busy}
                      onChange={(e) => {
                        cancel()
                        setError('')
                        setMessage('')
                        setTake(undefined)
                        setSelection({ ...selection, [key]: e.currentTarget.value })
                      }}
                    />
                  </label>
                ))}
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => {
                    cancel()
                    const { samples, from, to } = selection
                    const start = Math.round(Number(from) * studioRate)
                    const end = Math.round(Number(to) * studioRate)
                    if (
                      !from ||
                      !to ||
                      start < 0 ||
                      end <= start ||
                      end > samples.length + studioRate * 0.01
                    ) {
                      setError('Choose a valid start and end within this recording.')
                      return
                    }
                    setMessage('')
                    prepare(samples.subarray(start, end))
                  }}
                >
                  Apply trim
                </button>
              </div>
            </details>
          )}
          <div className="capture-buttons">
            <button
              type="button"
              className={take ? 'secondary' : personal ? 'text' : 'primary'}
              disabled={busy}
              onClick={() => void openMic(false)}
            >
              <span className="capture-dot" aria-hidden="true" />
              {take ? 'Retry' : recording}
            </button>
            {!take && !personal && (
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => void openMic(true)}
              >
                Check mic
              </button>
            )}
            {allowImport && (
              <>
                <input
                  aria-label="Choose audio file"
                  ref={input}
                  hidden
                  type="file"
                  accept="audio/*,.wav,.mp3,.m4a,.ogg,.webm"
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0]
                    event.currentTarget.value = ''
                    if (!file) return
                    setMessage('')
                    void read(file, begin(), true)
                  }}
                />
                <button
                  type="button"
                  className="text"
                  disabled={busy}
                  onClick={() => input.current?.click()}
                >
                  Import audio
                </button>
              </>
            )}
            {take && onTake && (
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={() => {
                  cancel()
                  onTake(take.wav)
                }}
              >
                {busy ? 'Saving…' : label}
              </button>
            )}
          </div>
          {!personal && (
            <p>
              {take
                ? 'Silence trimmed and level balanced. Play the line before sending it for review.'
                : 'Each line can be up to 18 seconds. Microphone access starts only when you choose to record or check it.'}
            </p>
          )}
        </>
      ) : (
        <>
          <div className="capture-monitor">
            <strong role="status">
              {active
                ? 'Recording'
                : countdown
                  ? 'Get ready'
                  : test
                    ? 'Mic check'
                    : stage === 'request'
                      ? 'Waiting for microphone access…'
                      : 'Preparing audio…'}
            </strong>
            {(active || countdown || test) && (
              <>
                <progress max={100} value={meter} aria-label="Microphone level" />
                <span>
                  {countdown
                    ? Math.max(1, 3 - Math.floor(clock))
                    : test
                      ? Math.max(0, Math.ceil(6 - clock)) + 's'
                      : clock.toFixed(1) + 's'}
                </span>
              </>
            )}
          </div>
          <p>
            {test
              ? clock < 1.6
                ? 'Stay quiet for a moment.'
                : 'Say a few words and check the meter.'
              : countdown
                ? 'Stay quiet until recording starts.'
                : active
                  ? 'Speak naturally. Recording stops at 18 seconds.'
                  : ''}
          </p>
          <div className="capture-buttons">
            {active && (
              <button className="primary" type="button" onClick={finish}>
                <span className="capture-square" aria-hidden="true" />
                Stop recording
              </button>
            )}
            <button className="text" type="button" onClick={cancel}>
              {test ? 'End check' : 'Cancel'}
            </button>
          </div>
        </>
      )}
      {message && (
        <p role="status" className="capture-notice">
          {message}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
