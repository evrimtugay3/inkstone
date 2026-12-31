import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './components'
import { Back, examPath, exams, upcoming } from './class-core'
import { get107, change107, keys107 } from './standard-core'
import { seedForRound, shortDate } from './sin-core'
import { day } from '../public/study.js'
import { recentRounds } from '../public/classes.js'
import { finishActivity } from '../public/course-activity.js'
import { lessons, lessonLabel, path107, questions107, scope107 } from '../public/sin107.js'
import { updateReview } from '../public/sin-study.js'
import {
  finalSizes,
  finalDurations,
  remainingSeconds,
  formatTimer,
  startFinal,
  gradeFinal,
  type TimedAttempt,
} from '../public/syntax-final.js'

const backTo = (id?: string) =>
  id && exams()[id]?.course === 'SIN 107' && exams()[id]?.units?.length
    ? examPath(id)
    : path107 + '/prep'
const sections = ['Vocabulary', 'Sentence completion']
const books = ['Both books', 'HSK 1', 'HSK 2', 'Choose lessons']

function Setup({ examId }: { examId?: string }) {
  const scheduled = upcoming('').filter(
    ([id, e]) => e.course === 'SIN 107' && e.units?.length && (e.date >= day() || id === examId),
  )
  const [selection, select] = useState(
    examId && scheduled.some(([id]) => id === examId) ? examId : books[0],
  )
  const [custom, setCustom] = useState<number[]>([])
  const [size, setSize] = useState(30)
  const [duration, setDuration] = useState(1200)
  const linked = scheduled.find(([id]) => id === selection)
  const level = books.indexOf(selection)
  const ids =
    linked?.[1].units ??
    (level === 3 ? custom : keys107.filter((k) => !level || lessons[k - 1].level === level))
  const count = Math.min(size, 10 * ids.length)
  function begin() {
    if (!count || get107().simulator) return
    const simulator = startFinal({
      id: crypto.randomUUID(),
      units: ids,
      exam: linked?.[0],
      seed: seedForRound(),
      count,
      duration,
    })
    if (change107({ simulator })) window.scrollTo(0, 0)
  }
  return (
    <div className="cl-page sn-page sf-setup">
      <Back to={backTo(examId)} label="Exam prep" />
      <div className="sn-title">
        <div className="eyebrow">SIN 107 · Chinese syntax</div>
        <h1>Final exam simulator</h1>
        <p>Rehearse under timed conditions with an original Inkstone practice paper.</p>
      </div>
      <div className="sf-layout">
        <section className="sn-panel sf-config">
          <label htmlFor="sf-scope">Study material</label>
          <select id="sf-scope" value={selection} onChange={(e) => select(e.target.value)}>
            {books.map((label) => (
              <option key={label}>{label}</option>
            ))}
            {!!scheduled.length && (
              <optgroup label="Class exams">
                {scheduled.map(([id, e]) => (
                  <option key={id} value={id}>
                    {e.title} · {shortDate(e.date)}
                    {e.time ? ' · ' + e.time : ''}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          {level === 3 ? (
            <div className="sf-custom">
              {[1, 2].map((volume) => (
                <fieldset key={volume}>
                  <legend>HSK {volume}</legend>
                  <div>
                    {lessons
                      .filter((l) => l.level === volume)
                      .map((l) => (
                        <button
                          key={l.key}
                          title={l.title}
                          aria-label={lessonLabel(l.key) + ' · ' + l.title}
                          aria-pressed={custom.includes(l.key)}
                          onClick={() =>
                            setCustom(
                              custom.includes(l.key)
                                ? custom.filter((k) => k !== l.key)
                                : [...custom, l.key].sort((a, b) => a - b),
                            )
                          }
                        >
                          {l.id}
                        </button>
                      ))}
                  </div>
                </fieldset>
              ))}
            </div>
          ) : null}
          <small aria-live="polite">{scope107(ids)}</small>
          <fieldset>
            <legend>Questions</legend>
            <div className="sf-options">
              {finalSizes.map((n) => (
                <button
                  key={n}
                  onClick={() => setSize(n)}
                  disabled={n > 10 * ids.length}
                  aria-pressed={n === count}
                >
                  {n}
                </button>
              ))}
            </div>
            {ids.length < 3 && <small>Each lesson supports up to 10 questions.</small>}
          </fieldset>
          <fieldset>
            <legend>Time limit</legend>
            <div className="sf-options">
              {finalDurations.map((n) => (
                <button key={n} onClick={() => setDuration(n)} aria-pressed={duration === n}>
                  {n / 60} min
                </button>
              ))}
            </div>
          </fieldset>
        </section>
        <section className="sn-panel sf-overview">
          <div className="eyebrow">Your paper</div>
          <h2>{count ? count + ' questions' : 'Choose a lesson'}</h2>
          {sections.map((title, i) => (
            <div className="sf-part" key={title}>
              <span>{i + 1}</span>
              <strong className="grow">{title}</strong>
              {count / 2}
            </div>
          ))}
          <p>
            You can flag questions and change answers. The timer keeps running if you leave. When
            time runs out, blank answers count as misses.
          </p>
          <button className="primary sf-start" disabled={!count} onClick={begin}>
            Start exam · {duration / 60} min <Icon name="ArrowRight" size={17} />
          </button>
          <small>Scores and explanations appear after submission.</small>
        </section>
      </div>
    </div>
  )
}

// The id is created once when the timer starts so two tabs cannot create
// independent result keys for the same paper. Never disturb a workbook draft.
function submit(id: string) {
  const book = get107(),
    attempt = book.simulator
  if (!attempt || attempt.id !== id) return true
  const key = path107 + '/results/' + id
  if (!book.rounds?.[id]) {
    const round = gradeFinal(attempt, day())
    if (
      !change107({
        rounds: recentRounds({ ...book.rounds, [id]: round }),
        activity: finishActivity(book, id, round),
        review: updateReview(book, round),
        simulator: undefined,
      })
    )
      return false
  } else if (!change107({ simulator: undefined })) return false
  location.replace(key)
  return true
}

function Room({ attempt: a }: { attempt: TimedAttempt }) {
  const [seconds, setSeconds] = useState(() => remainingSeconds(a))
  const [review, showReview] = useState(false)
  const [failed, setFailed] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const { id, cursor, flags, answers, split, chars, seed } = a
  const questions = useMemo(() => questions107([...chars], seed), [chars, seed])
  const q = questions[cursor]
  const count = questions.length
  const done = answers.filter((x) => x !== -1).length
  const flagged = flags.includes(cursor)
  const section = Number(cursor >= split)
  function finish() {
    setFailed(!submit(id))
  }
  useEffect(() => {
    if (failed) return
    // The clock is based on an absolute deadline, including after a suspended tab
    // or offline reopen. Only the final submission writes a timer event.
    function tick() {
      const active = get107().simulator
      if (!active || active.id !== id) return
      const left = remainingSeconds(active)
      setSeconds(left)
      if (left === 0 && !submit(id)) setFailed(true)
    }
    tick()
    const timer = window.setInterval(tick, 500)
    window.addEventListener('pageshow', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pageshow', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [id, failed])
  function update(patch: Partial<TimedAttempt>) {
    if (get107().simulator !== a) return false
    if (!remainingSeconds(a)) {
      finish()
      return false
    }
    return change107({ simulator: { ...a, ...patch } })
  }
  function go(i: number) {
    if (i !== cursor && !update({ cursor: i })) return
    showReview(false)
    window.scrollTo(0, 0)
    panel.current?.focus({ preventScroll: true })
  }
  function choose(n: number) {
    if (review || n < 0 || n >= q.choices.length || answers[cursor] === n) return
    const next = [...answers]
    next[cursor] = n
    update({ answers: next })
  }
  function reviewPaper() {
    showReview(true)
    window.scrollTo(0, 0)
    panel.current?.focus({ preventScroll: true })
  }
  function discard() {
    if (!confirm('Discard this exam and all its answers? No score will be recorded.')) return
    if (get107().simulator !== a) return
    if (!remainingSeconds(a)) {
      finish()
      return
    }
    if (change107({ simulator: undefined })) {
      window.scrollTo(0, 0)
      location.replace(path107 + '/simulator' + (a.exam ? '/' + a.exam : ''))
    }
  }
  useEffect(() => {
    const hotkey = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        e.isComposing ||
        failed ||
        review ||
        document.querySelector('dialog[open]') ||
        (e.target as Element)?.closest('input,textarea,select,[contenteditable]')
      )
        return
      if (/^[1-4]$/.test(e.key)) {
        e.preventDefault()
        choose(Number(e.key) - 1)
      }
    }
    document.addEventListener('keydown', hotkey)
    return () => document.removeEventListener('keydown', hotkey)
  })
  return (
    <div className="cl-page sn-page sn-room sf-room">
      <div className="sn-topline">
        <Back label="Save & exit" to={backTo(a.exam)} />
        <span className="sf-clock" role="timer" data-low={seconds <= 60}>
          <Icon name="Clock3" size={17} />
          {formatTimer(seconds)} <span>left</span>
        </span>
      </div>
      <div className="sn-panel sn-question" ref={panel} tabIndex={-1} data-standard="true">
        {failed ? (
          <div className="sf-overview">
            <h2>Result still pending</h2>
            <p role="alert">
              Your answers are saved. Make room in the notebook and try submitting again.
            </p>
            <button className="primary" onClick={finish}>
              Retry submission
            </button>
          </div>
        ) : !seconds ? (
          <p role="status">Time is up. Submitting your answers…</p>
        ) : review ? (
          <div className="sf-check">
            <div className="eyebrow">Final exam · SIN 107</div>
            <h1>Review answers</h1>
            <p>
              {done} answered · {count - done} unanswered · {flags.length} flagged
            </p>
            {sections.map((title, i) => (
              <section key={title} className="sf-map">
                <h3>
                  {i + 1} · {title}
                </h3>
                <div>
                  {answers.slice(i * split, (i + 1) * split).map((answer, j) => {
                    const n = i * split + j
                    const mark = flags.includes(n)
                    return (
                      <button
                        key={n}
                        data-answered={answer >= 0}
                        data-flagged={mark}
                        aria-label={
                          'Question ' +
                          (n + 1) +
                          (answer < 0 ? ', unanswered' : ', answered') +
                          (mark ? ', flagged' : '')
                        }
                        onClick={() => go(n)}
                      >
                        {n + 1}
                        {mark && <i />}
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
            <small>
              Filled numbers are answered. Dots mark flagged questions. Select any number to revisit
              it.
            </small>
            <div className="sn-bottom">
              <button className="text" onClick={() => go(cursor)}>
                Back to exam
              </button>
              <button className="primary sf-submit" onClick={finish}>
                Submit exam
              </button>
            </div>
            {count > done && <p className="sf-blank">Unanswered questions will count as misses.</p>}
          </div>
        ) : (
          <>
            <div className="sn-topline">
              <span className="eyebrow">
                {section + 1} · {sections[section]}
              </span>
              <strong>
                {cursor + 1} / {count}
              </strong>
            </div>
            <progress value={done} max={count} aria-label="Questions answered" />
            <div className="sn-prompt" aria-live="polite" key={cursor}>
              <h1>{q.prompt}</h1>
              <div
                className="sn-cue"
                data-hanzi={/\p{Script=Han}/u.test(q.cue)}
                data-long={q.cue.length > 4}
              >
                {q.cue}
              </div>
            </div>
            <div className="sn-choices">
              {q.choices.map((choice, n) => (
                <button
                  className="sf-choice"
                  key={n}
                  onClick={() => choose(n)}
                  aria-pressed={answers[cursor] === n}
                  data-state={answers[cursor] === n ? 'selected' : 'idle'}
                >
                  <kbd>{n + 1}</kbd>
                  <span className="grow" data-zh={/^[\p{Script=Han}]+$/u.test(choice)}>
                    {choice}
                  </span>
                  {answers[cursor] === n ? <Icon name="Check" size={16} /> : <i />}
                </button>
              ))}
            </div>
            <div className="sf-tools">
              <button
                className="text"
                aria-pressed={flagged}
                onClick={() =>
                  update({
                    flags: flagged ? flags.filter((i) => i !== cursor) : [...flags, cursor],
                  })
                }
              >
                <Icon name="Bookmark" size={16} />
                {flagged ? 'Flagged' : 'Flag'}
              </button>
              <button className="text sf-review" onClick={reviewPaper}>
                <Icon name="Rows3" size={16} />
                Review · {done}/{count}
              </button>
            </div>
            <div className="sn-bottom">
              <button className="text" disabled={!cursor} onClick={() => go(cursor - 1)}>
                <Icon name="ChevronLeft" size={16} />
                Previous
              </button>
              <button
                className="primary sf-next"
                onClick={() => (cursor === count - 1 ? reviewPaper() : go(cursor + 1))}
              >
                {cursor === count - 1
                  ? 'Review answers'
                  : cursor === split - 1
                    ? 'Next section'
                    : answers[cursor] === -1
                      ? 'Skip'
                      : 'Next'}
                <Icon name="ArrowRight" size={16} />
              </button>
            </div>
          </>
        )}
      </div>
      <div className="sf-note">
        <span>{scope107(a.units)}</span>
        {review && !failed ? (
          <button className="text" onClick={discard}>
            <Icon name="Trash2" size={15} />
            Discard attempt
          </button>
        ) : (
          <span>The timer continues if you leave.</span>
        )}
      </div>
    </div>
  )
}

export function FinalSimulator({ examId }: { examId?: string }) {
  const attempt = get107().simulator
  return attempt ? <Room key={attempt.id} attempt={attempt} /> : <Setup examId={examId} />
}
