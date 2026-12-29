import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './components'
import { Back } from './class-core'
import { getBook, changeBook } from './book-core'
import { day } from '../public/study.js'
import { questionsFor, type Question } from '../public/workbook.js'
import { characterIndex, units } from '../public/sin123.js'
import { bookPath, readPage, unitUrl } from '../public/textbook.js'
import { recentRounds, type StudyRound, type WorkbookSession } from '../public/classes.js'
import {
  modeNames,
  scopeName,
  priority,
  updateReview,
  workbookUrl,
  stats,
  reviewUrl,
  prepUrl,
} from '../public/sin-study.js'
import { StudyLinks, practice, Resume, returnPath } from './sin-core'

export function Workbook({ initial }: { initial: string }) {
  const book = getBook()
  const fallback = units.find((u) => stats([u.id], book, day()).seen.length < u.chars.length)
  const [id, select] = useState(units[Number(initial) - 1]?.id || fallback?.id || 1)
  const u = units[id - 1],
    list = [...u.chars]
  const [size, setSize] = useState(10)
  const coverage = stats([id], book, day())
  function pick(n: number) {
    select(n)
    history.replaceState(history.state, '', workbookUrl + '/' + n)
  }
  return (
    <div className="cl-page sn-page">
      <StudyLinks active="workbook" />
      <div className="sn-title">
        <div className="eyebrow">SIN 123 · Chinese with Me</div>
        <h1>Workbook</h1>
        <p>Practice a unit with instant feedback, then return to the page that explains it.</p>
      </div>
      <Resume />
      <div className="sn-work">
        <section className="sn-panel sn-units">
          <div className="split">
            <h2>Units</h2>
            <small>Practiced</small>
          </div>
          <div className="sn-grid">
            {units.map((item) => (
              <button
                key={item.id}
                onClick={() => pick(item.id)}
                aria-label={'Unit ' + item.id + ' · ' + item.title}
                aria-pressed={id === item.id}
              >
                <span>{String(item.id).padStart(2, '0')}</span>
                <b lang="zh-Hans">{item.radicals.split(' ')[0]}</b>
                <small>
                  {stats([item.id], book, day()).seen.length}/{item.chars.length}
                </small>
              </button>
            ))}
          </div>
        </section>
        <section className="sn-panel sn-unit">
          <div className="sn-topline">
            <span className="eyebrow">
              Unit {id} · {list.length} characters
            </span>
            <a className="text" href={unitUrl(id)}>
              Study plan <Icon name="ChevronRight" size={14} />
            </a>
          </div>
          <h2>{u.title}</h2>
          <p>{u.aim}</p>
          <div className="sn-letters">
            {list.map((c) => (
              <a
                key={c}
                href={readPage(characterIndex[c][2], id)}
                title={characterIndex[c].slice(0, 2).join(' · ')}
                aria-label={'Read about ' + c}
                lang="zh-Hans"
              >
                {c}
              </a>
            ))}
          </div>
          <h3>Round length</h3>
          <div className="sn-switch" role="group" aria-label="Round length">
            {[5, ...(list.length > 10 ? [10] : []), 0].map((n) => (
              <button
                key={n}
                aria-pressed={(list.length <= 10 && size === 10 ? 0 : size) === n}
                onClick={() => setSize(n)}
              >
                {n || 'All ' + list.length}
              </button>
            ))}
          </div>
          <div className="sn-buttons">
            <button
              className="primary"
              onClick={() =>
                practice(
                  'workbook',
                  [id],
                  priority(list, book, day(), Math.floor(Math.random() * 1e9)).slice(
                    0,
                    size || list.length,
                  ),
                )
              }
            >
              Start workbook
              <Icon name="ArrowRight" size={17} />
            </button>
            {coverage.due.length > 0 && (
              <button className="secondary" onClick={() => practice('review', [id], coverage.due)}>
                Review · {coverage.due.length}
              </button>
            )}
          </div>
          <a className="sn-source" href={readPage(u.exercise, id)}>
            <Icon name="BookOpen" size={18} />
            <span className="grow">Printed exercises · PDF {u.exercise}</span>
            <Icon name="ChevronRight" size={16} />
          </a>
        </section>
      </div>
    </div>
  )
}

function RoundResult({
  session,
  round,
  questions,
  retry,
}: {
  session: WorkbookSession
  round: StudyRound
  questions: Question[]
  retry: () => void
}) {
  const wrong = round.wrong
  const [all, show] = useState(!wrong.length)
  const chars = [...round.chars]
  const count = chars.length
  const percent = Math.round((100 * round.correct) / count)
  return (
    <section className="sn-summary">
      <div className="sn-result">
        <span className="sn-score">{percent}%</span>
        <div className="grow">
          <div className="eyebrow">
            {modeNames[round.mode]} · {scopeName(round.units)}
          </div>
          <h1>
            {round.correct} of {count} correct
          </h1>
          <p>
            {wrong.length
              ? wrong.length +
                ' ' +
                (wrong.length === 1 ? 'character is' : 'characters are') +
                ' ready for another try.'
              : 'Every answer was correct. Smart review will bring these characters back later.'}
          </p>
        </div>
      </div>
      <div className="sn-buttons">
        {wrong.length > 0 && (
          <button className="primary" onClick={retry}>
            Retry mistakes · {wrong.length}
            <Icon name="Repeat2" size={17} />
          </button>
        )}
        <a className={wrong.length ? 'secondary' : 'primary'} href={returnPath(session)}>
          Back to {returnLabel(session)}
        </a>
      </div>
      <div className="sn-topline">
        <h2>Answer review</h2>
        {!!wrong.length && (
          <button className="text" onClick={() => show(!all)}>
            {all ? 'Missed only' : 'All answers'}
          </button>
        )}
      </div>
      <div className="sn-answers">
        {questions.map((q, i) => {
          const ok = !wrong.includes(q.char)
          if (ok && !all) return null
          return (
            <article key={q.char} data-ok={ok}>
              <span className="sn-hanzi" lang="zh-Hans">
                {q.char}
              </span>
              <div className="grow">
                <strong>
                  {q.cue} · {q.answer}
                </strong>
                {!ok && <small>Your answer · {q.choices[session.answers[i]]}</small>}
                <p>{q.explain}</p>
                <a href={readPage(q.page, q.unit)}>
                  Unit {q.unit} · PDF {q.page} <Icon name="ArrowUpRight" size={14} />
                </a>
              </div>
              <Icon name={ok ? 'CircleCheck' : 'Repeat2'} size={17} />
            </article>
          )
        })}
      </div>
    </section>
  )
}
const returnLabel = (s: WorkbookSession) =>
  s.mode === 'workbook' ? 'workbook' : s.mode === 'review' && !s.exam ? 'review' : 'exam prep'
export function StudySession({ roundId }: { roundId?: string }) {
  const book = getBook()
  const saved = roundId ? book.rounds?.[roundId] : undefined
  const result = saved?.answers && saved.seed !== undefined ? saved : undefined
  const session: WorkbookSession | undefined = result
    ? { ...result, answers: result.answers!, seed: result.seed! }
    : roundId
      ? undefined
      : book.session
  const questions = useMemo(
    () => (session ? questionsFor([...session.chars], session.seed) : []),
    [session?.chars, session?.seed],
  )
  const [index, go] = useState(() => (session ? Math.max(0, session.answers.length - 1) : 0))
  const panel = useRef<HTMLDivElement>(null)
  const pos = Math.min(index, questions.length - 1, session?.answers.length ?? 0)
  const q = questions[pos]
  const choice = session?.answers[pos]
  const done = choice !== undefined
  const last = pos === questions.length - 1
  const mock = session?.mode === 'mock'
  const right = done && q.choices[choice] === q.answer
  function choose(n: number) {
    if (
      !session ||
      result ||
      !q ||
      n < 0 ||
      n >= q.choices.length ||
      (done && !mock) ||
      getBook().session !== session
    )
      return
    const answers = session.answers.slice()
    answers[pos] = n
    changeBook({ session: { ...session, answers } })
  }
  function next() {
    if (!session || !done || result || getBook().session !== session) return
    if (!last) {
      go(pos + 1)
      panel.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
      return
    }
    const wrong = questions
      .filter((item, i) => item.choices[session.answers[i]] !== item.answer)
      .map((item) => item.char)
      .join('')
    const round: StudyRound = {
      ...session,
      date: day(),
      correct: questions.length - wrong.length,
      wrong,
    }
    const key = crypto.randomUUID()
    const rounds = recentRounds({ ...book.rounds, [key]: round })
    const review = updateReview(book, round)
    if (changeBook({ rounds, review, session: undefined })) {
      location.replace(bookPath + '/results/' + key)
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !session ||
        result ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat ||
        document.querySelector('dialog[open]') ||
        (e.target as Element).closest('input,textarea,select,[contenteditable]')
      )
        return
      if (/^[1-4]$/.test(e.key)) {
        e.preventDefault()
        choose(+e.key - 1)
      } else if (e.key === 'Enter' && done && !(e.target as Element).closest('a,button')) {
        e.preventDefault()
        next()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  if (!session || !q)
    return (
      <div className="cl-page sn-page">
        <Back />
        <h1>Choose a round</h1>
        <div className="sn-buttons">
          <a className="primary" href={prepUrl}>
            Exam prep
          </a>
          <a className="secondary" href={workbookUrl}>
            Workbook
          </a>
          <a className="secondary" href={reviewUrl}>
            Smart review
          </a>
        </div>
      </div>
    )
  if (result)
    return (
      <div className="cl-page sn-page sn-room">
        <Back to={returnPath(session)} label="Finish" />
        <RoundResult
          session={session}
          round={result}
          questions={questions}
          retry={() => {
            practice('review', session.units, [...result.wrong], session.exam)
          }}
        />
      </div>
    )
  return (
    <div className="cl-page sn-page sn-room">
      <div className="sn-topline">
        <Back to={returnPath(session)} label="Save & exit" />
        <span>
          {modeNames[session.mode]} · {scopeName(session.units)}
        </span>
      </div>
      <div className="sn-panel sn-question" ref={panel} tabIndex={-1}>
        <div className="sn-topline">
          <span className="eyebrow">{q.kind}</span>
          <strong>
            {pos + 1} / {questions.length}
          </strong>
        </div>
        <progress max={questions.length} value={pos + Number(done)} aria-label="Round progress" />
        <div aria-live="polite" key={pos} className="sn-prompt">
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
          {q.choices.map((text, n) => (
            <button
              key={n}
              disabled={!mock && done}
              onClick={() => choose(n)}
              aria-pressed={choice === n}
              data-state={
                !mock && done
                  ? text === q.answer
                    ? 'correct'
                    : n === choice
                      ? 'miss'
                      : 'idle'
                  : n === choice
                    ? 'selected'
                    : 'idle'
              }
            >
              <kbd>{n + 1}</kbd>
              <span className="grow" data-zh={/^[\p{Script=Han}]+$/u.test(text)}>
                {text}
              </span>
              {done && !mock && text === q.answer ? <Icon name="Check" size={17} /> : <i />}
            </button>
          ))}
        </div>
        {done && !mock && (
          <div className="sn-feedback" aria-live="polite" data-ok={right}>
            <strong>{right ? 'Correct' : 'Answer · ' + q.answer}</strong>
            <p>{q.explain}</p>
            <a className="text" href={readPage(q.page, q.unit)}>
              Unit {q.unit} · PDF {q.page}
              <Icon name="ArrowUpRight" size={14} />
            </a>
          </div>
        )}
        <div className="sn-bottom">
          {mock && pos > 0 ? (
            <button className="text" onClick={() => go(pos - 1)}>
              <Icon name="ChevronLeft" size={15} />
              Previous
            </button>
          ) : (
            <small>
              {mock ? 'Answers appear after submission.' : 'Your place is saved automatically.'}
            </small>
          )}
          <button className="primary" disabled={!done} onClick={next}>
            {last ? (mock ? 'Submit exam' : 'Finish round') : 'Next'}
            <Icon name="ArrowRight" size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
