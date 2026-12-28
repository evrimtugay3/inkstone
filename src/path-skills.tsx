import React, { useEffect, useEffectEvent, useRef, useState } from 'react'
import { canWrite, createInk } from '../public/ink.js'
import { play, stopAudio } from '../public/audio.js'
import { wordKey } from '../public/levels.js'
import { Icon } from './components'
import { recordingLimit, useSpeechAudio } from './speech-audio'

type WritingProps = {
  character: string
  done: boolean
  onDone: (right: boolean, seconds: number) => void
}
type Mode = 'study' | 'watch' | 'trace' | 'write' | 'paper' | 'compare'
type Progress = { stroke: number; total: number; mistake: boolean; backwards: boolean }

export function PathWriting(props: WritingProps) {
  return <WritingPad key={props.character} {...props} />
}

function WritingPad({ character, done, onDone }: WritingProps) {
  const available = canWrite(character)
  const [attempt, setAttempt] = useState<{ mode: Mode }>({ mode: 'study' })
  const [stroke, setStroke] = useState<Progress | null>(null)
  const [feedback, setFeedback] = useState('')
  const sheet = useRef<HTMLDivElement>(null)
  const pen = useRef<ReturnType<typeof createInk> | null>(null)
  const assisted = useRef(false)
  const recorded = useRef(done)
  const elapsed = useRef(0)
  const since = useRef<number | null>(null)
  const { mode } = attempt
  const paper = mode === 'compare' || mode === 'paper'
  const drawing = mode === 'trace' || mode === 'write'

  useEffect(() => {
    const dialog = document.querySelector('dialog')
    function update() {
      const now = performance.now()
      if (since.current !== null) elapsed.current += now - since.current
      since.current = document.hidden || dialog?.open ? null : now
    }
    update()
    document.addEventListener('visibilitychange', update)
    dialog?.addEventListener('toggle', update)
    return () => {
      document.removeEventListener('visibilitychange', update)
      dialog?.removeEventListener('toggle', update)
    }
  }, [])

  function finish(correct: boolean) {
    const right = correct && !assisted.current
    setFeedback(right ? 'All strokes in order.' : 'Completed with help. Try once more from memory.')
    if (recorded.current || done) return
    recorded.current = true
    const time = elapsed.current + (since.current === null ? 0 : performance.now() - since.current)
    onDone(right, time / 1000)
  }

  // The host refreshes on sync. Keep the active canvas and use the latest callbacks.
  const complete = useEffectEvent(({ mistakes }: { mistakes: number }) => {
    if (mode === 'trace') setFeedback('Outline complete. Choose Write to try from memory.')
    else finish(mistakes === 0)
  })
  useEffect(() => {
    if (!available || !sheet.current || attempt.mode === 'paper') return
    const pad = createInk(sheet.current, character, complete, (next: Progress) => {
      if (attempt.mode === 'write' && next.mistake) assisted.current = true
      setStroke(next)
    })
    pen.current = pad
    const action = attempt.mode
    if (action === 'trace' || action === 'write' || action === 'watch') void pad[action]()
    return () => {
      pad.destroy()
      pen.current = null
    }
  }, [attempt, character, available])

  function begin(next: Mode) {
    if (mode === 'write' && (stroke?.stroke ?? 1) > 1 && !feedback) assisted.current = true
    if (recorded.current || done) assisted.current = false
    setAttempt({ mode: next })
    setStroke(null)
    setFeedback('')
  }
  function hint() {
    if (mode === 'write') assisted.current = true
    void pen.current?.hint()
  }
  const help = {
    study: available
      ? 'Watch the stroke order or trace the outline. Choose Write to try from memory.'
      : 'Study the character, then write it on paper from memory.',
    watch:
      'Follow the strokes in order. Choose Trace for a guided turn or Write to go on your own.',
    trace: 'Follow the highlighted stroke.',
    write: 'Write from memory. A hint counts as help.',
    paper: 'Write the character on paper from memory. Reveal it when you’re ready.',
    compare: 'Check the shape and stroke order against your writing.',
  }[mode]
  return (
    <div className="ps-wrap">
      <div className="ps-layout ps-writing">
        {mode === 'paper' ? (
          <div className="ps-paper">
            <Icon name="NotebookPen" size={40} />
            <strong>Write on paper</strong>
          </div>
        ) : available ? (
          <div ref={sheet} className="inkbox ps-pad" />
        ) : (
          <div className="ps-paper">
            <span className="zh" lang="zh-Hans">
              {character}
            </span>
          </div>
        )}
        <div className="ps-work">
          <div role="status" className="ps-status">
            <strong>
              {feedback ? (
                <>
                  <Icon name="CircleCheck" size={18} />
                  {mode === 'trace' ? 'Tracing complete' : 'Writing complete'}
                </>
              ) : stroke ? (
                'Stroke ' + stroke.stroke + ' of ' + stroke.total
              ) : mode === 'paper' ? (
                'From memory'
              ) : mode === 'compare' ? (
                'Check your work'
              ) : (
                'Stroke order'
              )}
            </strong>
            <p>
              {feedback ||
                (stroke?.mistake
                  ? stroke.backwards
                    ? 'Try the other direction.'
                    : 'Try this stroke again.'
                  : help)}
            </p>
          </div>
          {paper ? (
            <>
              {mode === 'paper' ? (
                <button className="secondary" onClick={() => begin('compare')}>
                  <Icon name="Eye" size={17} />
                  Show answer
                </button>
              ) : (
                !feedback && (
                  <div className="ps-actions">
                    <button className="secondary" onClick={() => finish(false)}>
                      I needed help
                    </button>
                    <button className="primary" onClick={() => finish(true)}>
                      I got it
                    </button>
                  </div>
                )
              )}
              <div className="ps-actions">
                {mode === 'compare' && available && (
                  <button className="text" onClick={() => void pen.current?.watch()}>
                    <Icon name="Play" size={15} />
                    Watch
                  </button>
                )}
                <button className="text" onClick={() => begin('study')}>
                  {available ? 'Back to pad' : 'Try again'}
                </button>
              </div>
            </>
          ) : (
            <>
              {available && (
                <div className="ps-modes" role="group" aria-label="Writing mode">
                  {(['watch', 'trace', 'write'] as const).map((m, i) => (
                    <button key={m} aria-pressed={mode === m} onClick={() => begin(m)}>
                      <Icon name={['Play', 'Brush', 'PenLine'][i]} size={16} />
                      {['Watch', 'Trace', 'Write'][i]}
                    </button>
                  ))}
                </div>
              )}
              <div className="ps-actions">
                {drawing && !feedback && (
                  <button className="text" onClick={hint}>
                    <Icon name="Lightbulb" size={16} />
                    Hint
                  </button>
                )}
                {drawing && (
                  <button className="text" onClick={() => begin(mode)}>
                    <Icon name="RotateCcw" size={16} />
                    Retry
                  </button>
                )}
                <button className="text" onClick={() => begin('paper')}>
                  <Icon name="NotebookPen" size={16} />
                  Use paper
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

type SpeakingProps = {
  word: { hanzi: string; pinyin: string; english: string; entryKey?: string }
  done: boolean
  onDone: () => void
}

export function PathSpeaking(props: SpeakingProps) {
  return <SpeakingTurn key={wordKey(props.word)} {...props} />
}

type Track = 'reference' | 'slow' | 'both' | 'take'

function SpeakingTurn({ word, onDone, done }: SpeakingProps) {
  const mic = useSpeechAudio()
  const [playing, setPlaying] = useState<Track | null>(null)
  const [warning, setWarning] = useState('')
  const active = useRef<{ player?: HTMLAudioElement } | null>(null)
  const locked = mic.stage !== 'idle'

  function stop() {
    const session = active.current
    active.current = null
    if (session?.player) session.player.pause()
    else if (session) stopAudio()
    setPlaying(null)
  }

  useEffect(() => {
    const dialog = document.querySelector('dialog')
    const interrupt = () => {
      if (document.hidden || dialog?.open) stop()
    }
    dialog?.addEventListener('toggle', interrupt)
    document.addEventListener('visibilitychange', interrupt)
    window.addEventListener('inkstone-audio-stop', stop)
    window.addEventListener('pagehide', stop)
    return () => {
      stop()
      dialog?.removeEventListener('toggle', interrupt)
      document.removeEventListener('visibilitychange', interrupt)
      window.removeEventListener('inkstone-audio-stop', stop)
      window.removeEventListener('pagehide', stop)
    }
  }, [])

  async function listen(track: Track) {
    if (playing === track) return stop()
    setWarning('')
    // play() first interrupts any other sound. Install the new session after
    // that signal so a late reference cannot start a discarded comparison.
    if (track === 'take') window.dispatchEvent(new Event('inkstone-audio-stop'))
    const reference = track === 'take' ? null : play(wordKey(word), track === 'slow' ? 0.75 : 1)
    const session: { player?: HTMLAudioElement } = {}
    active.current = session
    setPlaying(track)
    const end = (failed = false) => {
      if (active.current !== session) return
      active.current = null
      setPlaying(null)
      if (failed) setWarning('Could not play this clip. Try again or follow the Pinyin.')
    }
    if (reference && !(await reference)) return end(true)
    if (active.current !== session) return
    if ((track !== 'both' && track !== 'take') || !mic.take) return end()
    const audio = new Audio(mic.take.url)
    session.player = audio
    audio.onended = () => end()
    audio.onerror = () => end(true)
    void audio.play().catch(() => end(true))
  }

  function button(track: Track, label: string, icon: string) {
    const active = playing === track
    return (
      <button
        className={track === 'reference' ? 'primary' : 'secondary'}
        onClick={() => void listen(track)}
        disabled={locked}
      >
        <Icon name={active ? 'Pause' : icon} size={17} />
        {active ? 'Stop' : label}
      </button>
    )
  }

  return (
    <div className="ps-wrap">
      <div className="ps-layout ps-speaking">
        <div className="ps-reference">
          <span className="zh" lang="zh-Hans">
            {word.hanzi}
          </span>
          <span className="py">{word.pinyin}</span>
          <p>{word.english}</p>
          <div className="ps-actions">
            {button('reference', 'Listen', 'Volume2')}
            {button('slow', 'Slow', 'Ear')}
          </div>
        </div>
        <div className="ps-work">
          <div className="ps-status">
            <strong>Listen and repeat</strong>
            <p>Say the word aloud. Match the rise and fall of each syllable.</p>
          </div>
          {locked ? (
            <div className="ps-actions">
              {mic.stage === 'record' ? (
                <>
                  <button className="primary" onClick={mic.stop}>
                    <i className="ps-stop" />
                    Stop
                  </button>
                  <div className="ps-meter" aria-hidden="true">
                    <i style={{ width: mic.meter + '%' }} />
                  </div>
                  <small>
                    {Math.floor(mic.elapsed)} / {recordingLimit} s
                  </small>
                </>
              ) : (
                <small role="status">
                  {mic.stage === 'request' ? 'Allow microphone access…' : 'Preparing your take…'}
                </small>
              )}
              <button className="text" onClick={mic.cancel}>
                Cancel
              </button>
            </div>
          ) : (
            <>
              {mic.take && (
                <div className="ps-actions">
                  {button('take', 'Your take', 'Play')}
                  {button('both', 'Play both', 'Headphones')}
                  <button
                    className="icon"
                    aria-label="Delete take"
                    onClick={() => {
                      stop()
                      mic.clear()
                    }}
                  >
                    <Icon name="Trash2" size={17} />
                  </button>
                </div>
              )}
              <div className="ps-actions">
                <button
                  className="secondary"
                  onClick={() => {
                    setWarning('')
                    void mic.start()
                  }}
                >
                  <Icon name="AudioLines" size={17} />
                  {mic.take ? 'Record again' : 'Record'}
                </button>
                {!done && (
                  <button
                    className="primary"
                    onClick={() => {
                      stop()
                      mic.clear()
                      onDone()
                    }}
                  >
                    I said it aloud
                  </button>
                )}
              </div>
            </>
          )}
          {(warning || mic.error) && (
            <p className="ps-alert" role="status">
              {warning || mic.error}
            </p>
          )}
          {done && (
            <strong className="ps-done" role="status">
              <Icon name="CircleCheck" size={17} />
              Speaking complete
            </strong>
          )}
          <small>
            Recording is optional. Your take stays on this device and clears when you leave this
            step.
          </small>
        </div>
      </div>
    </div>
  )
}
