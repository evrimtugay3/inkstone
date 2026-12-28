import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { voiceSets, voiceQuestions } from '../public/voices.js'
import { playRecording, stopAudio } from '../public/audio.js'
import { registerListening, start } from '../public/sessions.js'
import { state, shuffle } from '../public/study.js'
import { translatePhrase } from '../public/phrases.js'
import { Heading, Icon } from './components'
import { speakingPath } from '../public/speaking.js'
import { ClipButton } from './translate'

type SetData = (typeof voiceSets)[number]
type Item = SetData['items'][number]
const hub = '#practice/listening'
const categories = [...new Set(voiceSets.map((set) => set.category))]
const symbols = ['AudioLines', 'Repeat2', 'Headphones', 'BookOpen']
const categoryNotes = [
  'One thought at a time, in a variety of Mandarin voices.',
  'Two separate recordings paired into a question and a reply.',
  'Follow two speakers, then replay either side of the conversation.',
  'Listen for details in short passages from the Library.',
]

function Wave({ item, played = 0 }: { item: Item; played?: number }) {
  return (
    <span className="listen-wave" aria-hidden="true">
      {[...item.wave].map((level, index) => (
        <i
          key={index}
          className={index / item.wave.length < played ? 'heard' : ''}
          style={{ height: 8 + 10 * Number(level) + '%' }}
        />
      ))}
    </span>
  )
}
export function ListeningLink() {
  return (
    <a className="listen-link row" href={hub}>
      <span className="listen-round">
        <Icon name="Headphones" size={22} />
      </span>
      <span className="grow">
        <strong>Listening sets</strong>
        <small>{voiceQuestions.size} questions · Recorded sentences and dialogues</small>
      </span>
      <Wave item={voiceSets[0].items[0]} played={0.46} />
      <Icon name="ChevronRight" />
    </a>
  )
}

function quiz(set: SetData, items = set.items) {
  start(
    items.map((item) => ['Listening', item.id]),
    set.title,
  )
}

export function Listening() {
  const [, , slug, number] = location.hash.split('/')
  const set = voiceSets.find((s) => s.slug === slug)
  const [filter, choose] = useState('All')
  if (set) {
    const index = set.items[Number(number) - 1] ? Number(number) - 1 : 0
    return <Study key={set.slug} set={set} index={index} />
  }
  const seen = new Map(
    state.log.filter((row) => row.kind === 'Listening').map((row) => [row.id, row.right]),
  )
  const missed = [...voiceQuestions.values()].filter((q) => seen.get(q.id) === false)
  return (
    <div className="listen-home">
      <a href="#practice" className="back">
        <Icon name="ChevronLeft" size={17} />
        Practice
      </a>
      <Heading
        label="Mandarin · Listening"
        title="Listening sets"
        text="Listen first, check the meaning and repeat each line aloud."
      >
        {missed.length > 0 && (
          <button
            className="primary"
            onClick={() =>
              start(
                missed.map((q) => ['Listening', q.id]),
                'Missed recordings',
              )
            }
          >
            <Icon name="RotateCcw" size={16} />
            Review missed · {missed.length}
          </button>
        )}
      </Heading>
      <div className="listen-filters" role="group" aria-label="Recording type">
        {['All', ...categories].map((label) => (
          <button key={label} aria-pressed={filter === label} onClick={() => choose(label)}>
            {label}
          </button>
        ))}
      </div>
      {categories.map(
        (cat, i) =>
          (filter === 'All' || filter === cat) && (
            <section className="listen-category" key={cat}>
              <h2>{cat}</h2>
              <p>{categoryNotes[i]}</p>
              <div className="listen-grid">
                {voiceSets
                  .filter((s) => s.category === cat)
                  .map((s) => {
                    const correct = s.items.filter((q) => seen.get(q.id)).length
                    const done = s.items.filter((q) => seen.has(q.id)).length
                    const pending = s.items.filter((q) => !seen.has(q.id))
                    const resume = done > 0 && pending.length > 0
                    return (
                      <article key={s.slug} className={'listen-card listen-cat-' + i}>
                        <div className="listen-tape">
                          <Icon name={symbols[i]} size={25} />
                          <Wave item={s.items[0]} played={0.54} />
                          <span>{String(voiceSets.indexOf(s) + 1).padStart(2, '0')}</span>
                        </div>
                        <h3>{s.title}</h3>
                        <div className="listen-status">
                          <span>
                            {done
                              ? correct + ' of ' + s.items.length + ' correct'
                              : s.items.length + ' questions'}
                          </span>
                          <span>{done ? done + ' attempted' : 'Self-paced'}</span>
                        </div>
                        <div className="listen-dots" aria-hidden="true">
                          {s.items.map((q) => (
                            <i
                              key={q.id}
                              className={seen.has(q.id) ? (seen.get(q.id) ? 'right' : 'wrong') : ''}
                            />
                          ))}
                        </div>
                        <div className="listen-actions">
                          <a className="text" href={hub + '/' + s.slug + '/1'}>
                            <Icon name="Headphones" size={17} />
                            Study
                          </a>
                          <button
                            className="secondary"
                            onClick={() => quiz(s, resume ? pending : s.items)}
                          >
                            {resume
                              ? 'Continue · ' + pending.length
                              : done
                                ? 'Retake quiz'
                                : 'Start quiz'}{' '}
                            <Icon name="ArrowRight" size={16} />
                          </button>
                        </div>
                      </article>
                    )
                  })}
              </div>
            </section>
          ),
      )}
      <p className="listen-credits">
        Study mode is unscored. Quizzes count toward Progress and the Mistake Notebook. The bars
        show your latest answers.{' '}
        <a href="/VOICES.md" target="_blank" rel="noreferrer">
          Audio credits
        </a>
      </p>
    </div>
  )
}

function Study({ set, index }: { set: SetData; index: number }) {
  const [speed, change] = useState(1)
  const item = set.items[index]
  const path = hub + '/' + set.slug + '/'
  return (
    <div className="listen-study">
      <a href={hub} className="back">
        <Icon name="ChevronLeft" size={17} />
        Listening sets
      </a>
      <Heading
        label={set.category + ' · Study'}
        title={set.title}
        text="Listen without looking. Then read along and repeat what you hear."
      />
      <div className="listen-sheet">
        <div className="split">
          <span className="eyebrow">
            Recording {index + 1} of {set.items.length}
          </span>
          <button className="text" onClick={() => quiz(set)}>
            Start quiz <Icon name="ArrowUpRight" size={16} />
          </button>
        </div>
        <Player key={item.id} item={item} speed={speed} change={change} />
        <div className="listen-nav">
          {index > 0 ? (
            <a className="text" href={path + index}>
              <Icon name="ChevronLeft" size={17} />
              Previous
            </a>
          ) : (
            <span />
          )}
          {index + 1 === set.items.length ? (
            <a className="primary" href={hub}>
              All sets <Icon name="Check" size={16} />
            </a>
          ) : (
            <a className="primary" href={path + (index + 2)}>
              Next <Icon name="ArrowRight" size={16} />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
type Quiz = {
  result: (right: boolean, answer: string) => void
  next: () => void
  last: boolean
}
type PlayerProps = { item: Item; quiz?: Quiz; speed: number; change: (rate: number) => void }

function Player({ item, quiz, speed, change }: PlayerProps) {
  const [options] = useState<string[]>(() => shuffle(item.options))
  const [answer, setAnswer] = useState('')
  const [shown, show] = useState(false)
  const [active, setActive] = useState('')
  const [heard, setHeard] = useState(false)
  const [error, setError] = useState(false)
  const [progress, update] = useState(0)
  const serial = useRef(0)
  const [repeating, repeat] = useState(false)
  const [gap, setGap] = useState(false)
  const answered = answer !== ''
  const correct = item.options[0]
  const playing = active === item.audio
  const cue = item.starts.findLastIndex((t) => t <= progress * item.seconds)
  const forward = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    // A quiz or settings dialog can open during the silent gap between plays.
    const modal = document.querySelector('dialog')
    const interrupt = () => {
      if (modal?.open) stop()
    }
    if (!quiz) modal?.addEventListener('toggle', interrupt)
    return () => {
      modal?.removeEventListener('toggle', interrupt)
      serial.current++
      stopAudio()
    }
  }, [])
  useEffect(() => {
    if (answered) forward.current?.focus({ preventScroll: true })
  }, [answered])

  function stop() {
    serial.current++
    stopAudio()
    setGap(false)
    setError(false)
    setActive('')
    update(0)
  }
  async function play(file: string) {
    stop()
    if (file === active) return
    setError(false)
    setActive(file)
    const token = serial.current
    for (let n = 0; n < (repeating ? 2 : 1); n++) {
      if (n) {
        setGap(true)
        await new Promise((resolve) => setTimeout(resolve, 1500))
        if (token !== serial.current) return
        if (!quiz && document.querySelector('dialog[open]')) return stop()
        setGap(false)
      }
      const ok = await playRecording(file, speed, (fraction) => {
        if (token === serial.current && file === item.audio) update(fraction)
      })
      if (token !== serial.current) return
      if (!ok) {
        if (quiz || !document.querySelector('dialog[open]')) setError(true)
        break
      }
      if (file === item.audio) setHeard(true)
    }
    setActive('')
    update(0)
  }
  function check(choice: string) {
    if (!quiz || answered || !heard) return
    stop()
    setAnswer(choice)
    quiz.result(choice === correct, choice)
  }
  return (
    <div className="listen-player">
      {quiz && <h2>{item.ask}</h2>}
      <div className="listen-deck">
        <div className="listen-transport">
          <button
            className="listen-play"
            aria-label={playing ? 'Stop recording' : 'Play recording'}
            onClick={() => void play(item.audio)}
          >
            <Icon name={playing ? 'Pause' : 'Play'} size={23} />
          </button>
          <div className="grow">
            <Wave item={item} played={playing ? progress : 0} />
            <div className="split">
              <span>
                {playing
                  ? gap
                    ? 'Repeat aloud'
                    : 'Playing…'
                  : heard
                    ? 'Play again'
                    : 'Play recording'}
              </span>
              <span>
                {(playing ? progress * item.seconds : 0).toFixed(1)} / {item.seconds.toFixed(1)}s
              </span>
            </div>
          </div>
        </div>
        <div className="listen-controls">
          <div role="group" aria-label="Playback speed">
            {[0.75, 1, 1.25].map((rate) => (
              <button
                key={rate}
                aria-pressed={rate === speed}
                onClick={() => {
                  if (rate !== speed) {
                    stop()
                    change(rate)
                  }
                }}
              >
                {rate}×
              </button>
            ))}
          </div>
          <button
            aria-pressed={repeating}
            title="Play twice with a short pause"
            onClick={() => {
              stop()
              repeat(!repeating)
            }}
          >
            <Icon name="Repeat2" size={17} />
            Play twice
          </button>
        </div>
        {error && (
          <small role="alert">
            Playback stopped. Check your connection or update your offline copy, then try again.
          </small>
        )}
      </div>
      {quiz ? (
        <>
          <div className="listen-choices">
            {options.map((choice, i) => {
              const right = answered && choice === correct
              const wrong = answered && choice === answer && !right
              return (
                <button
                  key={choice}
                  disabled={!heard || answered}
                  className={right ? 'right' : wrong ? 'wrong' : ''}
                  onClick={() => check(choice)}
                >
                  <span>{String.fromCharCode(65 + i)}</span>
                  {choice}
                  {(right || wrong) && <Icon name={right ? 'Check' : 'X'} />}
                </button>
              )
            })}
          </div>
          {answered ? (
            <div className="listen-result" role="status">
              <strong>{answer === correct ? 'Correct' : 'Answer · ' + correct}</strong>
              <button
                ref={forward}
                className="primary"
                onClick={() => {
                  stop()
                  quiz.next()
                }}
              >
                {quiz.last ? 'Finish' : 'Next'} <Icon name="ArrowRight" size={17} />
              </button>
            </div>
          ) : (
            <small>
              {heard ? 'Choose one answer.' : 'Listen to the full recording to unlock the answers.'}
            </small>
          )}
        </>
      ) : (
        <button className="text listen-show" aria-expanded={shown} onClick={() => show(!shown)}>
          <Icon name="Eye" size={17} />
          {shown ? 'Hide transcript' : 'Show transcript'}
        </button>
      )}
      {(shown || answered) && (
        <div className="listen-script">
          {item.lines.map(([file, hanzi, pinyin, english], index) => {
            const own = active === file
            const highlighted = own || (playing && cue === index)
            const label = item.lines.length > 1 ? String.fromCharCode(65 + (index % 2)) : ''
            const tokens = translatePhrase(hanzi, 'zh')?.tokens ?? [...hanzi]
            return (
              <div key={file} className={'listen-line' + (highlighted ? ' speaking' : '')}>
                <div className="listen-line-heading">
                  <button
                    className="text"
                    aria-label={(own ? 'Stop line ' : 'Play line ') + (index + 1)}
                    onClick={() => void play(file)}
                  >
                    <Icon name={own ? 'Pause' : 'Volume2'} size={17} />
                    {label ? 'Speaker ' + label : 'Replay'}
                  </button>
                  <div className="flex">
                    {!quiz && (
                      <a className="text" href={speakingPath(file)}>Practice speaking</a>
                    )}
                    <ClipButton clip={{ hanzi, pinyin, english, tokens }} compact />
                  </div>
                </div>
                <div lang="zh-Hans" className="zh">
                  {hanzi}
                </div>
                <div className="py">{pinyin}</div>
                <p>{english}</p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ListeningQuestion({ item, quiz }: { item: Item; quiz: Quiz }) {
  const [speed, change] = useState(1)
  // This question is mounted in the session dialog, outside the main React tree.
  const [, refresh] = useState(0)
  useEffect(() => {
    const redraw = () => refresh((v) => v + 1)
    document.addEventListener('refresh', redraw)
    return () => document.removeEventListener('refresh', redraw)
  }, [])
  return <Player item={item} quiz={quiz} speed={speed} change={change} />
}

registerListening(
  (node: HTMLElement, item: Item, result: Quiz['result'], next: Quiz['next'], last: boolean) => {
    const root = createRoot(node)
    root.render(<ListeningQuestion item={item} quiz={{ result, next, last }} />)
    return () => {
      stopAudio()
      queueMicrotask(() => root.unmount())
    }
  },
)
