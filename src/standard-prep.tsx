import React, { useState } from 'react'
import { SyntaxTools } from './study-dashboard'
import { masteryPath } from '../public/study-dashboard.js'
import { Icon } from './components'
import { exams, examPath, upcoming } from './class-core'
import { seedForRound, shortDate } from './sin-core'
import { Tabs107, get107, practice107, resume107, keys107, due107 } from './standard-core'
import {
  path107,
  material107,
  mock107,
  scope107,
  related,
  lessonLabel,
  lessons,
  slots107,
  practicedSlot,
  page107,
} from '../public/sin107.js'
import { day } from '../public/study.js'
import { modeNames, priority } from '../public/sin-study.js'

function Coverage({ ids }: { ids: number[] }) {
  const book = get107(),
    cards = material107(ids)
  const seen = cards.filter((c) => book.review?.[c])
  const solid = seen.filter((c) => book.review![c].streak >= 2)
  return (
    <div className="st-coverage">
      <div className="sn-topline">
        <strong>
          {seen.length} / {cards.length} practiced
        </strong>
        <small>{solid.length} correct twice in a row</small>
      </div>
      <progress value={seen.length} max={cards.length} aria-label="Practice coverage" />
    </div>
  )
}
export function Workbook107({ initial }: { initial?: string }) {
  const book = get107()
  const u = lessons[Number(initial) - 1] || resume107(book.volume || 1),
    pair = related(u)
  return (
    <>
      <div className="st-title sn-topline">
        <div>
          <div className="eyebrow">SIN 107 · {lessonLabel(u.key)}</div>
          <h1>Workbook</h1>
        </div>
        <select
          aria-label="Workbook lesson"
          value={u.key}
          onChange={(e) => (location.hash = path107 + '/workbook/' + e.target.value)}
        >
          {[1, 2].map((level) => (
            <optgroup key={level} label={'HSK ' + level}>
              {lessons
                .filter((l) => l.level === level)
                .map((l) => (
                  <option key={l.key} value={l.key}>
                    {lessonLabel(l.key)} · {l.title}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>
      <SyntaxTools lesson={u.key} />
      <div className="sn-prep-layout">
        <section className="sn-panel st-set">
          <h2>{u.title}</h2>
          <p>{u.aim}</p>
          <Coverage ids={[u.key]} />
          {['sentences', 'words', 'pair'].map((type, i) => {
            const ids = (type === 'pair' ? [u.key, pair.key] : [u.key]).sort((a, b) => a - b)
            const pool = material107(ids, type === 'pair' ? 'sentences' : type)
            return (
              <button
                className="st-row"
                key={type}
                onClick={() =>
                  practice107('workbook', ids, priority(pool, book, day(), seedForRound()))
                }
              >
                <Icon name={['PenLine', 'Layers', 'Repeat2'][i]} />
                <span className="grow">
                  <strong>
                    {['Complete the sentence', 'Recall key words', 'Practice both books'][i]}
                  </strong>
                  <small>
                    {
                      [
                        'Choose the missing expression.',
                        'Match words and meanings.',
                        'With ' + lessonLabel(pair.key) + ' · ' + pair.title,
                      ][i]
                    }
                  </small>
                </span>
                <small>{pool.length} items</small>
                <Icon name="ArrowRight" size={17} />
              </button>
            )
          })}
        </section>
        <aside className="sn-panel sn-support">
          <h2>Lesson notes</h2>
          <a href={masteryPath + '/' + u.level}>
            Unit mastery <Icon name="ChartNoAxesColumn" size={16} />
          </a>
          <p>{u.pattern}</p>
          <a href={page107(u.level, u.notes)}>
            Study notes · PDF {u.notes}
            <Icon name="ArrowUpRight" size={16} />
          </a>
          <a href={page107(u.level, u.exercises)}>
            Printed exercises · PDF {u.exercises}
            <Icon name="ArrowUpRight" size={16} />
          </a>
          <a href={path107 + '/' + u.key}>
            Lesson plan <Icon name="ArrowRight" size={16} />
          </a>
        </aside>
      </div>
    </>
  )
}
function History107({ examId }: { examId?: string }) {
  const rounds = Object.entries(get107().rounds ?? {})
    .reverse()
    .filter(([, r]) => r.answers && (!examId || examId === r.exam))
  if (!rounds.length) return null
  return (
    <section className="sn-panel st-history">
      <h2>Recent rounds</h2>
      {rounds.slice(0, 8).map(([id, r]) => (
        <a className="st-row" href={path107 + '/results/' + id} key={id}>
          <span className="grow">
            <strong>
              {r.timed ? 'Timed final' : modeNames[r.mode]} · {scope107(r.units)}
            </strong>
            <small>{shortDate(r.date)}</small>
          </span>
          <span>
            {r.correct} / {r.chars.length}
          </span>
          <Icon name="ChevronRight" size={16} />
        </a>
      ))}
    </section>
  )
}
export function Review107() {
  const book = get107(),
    due = due107(),
    cards = book.review ?? {},
    seen = Object.keys(cards)
  const weak = seen.filter((c) => !cards[c].streak)
  const next = seen
    .map((c) => cards[c].due)
    .filter((date) => date > day())
    .sort()[0]
  const rows = lessons
    .filter((l) => material107([l.key]).some((c) => cards[c]))
    .map((l) => ({ l, due: due107([l.key]) }))
    .sort((a, b) => b.due.length - a.due.length)
  return (
    <>
      <div className="sn-hero">
        <div className="eyebrow">SIN 107 · Smart review</div>
        <h1>
          {due.length ? due.length + ' due today' : next ? 'All caught up' : 'Start with a lesson'}
        </h1>
        <p>
          {weak.length ? weak.length + ' missed items come first. ' : ''}
          {next
            ? 'Next review on ' + shortDate(next, true) + '.'
            : 'Finish a workbook round to schedule your next review.'}
        </p>
        <Coverage ids={keys107} />
        <div className="sn-buttons">
          {!!due.length && (
            <button
              className="primary"
              onClick={() => practice107('review', keys107, due.slice(0, 12))}
            >
              Review now · {Math.min(due.length, 12)}
            </button>
          )}
          <a className={due.length ? 'secondary' : 'primary'} href={path107 + '/workbook'}>
            Workbook <Icon name="ArrowRight" size={16} />
          </a>
        </div>
      </div>
      <div className="sn-prep-layout">
        <div className="sn-left">
          {!!rows.length && (
            <section className="sn-panel">
              <h2>By lesson</h2>
              {rows.map(({ l, due }) => (
                <button
                  className="st-row"
                  key={l.key}
                  onClick={() =>
                    practice107(
                      'review',
                      [l.key],
                      (due.length
                        ? due
                        : priority(
                            material107([l.key]).filter((c) => cards[c]),
                            book,
                            day(),
                          )
                      ).slice(0, 12),
                    )
                  }
                >
                  <span className="grow">
                    <strong>{lessonLabel(l.key)}</strong>
                    <small>{l.title}</small>
                  </span>
                  {due.length ? due.length + ' due' : 'Practice again'}{' '}
                  <Icon name="ChevronRight" size={16} />
                </button>
              ))}
            </section>
          )}
          <History107 />
        </div>
        <aside className="sn-panel sn-support">
          <h2>Review rhythm</h2>
          <p>
            Missed items return right away. Correct answers move the next review to 1, 3, 7, 14, 30
            and then 60 days later. This queue is separate from handwriting and flashcards.
          </p>
        </aside>
      </div>
    </>
  )
}
export function Prep107({ examId }: { examId?: string }) {
  const book = get107(),
    today = day(),
    exam = examId ? exams()[examId] : undefined
  const events = upcoming(today).filter(([id, e]) => e.course === 'SIN 107' && id !== examId)
  const [level, setLevel] = useState(0)
  const ids = exam?.units || keys107.filter((k) => !level || lessons[k - 1].level === level)
  const [selected, pick] = useState(location.hash.split('/')[4] || today)
  const slots = exam ? slots107(exam) : []
  const current =
    slots.find((s) => s.date === selected) ?? slots.find((s) => s.date >= today) ?? slots.at(-1)
  const target = current?.ids ?? ids
  const pool = material107(target)
  const due = due107(ids)
  const n = Math.min(current?.kind === 'warmup' ? 6 : 12, pool.length)
  const count = Math.min(material107(ids).length, 20)
  const runMock = () => {
    const seed = seedForRound()
    practice107('mock', ids, mock107(ids, seed), examId, seed)
  }
  const train = () => {
    const seed = seedForRound(),
      cards = priority(pool, book, today, seed)
    const fresh = cards.filter((c) => !exam || (book.review?.[c]?.last ?? '') < slots[0].date)
    const batch = exam
      ? [
          ...new Set([
            ...cards.filter((c) => !book.review?.[c]?.streak && book.review?.[c]).slice(0, 2),
            ...fresh,
            ...cards,
          ]),
        ]
      : cards
    practice107('exam', target, batch.slice(0, n), examId, seed)
  }
  return (
    <div className="sn-page st-page">
      <Tabs107 active="prep" />
      <div className="sn-topline st-title">
        <div>
          <div className="eyebrow">SIN 107 · Exam preparation</div>
          <h1>{exam?.title || 'Exam prep'}</h1>
          {exam && (
            <p>
              {shortDate(exam.date, true)}
              {exam.time && ' · ' + exam.time} · {scope107(ids)}
            </p>
          )}
        </div>
        <a className="secondary" href={examId ? examPath(examId) + '/edit' : path107 + '/schedule'}>
          <Icon name={examId ? 'Pencil' : 'CalendarDays'} size={16} />
          {examId ? 'Edit exam' : 'Add exam'}
        </a>
      </div>
      <div className="sn-prep-layout">
        <div className="sn-left">
          {!exam && !!events.length && (
            <section className="sn-panel">
              <h2>Upcoming exams</h2>
              {events.map(([id, e]) => (
                <a key={id} className="st-row" href={examPath(id) + (e.units ? '' : '/edit')}>
                  <span className="grow">
                    <strong>{e.title}</strong>
                    <small>{e.units ? scope107(e.units) : 'Choose textbook lessons'}</small>
                  </span>
                  {shortDate(e.date)} {e.time}
                  <Icon name="ChevronRight" size={16} />
                </a>
              ))}
            </section>
          )}
          <section className="sn-panel st-set">
            {current ? (
              <>
                <div className="eyebrow">
                  {current.date === today ? 'Today' : shortDate(current.date, true)}
                </div>
                <h2>{current.title}</h2>
              </>
            ) : (
              <>
                <h2>Quick practice</h2>
                <div className="cl-tabs">
                  {['Both books', 'HSK 1', 'HSK 2'].map((label, i) => (
                    <button
                      key={i}
                      aria-current={i === level ? 'page' : undefined}
                      onClick={() => setLevel(i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
            <p>
              Practice with explanations, or take a mixed mock exam and see answers after
              submitting.
            </p>
            <Coverage ids={target} />
            <div className="sn-buttons">
              {current?.kind !== 'mock' && (
                <button className="primary" onClick={train}>
                  Practice · {n} <Icon name="ArrowRight" size={15} />
                </button>
              )}
              <button
                className={current?.kind === 'mock' ? 'primary' : 'secondary'}
                onClick={runMock}
              >
                Mock exam · {count}
              </button>
              {!!due.length && (
                <button
                  className="text"
                  onClick={() => practice107('review', ids, due.slice(0, 12), examId)}
                >
                  Review due · {Math.min(12, due.length)}
                </button>
              )}
            </div>
          </section>
          <a
            className="sd-timed-link sd-panel"
            href={path107 + '/simulator' + (examId ? '/' + examId : '')}
          >
            <Icon name="Clock3" size={22} />
            <span className="grow">
              <strong>{book.simulator ? 'Return to timed exam' : 'Final exam simulator'}</strong>
              <small>
                {book.simulator
                  ? 'Your timer continues while you are away.'
                  : 'Vocabulary and sentences · 5–30 min'}
              </small>
            </span>
            <Icon name="ArrowRight" size={17} />
          </a>
          <History107 examId={examId} />
        </div>
        {current ? (
          <aside className="sn-panel st-slots">
            <h2>Study plan</h2>
            {slots.map((s) => {
              const done = practicedSlot(book.rounds, examId, s)
              return (
                <button
                  className="st-row"
                  key={s.date}
                  aria-pressed={current === s}
                  onClick={() => {
                    pick(s.date)
                    if (examId)
                      history.replaceState(history.state, '', examPath(examId) + '/' + s.date)
                    document.querySelector('.st-set')?.scrollIntoView({ block: 'nearest' })
                  }}
                >
                  <span className="grow">
                    <small>{shortDate(s.date, true)}</small>
                    {s.title}
                  </span>
                  <Icon name={done ? 'CircleCheck' : 'ChevronRight'} size={16} />
                </button>
              )
            })}
          </aside>
        ) : (
          <aside className="sn-panel sn-support">
            <h2>Plan an exam</h2>
            <p>
              Choose lessons from either book or mix both. Set the date and time for a daily study
              plan with up to two weeks of practice.
            </p>
            <a href={path107 + '/schedule'}>
              Choose lessons <Icon name="ArrowRight" size={16} />
            </a>
            <a href={path107 + '/calendar'}>
              Academic calendar <Icon name="CalendarDays" size={16} />
            </a>
          </aside>
        )}
      </div>
    </div>
  )
}
