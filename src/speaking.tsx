import React, { useEffect, useRef, useState } from 'react'
import { Icon } from './components'
import { voiceSets } from '../public/voices.js'
import { conversations, speakingTurns } from '../public/speaking.js'
import { useSpeechAudio, type SpeechStats, recordingLimit } from './speech-audio'
import { analyze, ClipButton } from './translate'
import { translatePhrase } from '../public/phrases.js'

type Topic = (typeof voiceSets)[number]
type Turn = {
  line: string[]
  cue: string[] | null
  closing: string[] | null
  dialogue: number
  index: number
}
type Mode = 'Repeat' | 'Shadow' | 'Roleplay'
const modes = [
  ['Repeat', 'Headphones', 'Listen first, then say the line in your own voice.'],
  ['Shadow', 'AudioLines', 'Wear headphones and speak along with the recording.'],
  ['Roleplay', 'Repeat2', 'Listen to your partner, then answer in Mandarin.'],
] as const
const hub = '#practice/speaking'

function Microphone({ size = 19 }: { size?: number }) {
  return (
    <svg
      role="presentation"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <rect x="9" y="2" width="6" height="13" rx="3" />
      <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6" />
    </svg>
  )
}
export function SpeakingLink() {
  return (
    <a className="listen-link row sp-entry" href={hub}>
      <span className="listen-round">
        <Microphone size={23} />
      </span>
      <span className="grow">
        <strong>Speaking practice</strong>
        <small>Repeat, shadow and play both sides of a dialogue</small>
      </span>
      <Icon name="ChevronRight" />
    </a>
  )
}

// One transport for all the clips, including a local take. Starting a new
// clip cancels pending loops and comparisons as well as active playback.
function usePlayer() {
  const [playing, setPlaying] = useState('')
  const [progress, setProgress] = useState(0)
  const [message, notice] = useState('')
  const audio = useRef<HTMLAudioElement | null>(null)
  const frame = useRef(0)
  const timer = useRef(0)
  function stop() {
    const el = audio.current
    audio.current = null
    if (el) {
      el.onended = el.onerror = null
      el.pause()
    }
    window.cancelAnimationFrame(frame.current)
    window.clearTimeout(timer.current)
    setPlaying('')
    setProgress(0)
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop()
    }
    const modal = document.querySelector('dialog')
    const opened = () => {
      if (modal?.open) stop()
    }
    modal?.addEventListener('toggle', opened)
    window.addEventListener('inkstone-audio-stop', stop)
    window.addEventListener('pagehide', stop)
    document.addEventListener('visibilitychange', hide)
    return () => {
      stop()
      modal?.removeEventListener('toggle', opened)
      window.removeEventListener('inkstone-audio-stop', stop)
      window.removeEventListener('pagehide', stop)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  function play(files: string[], rate = 1, shadow = false, onFail?: () => void) {
    if (!shadow) window.dispatchEvent(new Event('inkstone-audio-stop'))
    stop()
    notice('')
    const el = new Audio()
    audio.current = el
    const fail = () => {
      if (el !== audio.current) return
      stop()
      onFail?.()
      notice(
        shadow
          ? 'The reference did not start. Listen once, then try shadowing again.'
          : 'Audio could not start. Try playing the line again.',
      )
    }
    function start(i: number) {
      if (el !== audio.current) return
      const file = files[i]
      setPlaying(file)
      el.onerror = fail
      el.src = file
      el.playbackRate = file.startsWith('blob:') ? 1 : rate
      el.onended = () => {
        window.cancelAnimationFrame(frame.current)
        if (!files[i + 1]) return stop()
        setProgress(1)
        timer.current = window.setTimeout(() => start(i + 1), 450)
      }
      void el.play().catch(fail)
      function tick() {
        if (el !== audio.current) return
        setProgress(el.duration ? el.currentTime / el.duration : 0)
        frame.current = window.requestAnimationFrame(tick)
      }
      tick()
    }
    start(0)
    return stop
  }
  return { playing, progress, message, play, stop }
}
type Player = ReturnType<typeof usePlayer>
function Wave({ stats, progress }: { stats: SpeechStats; progress: number }) {
  const bins = 84
  return (
    <svg className="sp-wave" aria-hidden="true" viewBox="0 0 336 48" preserveAspectRatio="none">
      {Array.from({ length: bins }, (_, i) => {
        const unit = stats.waveform.length / bins
        const level = Math.max(
          0,
          ...stats.waveform.slice(Math.floor(i * unit), Math.ceil((i + 1) * unit)),
        )
        const h = 3 + 42 * level
        return (
          <rect
            key={i}
            x={i * 4}
            y={(48 - h) / 2}
            width={2.6}
            height={h}
            rx="1.3"
            fill="currentColor"
            opacity={(i + 1) / bins <= progress ? 1 : 0.38}
          />
        )
      })}
    </svg>
  )
}
function Track({
  file,
  stats,
  player,
  mine = false,
  speed = 1,
  locked = false,
  children,
}: {
  file: string
  stats: SpeechStats | null
  player: Player
  mine?: boolean
  speed?: number
  locked?: boolean
  children?: React.ReactNode
}) {
  const active = player.playing === file
  const label = mine ? 'Your take' : 'Reference'
  const progress = active ? player.progress : 0
  return (
    <div className={'sp-track' + (mine ? ' mine' : '')}>
      <button
        className="sp-play"
        disabled={locked}
        aria-label={(active ? 'Stop ' : 'Play ') + label.toLowerCase()}
        onClick={() => (active ? player.stop() : player.play([file], speed))}
      >
        <Icon name={active ? 'Pause' : 'Play'} size={19} />
      </button>
      <div className="sp-signal">
        <div className="split">
          <strong>{label}</strong>
          <small>
            {stats && (active ? progress * stats.seconds : stats.seconds).toFixed(1) + ' s'}
          </small>
        </div>
        {stats ? <Wave stats={stats} progress={progress} /> : <div className="sp-loading-line" />}
      </div>
      {children}
    </div>
  )
}

const duration = (a: SpeechStats) => Math.max(0, a.speechEnd - a.speechStart)
const seconds = (s: number) => s.toFixed(1) + ' s'
function Pitch({ stats, mine = false }: { stats: SpeechStats; mine?: boolean }) {
  let path = '',
    move = true
  stats.pitch.forEach((note, i) => {
    if (note === null) {
      move = true
      return
    }
    // Align the detected speech spans so time spent reaching for Stop
    // does not squash one curve against the left edge of the chart.
    const time = ((i + 0.5) / stats.pitch.length) * stats.seconds
    if (time < stats.speechStart || time >= stats.speechEnd) return
    const x = ((time - stats.speechStart) / duration(stats)) * 600
    const y = 60 - Math.max(-10, Math.min(10, note)) * 5.3
    path += (move ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1)
    move = false
  })
  return (
    <path
      d={path}
      className={mine ? 'sp-user' : ''}
      fill="none"
      vectorEffect="non-scaling-stroke"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeDasharray={mine ? '6 4' : undefined}
    />
  )
}
function Comparison({
  refStats,
  take,
  text,
  speed,
}: {
  refStats: SpeechStats
  take: SpeechStats
  text: string
  speed: number
}) {
  const count = [...text.matchAll(/\p{Script=Han}/gu)].length
  const rate = (s: SpeechStats) => (duration(s) && count ? (count / duration(s)).toFixed(1) : '—')
  const pitch = [refStats, take].every((s) => s.pitch.filter((v) => v !== null).length >= 3)
  return (
    <section className="sp-comparison">
      <div className="split flex-wrap">
        <h2>Voice comparison</h2>
        <span className="sp-key">
          Reference <span className="sp-user">Your take</span>
        </span>
      </div>
      <div className="sp-numbers">
        {[
          ['Time', seconds(duration(refStats)), seconds(duration(take))],
          ['Syllables / s', rate(refStats), rate(take)],
          ['Pauses', refStats.pauses, take.pauses],
        ].map(([name, first, last]) => (
          <div key={name}>
            <small>{name}</small>
            <strong>
              {first} <span className="sp-user">{last}</span>
            </strong>
          </div>
        ))}
      </div>
      <strong>Pitch contour</strong>
      {pitch ? (
        <>
          <svg
            className="sp-pitch"
            viewBox="0 0 600 120"
            preserveAspectRatio="none"
            role="img"
            aria-label="Relative pitch from start to finish. The solid line is the reference and the dashed line is your voice."
          >
            <path
              d="M0 15H600 M0 60H600 M0 105H600 M150 0V120 M300 0V120 M450 0V120"
              stroke="var(--line)"
              fill="none"
              strokeDasharray="3 4"
            />
            <Pitch stats={refStats} />
            <Pitch stats={take} mine />
          </svg>
          <p>
            Compare where your pitch rises and falls. Each curve spans the detected speech, centered
            on that voice’s median pitch. Gaps indicate unvoiced or unclear sounds.
          </p>
        </>
      ) : (
        <p>Too little clear pitch to draw both curves. Try again in a quiet place.</p>
      )}
      <details>
        <summary>How to read these estimates</summary>
        <p>
          Time runs from the first to the last detected sound. Pace assumes you said the whole line,
          with one syllable per character. Pauses are internal gaps of at least 0.25 s. The
          reference uses its original speed{speed !== 1 ? ' even during slow playback' : ''}. These
          are listening aids. No pronunciation score is assigned.
        </p>
      </details>
    </section>
  )
}
function Partner({
  line,
  player,
  speed,
  locked,
  title,
}: {
  line: string[]
  player: Player
  speed: number
  locked: boolean
  title: string
}) {
  const [file, hanzi, pinyin, english] = line
  const active = player.playing === file
  return (
    <div className="sp-partner">
      <button
        className="icon"
        disabled={locked}
        aria-label={active ? 'Stop partner' : 'Play partner'}
        onClick={() => (active ? player.stop() : player.play([file], speed))}
      >
        <Icon name={active ? 'Pause' : 'Volume2'} />
      </button>
      <div className="grow">
        <small>{title}</small>
        <div lang="zh-Hans" className="zh">
          {hanzi}
        </div>
        <details>
          <summary>Show meaning</summary>
          <p>
            {pinyin} · {english}
          </p>
        </details>
      </div>
    </div>
  )
}

function Exercise({
  turn,
  mode,
  role,
  player,
  speed,
  changeSpeed,
  hints,
  setHints,
  busy,
  changeRole,
  labels,
  step,
  move,
  final,
}: {
  turn: Turn
  mode: Mode
  role: number
  player: Player
  speed: number
  changeSpeed: (v: number) => void
  hints: boolean
  setHints: (on: boolean) => void
  busy: (v: boolean) => void
  changeRole: () => void
  labels: string
  step: number
  move: (i: number) => void
  final: boolean
}) {
  const [file, hanzi, pinyin, english] = turn.line
  const mic = useSpeechAudio(file)
  const show = mode === 'Roleplay' || hints
  const [outro, finish] = useState(false)
  const [reveal, setReveal] = useState(mode !== 'Roleplay')
  const locked = mic.stage !== 'idle'
  const take = mic.take
  const shadow = mode === 'Shadow'
  const hasCue = mode === 'Roleplay' && turn.cue
  const tokens = translatePhrase(hanzi, 'zh')?.tokens ?? [...hanzi]
  useEffect(() => {
    busy(locked)
    return () => busy(false)
  }, [locked, busy])
  function start() {
    player.stop()
    void mic.start(shadow ? () => player.play([file], speed, true, mic.cancel) : undefined)
  }
  function next() {
    if (turn.closing && !outro) {
      finish(true)
      player.play([turn.closing[0]], speed)
    } else move(step + 1)
  }
  return (
    <div className="sp-work">
      <div className="sp-sheet">
        <div className="sp-mini split">
          <span>{labels}</span>
          {mode === 'Roleplay' && (
            <button
              className="text"
              title="Change speakers and restart this dialogue"
              disabled={locked}
              onClick={changeRole}
            >
              <Icon name="Repeat2" size={16} />
              You’re {role ? 'B' : 'A'} · Switch
            </button>
          )}
          {mode !== 'Roleplay' && (
            <button className="text" aria-pressed={show} onClick={() => setHints(!show)}>
              <Icon name="Eye" size={16} />
              {show ? 'Hide hints' : 'Show hints'}
            </button>
          )}
        </div>
        {hasCue && (
          <Partner
            line={hasCue}
            title={'Partner · ' + (role ? 'A' : 'B')}
            player={player}
            speed={speed}
            locked={locked}
          />
        )}
        <section aria-live="polite" className={'sp-art' + (hanzi.length > 11 ? ' sp-long' : '')}>
          <span className="eyebrow">
            {mode === 'Roleplay'
              ? 'Your turn · ' + (role ? 'B' : 'A')
              : shadow
                ? 'Speak along'
                : 'Listen & repeat'}
          </span>
          {reveal ? (
            <>
              <div className="zh" lang="zh-Hans">
                {hanzi}
              </div>
              {show && (
                <>
                  <div className="py">{pinyin}</div>
                  <p>{english}</p>
                </>
              )}
            </>
          ) : (
            <>
              <h2>{english}</h2>
              <button className="text" onClick={() => setReveal(true)}>
                <Icon name="Eye" size={17} />
                Reveal Mandarin
              </button>
            </>
          )}
        </section>
        <div className="sp-controls">
          <Track file={file} stats={mic.reference} player={player} speed={speed} locked={locked}>
            <select
              aria-label="Playback speed"
              value={speed}
              disabled={locked}
              onChange={(e) => {
                player.stop()
                changeSpeed(Number(e.target.value))
              }}
            >
              {[0.6, 0.8, 1, 1.2].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </Track>
          {mic.referenceError && <p className="sp-warning">{mic.referenceError}</p>}
          {take && (
            <Track file={take.url} stats={take} player={player} locked={locked} mine>
              <button
                className="icon"
                aria-label="Delete take"
                disabled={locked}
                onClick={() => {
                  player.stop()
                  mic.clear()
                }}
              >
                <Icon name="Trash2" size={18} />
              </button>
            </Track>
          )}
          <div className="sp-record">
            {locked ? (
              <div className="sp-live">
                {mic.stage === 'record' ? (
                  <>
                    <button className="primary" onClick={mic.stop}>
                      <i />
                      Stop
                    </button>
                    <div className="sp-meter">
                      <i style={{ width: mic.meter + '%' }} />
                    </div>
                    <small>
                      {Math.floor(mic.elapsed)} / {recordingLimit} s
                    </small>
                  </>
                ) : (
                  <span className="grow" role="status">
                    {mic.stage === 'request' ? 'Allow microphone access…' : 'Preparing your take…'}
                  </span>
                )}
                <button className="text" onClick={mic.cancel}>
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <button className="primary" onClick={start}>
                  <Microphone />
                  {take ? 'Record again' : shadow ? 'Record along' : 'Record'}
                </button>
                {take ? (
                  <button
                    className="secondary"
                    onClick={() => player.play([file, take.url], speed)}
                  >
                    <Icon name="Headphones" size={17} />
                    Play both
                  </button>
                ) : (
                  <button
                    className="secondary"
                    onClick={() => player.play([file, file, file], speed)}
                  >
                    <Icon name="Repeat2" size={17} />
                    Listen ×3
                  </button>
                )}
              </>
            )}
          </div>
          {(mic.error || player.message) && (
            <p className="sp-warning" role="alert">
              {mic.error || player.message}
            </p>
          )}
          <p className="sp-privacy">
            <Icon name="Lock" size={13} />
            Private to this device. Cleared when you leave the line.
          </p>
        </div>
        {take && mic.reference && (
          <Comparison refStats={mic.reference} take={take} text={hanzi} speed={speed} />
        )}
        {outro && turn.closing && (
          <Partner
            line={turn.closing}
            title="Partner’s reply"
            player={player}
            speed={speed}
            locked={locked}
          />
        )}
        <div className="sp-foot split">
          <button
            className="icon"
            aria-label="Previous line"
            disabled={locked || step === 0}
            onClick={() => move(step - 1)}
          >
            <Icon name="ChevronLeft" />
          </button>
          <button className="text" disabled={locked} onClick={() => analyze(hanzi)}>
            <Icon name="Languages" size={17} />
            Explore
          </button>
          <ClipButton clip={{ hanzi, pinyin, english, tokens }} compact />
          <button className="text" disabled={locked} onClick={next}>
            {turn.closing && !outro
              ? 'Hear reply'
              : final
                ? 'Finish'
                : mode === 'Roleplay'
                  ? 'Next turn'
                  : 'Next line'}
            <Icon name="ArrowRight" size={17} />
          </button>
        </div>
      </div>
    </div>
  )
}

export function Speaking() {
  const [, , slug, num] = location.hash.split('/')
  const initial =
    voiceSets.find((set) => set.slug === slug) ??
    voiceSets.find((set) => set.slug === 'activities')!
  const [topic, setTopic] = useState(initial)
  const [mode, selectMode] = useState<Mode>('Repeat')
  const [step, setStep] = useState(() =>
    speakingTurns(initial)[Number(num) - 1] ? Number(num) - 1 : 0,
  )
  const [role, setRole] = useState(1)
  const [hints, setHints] = useState(true)
  const [speed, changeSpeed] = useState(1)
  const [busy, setBusy] = useState(false)
  const player = usePlayer()
  const queue = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const dialogue = mode === 'Roleplay'
  const options = dialogue ? conversations : voiceSets
  const turns: Turn[] = speakingTurns(topic, dialogue ? role : -1)
  const turn = turns[step]
  const units = dialogue ? 'turns' : 'lines'
  function change(nextMode: Mode, set: Topic, index: number, who = role) {
    if (busy) return
    player.stop()
    const list: Turn[] = speakingTurns(set, nextMode === 'Roleplay' ? who : -1)
    const cue = list[index]?.cue
    if (cue) player.play([cue[0]], speed)
    selectMode(nextMode)
    setTopic(set)
    setStep(index)
    setRole(who)
    if (top.current && top.current.getBoundingClientRect().top < 0)
      top.current.scrollIntoView({ block: 'start' })
  }
  function setMode(next: Mode) {
    if (next === mode) return
    const picking = next === 'Roleplay'
    const set =
      picking && !conversations.includes(topic)
        ? conversations.find((s) => s.slug === 'greetings')!
        : topic
    const list: Turn[] = speakingTurns(set, picking ? role : -1)
    const idx =
      set === topic && turn
        ? list.findIndex((t) => t.dialogue === turn.dialogue && (picking || t.index === turn.index))
        : 0
    change(next, set, Math.max(0, idx))
  }
  useEffect(() => {
    const box = queue.current
    const row = box?.querySelector<HTMLElement>('[aria-current]')
    if (box && row) box.scrollTop = row.offsetTop - box.clientHeight / 2 + row.offsetHeight / 2
  }, [step, topic, mode, role])
  return (
    <div className="sp-page">
      <a href="#practice" className="back">
        <Icon name="ChevronLeft" size={17} />
        Practice
      </a>
      <div className="split sp-head">
        <h1>Speaking practice</h1>
        <div className="skill-modes" role="group" aria-label="Speaking mode">
          {modes.map(([name, icon]) => (
            <button
              key={name}
              aria-pressed={mode === name}
              disabled={busy}
              onClick={() => setMode(name)}
            >
              <Icon name={icon} size={17} />
              {name}
            </button>
          ))}
        </div>
      </div>
      <p className="sp-guide">
        {dialogue && turn && !turn.cue
          ? 'You go first. Say your line, then listen to your partner.'
          : modes.find(([name]) => name === mode)![2]}
      </p>
      <div className="sp-layout" ref={top}>
        <div className="sp-topics">
          <label className="eyebrow" htmlFor="sp-topic">
            Practice set
          </label>
          <select
            id="sp-topic"
            disabled={busy}
            value={topic.slug}
            onChange={(e) =>
              change(
                mode,
                options.find((s) => s.slug === e.target.value)!,
                0,
              )
            }
          >
            {options.map((set) => (
              <option key={set.slug} value={set.slug}>
                {set.title}
              </option>
            ))}
          </select>
        </div>
        {turn ? (
          <Exercise
            key={mode + turn.line[0] + role}
            mode={mode}
            player={player}
            turn={turn}
            role={role}
            speed={speed}
            changeSpeed={changeSpeed}
            hints={hints}
            setHints={setHints}
            busy={setBusy}
            changeRole={() =>
              change(
                mode,
                topic,
                speakingTurns(topic, 1 - role).findIndex((t: Turn) => t.dialogue === turn.dialogue),
                1 - role,
              )
            }
            labels={
              dialogue
                ? 'Dialogue ' + (turn.dialogue + 1) + ' of ' + topic.items.length
                : 'Line ' + (step + 1) + ' of ' + turns.length
            }
            step={step}
            move={(i) => change(mode, topic, i)}
            final={step + 1 === turns.length}
          />
        ) : (
          <div className="sp-done sp-sheet">
            <Icon name="CircleCheck" size={38} />
            <h2>End of the set</h2>
            <p>
              {topic.title} · {turns.length} {units}
            </p>
            <button
              className="primary"
              onClick={() =>
                change(mode, options[(options.indexOf(topic) + 1) % options.length], 0)
              }
            >
              Next set
              <Icon name="ArrowRight" />
            </button>
            <button className="text" onClick={() => change(mode, topic, 0)}>
              <Icon name="RotateCcw" size={16} />
              Practice again
            </button>
          </div>
        )}
        <div className="sp-list">
          <div className="split">
            <strong>{dialogue ? 'Your turns' : 'In this set'}</strong>
            <small>
              {turns.length} {units}
            </small>
          </div>
          <div className="sp-items" ref={queue}>
            {turns.map((t, i) => (
              <button
                key={t.line[0]}
                aria-current={step === i ? 'step' : undefined}
                disabled={busy}
                onClick={() => change(mode, topic, i)}
              >
                {step === i ? (
                  <Icon name="AudioLines" size={18} />
                ) : (
                  <small>{String(i + 1).padStart(2, '0')}</small>
                )}
                <span className="grow">
                  {dialogue ? (
                    <>
                      <small>
                        Dialogue {t.dialogue + 1} · {role ? 'B' : 'A'}
                      </small>
                      <span>{t.line[3]}</span>
                    </>
                  ) : (
                    <>
                      <span className="zh" lang="zh-Hans">
                        {t.line[1]}
                      </span>
                      <small>{t.line[3]}</small>
                    </>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
