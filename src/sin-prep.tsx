import React, { useState, useEffect, useRef } from 'react'
import { Icon } from './components'
import { examPath, exams, hub, upcoming } from './class-core'
import { getBook } from './book-core'
import { day } from '../public/study.js'
import { units, characterIndex } from '../public/sin123.js'
import { readPage, unitUrl, bookPath } from '../public/textbook.js'
import {
  allUnits,
  finalUnits,
  scopeName,
  modeNames,
  reviewUrl,
  weekUrl,
  prepUrl,
  workbookUrl,
  stats,
  examBatch,
  mockItems,
  unscheduledBatch,
  priority,
  timetable,
  unitFor,
} from '../public/sin-study.js'
import { practice, scheduledFinal, seedForRound, shortDate, StudyLinks, Resume } from './sin-core'

export function Recent({ ids }: { ids: number[] }) {
  const rounds = Object.entries(getBook().rounds ?? {})
    .filter(([, r]) => r.units.every((i) => ids.includes(i)))
    .reverse()
    .slice(0, 5)
  if (!rounds.length) return null
  return (
    <section className="sn-panel sn-recent">
      <h2>Recent rounds</h2>
      {rounds.map(([i, r]) => (
        <div key={i} className="sn-past">
          <Icon
            name={r.mode === 'mock' ? 'GraduationCap' : r.mode === 'review' ? 'Repeat2' : 'PenLine'}
            size={17}
          />
          <div className="grow">
            {r.answers ? (
              <a className="sn-history-link" href={bookPath + '/results/' + i}>
                <strong>{modeNames[r.mode]}</strong>
                <Icon name="ChevronRight" size={13} />
              </a>
            ) : (
              <strong>{modeNames[r.mode]}</strong>
            )}
            <small>
              {shortDate(r.date)} · {scopeName(r.units)}
            </small>
          </div>
          <strong>
            {r.correct}/{r.chars.length}
          </strong>
          {r.wrong.length > 0 ? (
            <button
              className="text"
              onClick={() => practice('review', r.units, [...r.wrong], r.exam)}
              aria-label={'Retry ' + r.wrong.length + ' mistakes from ' + modeNames[r.mode]}
            >
              Retry
            </button>
          ) : (
            <Icon name="CircleCheck" size={16} />
          )}
        </div>
      ))}
    </section>
  )
}

export function ExamPrep({ id = '', date = '' }: { id?: string; date?: string }) {
  const today = day(),
    book = getBook()
  const known = exams()
  const key = known[id]?.units ? id : scheduledFinal()?.[0] || ''
  const exam = known[key]
  const ids = exam?.units ?? finalUnits
  const old =
    !exam &&
    upcoming(today).find(([, e]) => e.course === 'SIN 123' && e.kind === 'Final' && !e.units)
  const s = stats(ids, book, today)
  const days = exam ? timetable({ ...exam, id: key }, book) : []
  const [selected, select] = useState(date || today)
  const slot =
    days.find((d) => d.date === selected) ??
    (days.length && today > exam.date ? days.at(-1) : undefined)
  const current = slot?.date || today
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = ref.current,
      active = node?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (node && active) node.scrollTop = active.offsetTop - node.clientHeight / 3
  }, [])
  const mock = slot?.kind === 'mock'
  const batch = (seed: number) =>
    exam && slot
      ? examBatch(exam, book, today, seed, current)
      : { mode: 'exam', chars: unscheduledBatch(ids, book, today, seed) }
  const count = batch(0).chars.length
  const launch = () => {
    const seed = seedForRound(),
      session = batch(seed)
    practice(session.mode === 'mock' ? 'mock' : 'exam', ids, session.chars, key, seed)
  }
  const marked = exam
    ? shortDate(exam.date) + ', ' + exam.date.slice(0, 4) + (exam.time ? ' · ' + exam.time : '')
    : ''
  const due = priority(s.due, book, today)
  const startMock = () => {
    const seed = seedForRound()
    practice('mock', ids, mockItems(ids, seed), key, seed)
  }
  const title = slot
    ? slot.title
    : s.seen.length === s.chars.length
      ? 'Mixed practice'
      : 'Start a study round'
  const others = upcoming(today).filter(
    ([other, e]) => other !== key && e.course === 'SIN 123' && e.units,
  )
  const planLabel = slot
    ? slot.date === today
      ? 'Today'
      : shortDate(slot.date, true)
    : 'Self-paced'
  const focusUnit = s.chars.find((c) => !book.review?.[c]) || due[0]
  return (
    <div className="cl-page sn-page">
      <StudyLinks active="final" />
      <div className="sn-title sn-topline">
        <div className="grow">
          <div className="eyebrow">SIN 123 · Exam preparation</div>
          <h1>{exam?.title || 'Final exam'}</h1>
          <p>
            {scopeName(ids)} · {s.chars.length} characters
            {marked ? <span className="sn-when">{marked}</span> : ' · Chinese with Me'}
          </p>
        </div>
        {exam ? (
          <a className="secondary" href={examPath(key) + '/edit'}>
            <Icon name="Pencil" size={16} /> Edit exam
          </a>
        ) : (
          <a className="secondary" href={old ? examPath(old[0]) + '/edit' : bookPath + '/schedule'}>
            <Icon name="CalendarDays" size={17} />
            {old ? 'Link existing final' : 'Set exam date'}
          </a>
        )}
      </div>
      <Resume />
      <section className="sn-hero">
        <div className="sn-ribbon">
          <span>
            <Icon name="GraduationCap" size={17} /> {planLabel}
          </span>
          {exam ? (
            <a href={weekUrl + '/' + exam.date}>
              View calendar <Icon name="ChevronRight" size={14} />
            </a>
          ) : (
            <span>Units 1–13</span>
          )}
        </div>
        <div className="sn-hero-body">
          <div className="grow">
            <h2>{title}</h2>
            <p>
              {mock
                ? 'A mixed test with feedback at the end.'
                : slot?.kind === 'warmup'
                  ? 'One short pass through priority characters.'
                  : slot?.kind === 'recap'
                    ? 'Bring back characters that need another look.'
                    : slot
                      ? slot.done === slot.total
                        ? 'This group is covered. Run it again to strengthen recall.'
                        : slot.done + ' of ' + slot.total + ' characters covered in this group.'
                      : exam
                        ? 'Practice at your own pace before the schedule starts on ' +
                          shortDate(days[0].date) +
                          '.'
                        : focusUnit
                          ? 'Work through the syllabus in short rounds. Set a date for a daily plan.'
                          : 'Keep your recall fresh with a mixed round.'}
            </p>
            <div className="sn-buttons">
              <button className="primary sn-launch" onClick={launch}>
                {mock
                  ? 'Start mock exam'
                  : slot?.kind === 'warmup'
                    ? 'Start warm-up'
                    : 'Start practice'}{' '}
                · {count}
                <Icon name="ArrowRight" size={16} />
              </button>
              {!mock && (
                <button className="secondary" onClick={startMock}>
                  Mock exam · {Math.min(20, s.chars.length)}
                </button>
              )}
            </div>
          </div>
          <div
            className="sn-dial"
            style={
              {
                '--sn-progress': (s.seen.length * 100) / s.chars.length + '%',
              } as React.CSSProperties
            }
          >
            <div>
              <strong>
                {s.seen.length}
                <small>/{s.chars.length}</small>
              </strong>
              <span>Practiced</span>
            </div>
          </div>
        </div>
      </section>
      <div className="sn-prep-layout">
        <div className="sn-left">
          {days.length > 0 && (
            <section className="sn-panel sn-timeline">
              <div className="sn-topline">
                <h2>Study schedule</h2>
                <small>{days.length === 1 ? 'Exam day' : days.length + ' days'}</small>
              </div>
              {days[0].date > today && (
                <p>Starts {shortDate(days[0].date)}. You can practice early.</p>
              )}
              <div className="sn-slots" ref={ref}>
                {days.map((d) => (
                  <button
                    key={d.date}
                    aria-pressed={current === d.date}
                    onClick={() => {
                      select(d.date)
                      const hero = document.querySelector('.sn-hero')
                      if (hero && hero.getBoundingClientRect().top < 0)
                        hero.scrollIntoView({ block: 'start' })
                    }}
                  >
                    <span>{d.date === today ? 'Today' : shortDate(d.date)}</span>
                    <strong className="grow">{d.title}</strong>
                    <small>
                      {d.done}/{d.total}
                    </small>
                    <Icon name="ChevronRight" size={15} />
                  </button>
                ))}
              </div>
              <p>
                Counts track distinct characters practiced during this plan. Finish the current
                group, then catch up on earlier days.
              </p>
            </section>
          )}
          <section className="sn-panel sn-coverage">
            <div className="sn-topline">
              <h2>Exam coverage</h2>
              <small>Practiced</small>
            </div>
            {ids.map((n) => {
              const u = units[n - 1]
              const { seen, due } = stats([n], book, today)
              return (
                <div className="sn-coverage-row" key={n}>
                  <a className="grow" href={unitUrl(n)}>
                    <span className="sn-stamp" lang="zh-Hans">
                      {u.radicals.split(' ')[0]}
                    </span>
                    <span className="grow">
                      <strong>
                        {n}. {u.title}
                      </strong>
                      <small>
                        {due.length ? due.length + ' due · ' : ''}PDF {u.start}–{u.end}
                      </small>
                    </span>
                  </a>
                  <span className="sn-mini">
                    <progress
                      max={u.chars.length}
                      value={seen.length}
                      aria-label={'Unit ' + n + ' practiced'}
                    />
                    <small>
                      {seen.length}/{u.chars.length}
                    </small>
                  </span>
                  <button
                    className="icon"
                    aria-label={'Practice unit ' + n}
                    title={'Practice unit ' + n}
                    onClick={() =>
                      practice(
                        'workbook',
                        [n],
                        priority([...u.chars], book, today, seedForRound()),
                        key,
                      )
                    }
                  >
                    <Icon name="Play" size={16} />
                  </button>
                </div>
              )
            })}
          </section>
        </div>
        <div className="sn-right">
          <section className="sn-panel sn-priority">
            <div className="sn-topline">
              <h2>Smart review</h2>
              <Icon name="Repeat2" size={19} />
            </div>
            <strong className="sn-number">{due.length} due</strong>
            {due.length ? (
              <>
                <p>Recent mistakes come first, followed by scheduled reviews.</p>
                <div className="sn-samples" lang="zh-Hans">
                  {due.slice(0, 6).map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </div>
                <button
                  className="primary"
                  onClick={() => practice('review', ids, due.slice(0, 12), key)}
                >
                  Review now · {Math.min(12, due.length)}
                </button>
              </>
            ) : (
              <p>
                {s.next
                  ? 'Next review on ' + shortDate(s.next) + '.'
                  : 'Missed characters will appear here after your first round.'}
              </p>
            )}
            <div className="sn-legend">
              <span>Recalled twice in a row</span>
              <strong>{s.ready.length}</strong>
            </div>
            <div className="sn-legend">
              <span>Not yet practiced</span>
              <strong>{s.chars.length - s.seen.length}</strong>
            </div>
          </section>
          <Recent ids={ids} />
          <section className="sn-panel sn-support">
            <h2>Study tools</h2>
            <a href={weekUrl}>
              <Icon name="CalendarDays" size={17} />
              Academic calendar
            </a>
            <a href={workbookUrl + '/' + ids[0]}>
              <Icon name="PenLine" size={17} />
              Unit workbook
            </a>
            {exam && (
              <a href={hub + '/exams/' + exam.date}>
                <Icon name="Clock3" size={17} />
                All exams on {shortDate(exam.date)}
              </a>
            )}
            <a href={hub + '/add-exam' + (exam && exam.date >= today ? '/' + exam.date : '')}>
              <Icon name="Plus" size={17} />
              Add another exam
            </a>
            {others.map(([other, e]) => (
              <a key={other} href={examPath(other)}>
                <Icon name="GraduationCap" size={17} />
                {e.title} · {shortDate(e.date)}
              </a>
            ))}
          </section>
        </div>
      </div>
    </div>
  )
}

export function SmartReview({ final }: { final: boolean }) {
  const book = getBook(),
    today = day()
  const ids = final ? (scheduledFinal()?.[1].units ?? finalUnits) : allUnits
  const s = stats(ids, book, today)
  const [filter, setFilter] = useState('Due')
  const due = priority(s.due, book, today)
  const list =
    filter === 'Due'
      ? due
      : filter === 'Missed'
        ? s.missed
        : s.seen
            .filter((c) => book.review![c].due > today)
            .sort((a, b) => book.review![a].due.localeCompare(book.review![b].due))
  return (
    <div className="cl-page sn-page">
      <StudyLinks active="review" />
      <div className="sn-title sn-topline">
        <div>
          <div className="eyebrow">SIN 123 · {scopeName(ids)}</div>
          <h1>Smart review</h1>
        </div>
        <div className="sn-switch">
          <a href={reviewUrl} aria-current={!final ? 'page' : undefined}>
            All units
          </a>
          <a href={reviewUrl + '/final'} aria-current={final ? 'page' : undefined}>
            Final only
          </a>
        </div>
      </div>
      <Resume />
      <div className="sn-prep-layout">
        <div className="sn-left">
          <section className="sn-panel sn-queue">
            <div className="sn-topline">
              <h2>
                {due.length
                  ? due.length + ' due today'
                  : s.seen.length
                    ? 'All caught up'
                    : 'Build your review list'}
              </h2>
              {due.length > 0 && (
                <button
                  className="primary"
                  onClick={() => practice('review', ids, due.slice(0, 12))}
                >
                  Review · {Math.min(12, due.length)} <Icon name="ArrowRight" size={16} />
                </button>
              )}
            </div>
            {!due.length && (
              <p>
                {s.next
                  ? 'Your next review is on ' + shortDate(s.next) + '.'
                  : 'Finish a workbook or exam round. Inkstone will schedule each character based on your answers.'}
              </p>
            )}
            {!!s.seen.length && (
              <div className="sn-switch" role="group" aria-label="Review filter">
                {['Due', 'Missed', 'Upcoming'].map((name, i) => (
                  <button key={name} aria-pressed={name === filter} onClick={() => setFilter(name)}>
                    {name} · {[due.length, s.missed.length, s.seen.length - due.length][i]}
                  </button>
                ))}
              </div>
            )}
            {!list.length && !!s.seen.length && <p>No characters in this group.</p>}
            {list.map((c) => {
              const r = book.review![c],
                [py, en, p] = characterIndex[c]
              return (
                <div key={c} className="sn-queue-row">
                  <span className="sn-stamp" lang="zh-Hans">
                    {c}
                  </span>
                  <div className="grow">
                    <strong>
                      {py} · {en}
                    </strong>
                    <small>
                      Unit {unitFor(c)} · {r.hits} correct · {r.misses} missed
                    </small>
                  </div>
                  <small>
                    {!r.streak ? 'Retry' : r.due === today ? 'Today' : shortDate(r.due)}
                  </small>
                  <a
                    className="icon"
                    href={readPage(p, unitFor(c))}
                    aria-label={'Read about ' + c}
                    title={'PDF ' + p}
                  >
                    <Icon name="BookOpen" size={16} />
                  </a>
                </div>
              )
            })}
            {!due.length && (
              <div className="sn-buttons">
                <a className="primary" href={final ? prepUrl : workbookUrl}>
                  {final ? 'Exam prep' : 'Open workbook'}
                  <Icon name="ArrowRight" size={17} />
                </a>
              </div>
            )}
          </section>
        </div>
        <div className="sn-right">
          <section className="sn-panel sn-support">
            <h2>How it works</h2>
            <p>
              A miss brings a character back today. Each correct recall increases the interval to 1,
              3, 7, 14, 30 and then 60 days.
            </p>
            <p>Only completed SIN 123 rounds count. Writing practice stays separate.</p>
          </section>
          <Recent ids={ids} />
        </div>
      </div>
    </div>
  )
}
