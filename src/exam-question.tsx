import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon } from './components'
import { ExamArt, pictureNames } from './exam-art'
import { CharacterTask, ComponentPrompt } from './exam-writing'
import { partFor, isCorrect, logAnswer, type Answer, type Question } from '../public/exams.js'
import { scripts, recording, hasTake } from '../public/exam-recordings.js'
import { ShadowRecorder } from './recorder'
import { playPrompt, stopAudio } from '../public/audio.js'
import { registerTestReview } from '../public/sessions.js'

export const letter = (n: number) => String.fromCharCode(65 + n)
export function choiceText(question: Question, n: Answer) {
  if (n === null) return 'Skipped'
  if (typeof n === 'string') return logAnswer(n)
  const text = question.choices[n].text
  return letter(n) + ' · ' + (question.pictures ? pictureNames[text] : text)
}
type Turn = {
  id: string
  role: string
  hanzi: string
  pinyin: string
  english: string
  tokens: string[]
}

let practiceSpeed = 1
const speeds = [
  [0.75, 'Slow'],
  [0.9, 'Learning'],
  [1, 'Natural'],
  [1.15, 'Challenge'],
] as const
const speaker = (line: Turn) => (line.role === 'N' ? 'Narrator' : 'Speaker ' + line.role)
const placeholder = Array.from(
  { length: 62 },
  (_, i) => 18 + Math.abs(Math.sin(i * 0.43) * Math.cos(i * 0.21) * 70),
)

function AudioPrompt({
  question,
  review,
  pinyin,
  plays,
  onPlayed,
}: {
  question: Question
  review: boolean
  pinyin: boolean
  plays?: number
  onPlayed?: () => void
}) {
  const lines: Turn[] = scripts.get(question.id)!
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle')
  const [wave, setWave] = useState(placeholder)
  const [speed, changeSpeed] = useState(practiceSpeed)
  const [target, setTarget] = useState(-1)
  const [current, setCurrent] = useState(-1)
  const [played, update] = useState(0)
  const [shadow, setShadow] = useState(-1)
  const [complete, setComplete] = useState(() => lines.map((line) => hasTake(line.id)))
  const count = { ready: complete.filter(Boolean).length, total: lines.length }
  const statusRef = useRef(0)
  const active = status === 'loading' || status === 'playing'
  const left = plays == null ? null : Math.max(0, 2 - plays)
  const kind =
    count.ready === 0
      ? 'Word audio'
      : count.ready === count.total
        ? 'Full recording'
        : 'Mixed audio'
  const canStudy = left === null

  function stop() {
    statusRef.current++
    stopAudio()
  }
  function reset() {
    setStatus('idle')
    setCurrent(-1)
    update(0)
  }
  function stopAll() {
    stop()
    window.dispatchEvent(new Event('inkstone-audio-stop'))
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        stopAll()
        reset()
      }
    }
    const refresh = () => setComplete(lines.map((line) => hasTake(line.id)))
    window.addEventListener('inkstone-recordings', refresh)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('inkstone-recordings', refresh)
      document.removeEventListener('visibilitychange', hide)
      stopAll()
    }
  }, [question.id])

  async function play(index = -1) {
    if (index !== -1 && !review) return
    const toggle = active && target === index
    stop()
    reset()
    if (toggle || left === 0) return
    setTarget(index)
    setStatus('loading')
    const mark = statusRef.current
    const selected = index === -1 ? lines : [lines[index]]
    const ok = await playPrompt(
      selected.map((line) => line.tokens),
      () => {
        if (mark !== statusRef.current) return
        setStatus('playing')
        onPlayed?.()
      },
      {
        speed: canStudy ? speed : 1,
        transcripts: selected.map((line) => line.hanzi),
        recording: (i) => recording(selected[i].id),
        onInterrupted: () => {
          if (mark !== statusRef.current) return
          statusRef.current++
          reset()
        },
        onTrack: (levels, recorded) => {
          if (mark !== statusRef.current) return
          setWave(levels.length ? levels : placeholder)
          setComplete((previous) =>
            index === -1
              ? recorded
              : previous.map((value, i) => (i === index ? recorded[0] : value)),
          )
        },
        onProgress: (turn, fraction) => {
          if (mark !== statusRef.current) return
          setCurrent(index === -1 ? turn : index)
          update(fraction)
        },
      },
    )
    if (mark !== statusRef.current) return
    reset()
    if (!ok) setStatus('error')
  }
  const playingMain = active && target === -1
  return (
    <div className="exam-track">
      <div className="exam-sound">
        <button
          type="button"
          disabled={left === 0 && !active}
          aria-label={playingMain ? 'Stop audio' : 'Play audio'}
          onClick={() => void play()}
        >
          <Icon name={playingMain ? 'Pause' : 'Play'} size={22} />
        </button>
        <div className="grow">
          <div className="split">
            <strong>
              {status === 'loading'
                ? 'Loading audio…'
                : status === 'playing'
                  ? current >= 0 && lines.length > 1
                    ? speaker(lines[current])
                    : 'Playing…'
                  : left === 0
                    ? 'Audio complete'
                    : 'Play audio'}
            </strong>
            <small>
              {left === null
                ? 'Unlimited plays'
                : left + ' ' + (left === 1 ? 'play' : 'plays') + ' left'}
            </small>
          </div>
          <div className="test-wave" aria-hidden="true">
            {wave.map((value, i) => (
              <i
                key={i}
                className={i / wave.length < played ? 'heard' : ''}
                style={{ height: value + '%' }}
              />
            ))}
          </div>
          {status === 'error' && (
            <small role="alert">
              Playback interrupted. Check your connection or offline copy and try again.
            </small>
          )}
        </div>
      </div>
      <div className="exam-playback-tools">
        <span
          className="exam-voice-status"
          title={count.ready + ' of ' + count.total + ' lines use complete recordings'}
        >
          <Icon name={count.ready ? 'AudioLines' : 'Volume2'} size={15} />
          {kind}
        </span>
        {canStudy && (
          <div className="exam-tempo" role="group" aria-label="Playback speed">
            {speeds.map(([rate, title]) => (
              <button
                type="button"
                key={rate}
                title={title}
                aria-pressed={speed === rate}
                onClick={() => {
                  if (speed === rate) return
                  stop()
                  reset()
                  practiceSpeed = rate
                  changeSpeed(rate)
                }}
              >
                {rate}×
              </button>
            ))}
          </div>
        )}
      </div>
      {review && (
        <div className="exam-script test-stem">
          {lines.map((line, i) => {
            const selected = active && target === i
            const speaking = current === i
            return (
              <section
                className={'exam-turn' + (speaking ? ' speaking' : '')}
                key={line.id}
                aria-current={speaking ? true : undefined}
              >
                <div className="exam-turn-actions">
                  <button
                    type="button"
                    className="text"
                    aria-label={(selected ? 'Stop line ' : 'Play line ') + (i + 1)}
                    onClick={() => void play(i)}
                  >
                    <Icon name={selected ? 'Pause' : 'Volume2'} size={17} />
                    {speaker(line)}
                    {count.ready > 0 && count.ready < count.total && (
                      <small>· {complete[i] ? 'Full line' : 'Words'}</small>
                    )}
                  </button>
                  <button
                    type="button"
                    className="text"
                    aria-expanded={shadow === i}
                    aria-label={'Shadow line ' + (i + 1)}
                    onClick={() => {
                      stopAll()
                      reset()
                      setShadow(shadow === i ? -1 : i)
                    }}
                  >
                    <Icon name="Repeat2" size={16} />
                    {shadow === i ? 'Close' : 'Shadow'}
                  </button>
                </div>
                <div className="zh" lang="zh-Hans">
                  {line.hanzi}
                </div>
                {pinyin && <div className="py">{line.pinyin}</div>}
                <p>{line.english}</p>
                {shadow === i && <ShadowRecorder />}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
type ItemProps = {
  question: Question
  selected: Answer
  transfer?: boolean
  choose?: (index: Answer) => void
  pinyin?: boolean
  review?: boolean
  plays?: number
  onPlayed?: () => void
}
export function Item({
  question: q,
  selected,
  choose,
  review = false,
  pinyin = true,
  plays,
  transfer,
  onPlayed,
}: ItemProps) {
  return (
    <div className="exam-item">
      {!review && <h2>{transfer ? 'Check your listening answers.' : partFor(q).instruction}</h2>}
      {transfer ? (
        <p className="exam-transfer">
          Audio is closed. You can change your answers until reading starts.
        </p>
      ) : q.clue ? (
        <CharacterTask q={q} pinyin={pinyin} review={review} selected={selected} choose={choose} />
      ) : q.missingStrokes ? (
        <ComponentPrompt q={q} pinyin={pinyin} review={review} />
      ) : (
        <>
          {q.audio && (
            <AudioPrompt
              question={q}
              review={review}
              pinyin={pinyin}
              plays={plays}
              onPlayed={onPlayed}
            />
          )}
          {!q.audio && (
            <div className="test-stem">
              {q.prompt.split('\n').map((line, i) => (
                <div key={i}>
                  {pinyin && <div className="py">{q.py.split('\n')[i]}</div>}
                  <div className="zh" lang="zh-Hans">
                    {line}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {!q.clue && (
        <div
          className={
            'exam-choices ' +
            (q.missingStrokes
              ? 'components'
              : q.pictures
                ? 'illustrated'
                : q.choices.length === 6
                  ? 'paired'
                  : '')
          }
          role="group"
          aria-label="Answers"
        >
          {q.choices.map(({ text, py }, i) => {
            const checked = i === selected
            const state = review
              ? i === q.answer
                ? 'correct'
                : checked
                  ? 'wrong'
                  : ''
              : checked
                ? 'chosen'
                : ''
            return (
              <button
                type="button"
                key={i}
                className={'test-option ' + state}
                disabled={review}
                aria-pressed={checked}
                onClick={() => choose?.(i)}
              >
                <span className="letter">{letter(i)}</span>
                {q.pictures ? (
                  <ExamArt name={text} />
                ) : (
                  <span className="test-phrase">
                    {pinyin && <span className="py">{py}</span>}
                    <span lang="zh-Hans" className="zh">
                      {text}
                    </span>
                  </span>
                )}
                {state && (
                  <span className="option-status">
                    <Icon name={state === 'wrong' ? 'X' : 'Check'} size={16} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
      {review && (
        <div className="test-reason">
          <strong>
            {isCorrect(q, selected) ? 'Correct' : selected === null ? 'Skipped' : 'Incorrect'} ·{' '}
            {q.clue ? q.choices[0].text + ' · ' + q.clue : choiceText(q, q.answer)}
          </strong>
          {!q.audio && <p>{q.english}</p>}
          <p>{q.explanation}</p>
        </div>
      )}
    </div>
  )
}

function ReviewItem({
  question,
  result,
  proceed,
  last,
}: {
  question: Question
  result: (ok: boolean, answer: string) => void
  proceed: () => void
  last: boolean
}) {
  const [answer, setAnswer] = useState<Answer>(null)
  const [checked, setChecked] = useState(false)
  function check() {
    if (checked || answer === null) return
    stopAudio()
    result(isCorrect(question, answer), logAnswer(answer))
    setChecked(true)
  }
  return (
    <div className="exam-repeat">
      <Item
        key={checked ? 'feedback' : 'answer'}
        question={question}
        selected={answer}
        choose={setAnswer}
        review={checked}
      />
      {!checked && question.clue && answer !== null && (
        <button className="text" onClick={() => setAnswer(null)}>
          Clear answer
        </button>
      )}
      <div className="control">
        {checked ? (
          <button className="primary" onClick={proceed}>
            {last ? 'Finish' : 'Next'}
            <Icon name="ArrowRight" size={17} />
          </button>
        ) : (
          <button className="primary" disabled={answer === null} onClick={check}>
            Check answer
          </button>
        )}
      </div>
    </div>
  )
}
registerTestReview(
  (
    container: HTMLElement,
    question: Question,
    result: (ok: boolean, answer: string) => void,
    proceed: () => void,
    last: boolean,
  ) => {
    const root = createRoot(container)
    root.render(<ReviewItem question={question} result={result} proceed={proceed} last={last} />)
    return () => {
      stopAudio()
      queueMicrotask(() => root.unmount())
    }
  },
)
