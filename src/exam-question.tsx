import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon } from './components'
import { ExamArt, pictureNames } from './exam-art'
import { CharacterTask, ComponentPrompt } from './exam-writing'
import { partFor, isCorrect, logAnswer, type Answer, type Question } from '../public/exams.js'
import { playPrompt, stopAudio } from '../public/audio.js'
import { registerTestReview } from '../public/sessions.js'

export const letter = (n: number) => String.fromCharCode(65 + n)
export function choiceText(question: Question, n: Answer) {
  if (n === null) return 'Skipped'
  if (typeof n === 'string') return logAnswer(n)
  const text = question.choices[n].text
  return letter(n) + ' · ' + (question.pictures ? pictureNames[text] : text)
}
function AudioPrompt({
  lines,
  plays,
  onPlayed,
}: {
  lines: string[][]
  plays?: number
  onPlayed?: () => void
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle')
  const [duration, setDuration] = useState(0)
  const statusRef = useRef(0)
  const active = status === 'loading' || status === 'playing'
  const left = plays == null ? null : 2 - plays
  function stop() {
    statusRef.current++
    stopAudio()
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        stop()
        setStatus('idle')
      }
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stop()
    }
  }, [])
  async function play() {
    stop()
    if (active) {
      setStatus('idle')
      return
    }
    setStatus('loading')
    const mark = statusRef.current
    const ok = await playPrompt(lines, (length: number) => {
      if (mark !== statusRef.current) return
      setDuration(length)
      setStatus('playing')
      onPlayed?.()
    })
    if (mark !== statusRef.current) return
    setStatus(ok ? 'idle' : 'error')
  }
  return (
    <div className="exam-sound">
      <button
        type="button"
        disabled={left === 0 && !active}
        aria-label={active ? 'Stop audio' : 'Play audio'}
        onClick={() => void play()}
      >
        <Icon name={active ? 'Pause' : 'Play'} size={22} />
      </button>
      <div className="grow">
        <div className="split">
          <strong>
            {status === 'loading'
              ? 'Loading audio…'
              : status === 'playing'
                ? 'Playing…'
                : left === 0
                  ? 'Audio complete'
                  : 'Play audio'}
          </strong>
          <small>
            {left === null ? 'Unlimited plays' : left + ' ' + (left === 1 ? 'play' : 'plays') + ' left'}
          </small>
        </div>
        <div className="test-wave" aria-hidden="true">
          {Array.from({ length: 62 }, (_, i) => (
            <i
              key={i}
              style={{ height: 18 + Math.abs(Math.sin(i * 0.43) * Math.cos(i * 0.21) * 70) + '%' }}
            />
          ))}
          {status === 'playing' && duration > 0 && (
            <div style={{ animationDuration: duration + 's' }} />
          )}
        </div>
        {status === 'error' && (
          <small role="alert">
            Playback interrupted. Check your connection or offline copy and try again.
          </small>
        )}
      </div>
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
          {q.audio && <AudioPrompt lines={q.audio} plays={plays} onPlayed={onPlayed} />}
          {(!q.audio || review) && (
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
          <p>{q.english}</p>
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
