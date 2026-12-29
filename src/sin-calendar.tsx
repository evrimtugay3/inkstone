import React, { useState } from 'react'
import { Icon } from './components'
import { examPath, exams, hub } from './class-core'
import { getBook, toggleTask } from './book-core'
import { day } from '../public/study.js'
import { compareExams } from '../public/classes.js'
import { units } from '../public/sin123.js'
import { bookPath, readPage, weekTasks, weekDate, plusDays } from '../public/textbook.js'
import { timetable, scopeName, weekUrl, reviewUrl } from '../public/sin-study.js'
import { StudyLinks, shortDate, scheduledFinal } from './sin-core'
import { StudyDates } from './textbook'

const monday = (date: string) =>
  plusDays(date, -((new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7))
const label = (date: string, full = false) =>
  new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: full ? 'long' : 'short',
    ...(full ? { month: 'long', day: 'numeric' } : {}),
  })

type Activity = {
  key: string
  title: string
  sub: string
  href: string
  icon: string
  task?: string
  kind?: string
}
function activities() {
  const book = getBook(),
    today = day(),
    calendar = new Map<string, Activity[]>()
  function add(date: string, event: Activity) {
    const entries = calendar.get(date) || []
    entries.push(event)
    calendar.set(date, entries)
  }
  for (const [id, exam] of Object.entries(exams())
    .filter(([, e]) => e.course === 'SIN 123')
    .sort((a, b) => compareExams(a[1], b[1]))) {
    add(exam.date, {
      key: id,
      title: exam.title,
      sub: [exam.time || 'Time not set', exam.kind, exam.units ? scopeName(exam.units) : '']
        .filter(Boolean)
        .join(' · '),
      href: examPath(id),
      icon: 'GraduationCap',
      kind: 'exam',
    })
    if (exam.units)
      for (const s of timetable({ ...exam, id }, book)) {
        add(s.date, {
          key: 'prep' + id,
          title: s.title,
          sub: exam.title + ' · ' + s.done + '/' + s.total + ' practiced',
          href: examPath(id) + '/' + s.date,
          icon: 'Layers',
          kind: 'prep',
        })
      }
  }
  if (book.start)
    for (const u of units)
      for (const task of weekTasks(u)) {
        const date = weekDate(book.start, u.id, task.offset)
        add(date, {
          key: task.id,
          task: task.id,
          title: task.name,
          sub: 'Unit ' + u.id + ' · ' + u.title + ' · PDF ' + task.page,
          icon: task.icon,
          href: readPage(task.page, u.id),
        })
      }
  const due = new Map<string, number>()
  for (const r of Object.values(book.review ?? {})) {
    const d = r.due < today ? today : r.due
    due.set(d, (due.get(d) || 0) + 1)
  }
  for (const [date, n] of due)
    add(date, {
      key: 'review',
      title: 'Smart review',
      sub: n + ' character' + (n === 1 ? '' : 's') + (date === today ? ' due' : ' scheduled'),
      href: reviewUrl,
      icon: 'Repeat2',
    })
  return calendar
}
export function AcademicCalendar({ date }: { date: string }) {
  const book = getBook(),
    today = day()
  const valid =
    /^[1-9]\d{3}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  const [active, choose] = useState(valid ? date : today)
  const [settings, set] = useState(date === 'setup')
  const table = activities()
  const dates = Array.from({ length: 7 }, (_, i) => plusDays(monday(active), i))
  const events = table.get(active) || []
  const future = [...table.keys()].filter((s) => s > active).sort()[0]
  const next = scheduledFinal()
  function pick(value: string) {
    if (!/^[1-9]\d{3}-/.test(value)) return
    choose(value)
    history.replaceState(history.state, '', weekUrl + '/' + value)
  }
  return (
    <div className="cl-page sn-page">
      <StudyLinks active="calendar" />
      <div className="sn-title sn-topline">
        <div>
          <div className="eyebrow">SIN 123 · Chinese writing</div>
          <h1>Academic calendar</h1>
          <a className="text" href={'#notebook/classes/sin107/calendar/' + active}>
            SIN 107 calendar <Icon name="ArrowRight" size={15} />
          </a>
        </div>
        <button className="secondary" onClick={() => set(!settings)} aria-expanded={settings}>
          <Icon name="CalendarDays" size={17} />
          {book.start ? 'Edit study dates' : 'Set study dates'}
        </button>
      </div>
      {settings && (
        <StudyDates
          close={() => {
            set(false)
            const start = getBook().start
            if (start && (today < start || today > weekDate(start, 15, 6))) pick(start)
          }}
        />
      )}
      <section className="sn-panel sn-calendar">
        <div className="sn-topline">
          <h2>
            {shortDate(dates[0])} – {shortDate(dates[6])}, {dates[6].slice(0, 4)}
          </h2>
          <div className="flex">
            <button
              className="icon"
              aria-label="Previous week"
              onClick={() => pick(plusDays(active, -7))}
            >
              <Icon name="ChevronLeft" size={18} />
            </button>
            <button className="text" onClick={() => pick(today)}>
              Today
            </button>
            <button
              className="icon"
              aria-label="Next week"
              onClick={() => pick(plusDays(active, 7))}
            >
              <Icon name="ChevronRight" size={18} />
            </button>
          </div>
        </div>
        <div className="sn-days">
          {dates.map((d) => {
            const rows = table.get(d) ?? []
            return (
              <button
                key={d}
                aria-pressed={d === active}
                aria-current={d === today ? 'date' : undefined}
                aria-label={label(d, true) + ' · ' + rows.length + ' items'}
                onClick={() => pick(d)}
              >
                <span>{label(d)}</span>
                <b>{Number(d.slice(-2))}</b>
                <span className="sn-dots">
                  {rows.slice(0, 4).map((r) => (
                    <i key={r.key} data-kind={r.kind} />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
      </section>
      <div className="sn-prep-layout">
        <section className="sn-panel sn-agenda">
          <h2>{label(active, true)}</h2>
          {!events.length ? (
            <>
              <p>
                {book.start
                  ? 'No study sessions or exams on this date.'
                  : 'Set a start date to place four textbook sessions per week on your calendar.'}
              </p>
              <div className="sn-buttons">
                {!book.start && (
                  <button className="primary" onClick={() => set(true)}>
                    Set start date
                  </button>
                )}
                {future && (
                  <button className="text" onClick={() => pick(future)}>
                    Next session · {shortDate(future)} <Icon name="ArrowRight" size={14} />
                  </button>
                )}
              </div>
            </>
          ) : (
            events.map((item) => (
              <div className="sn-event" key={item.key} data-kind={item.kind}>
                {item.task ? (
                  <button
                    className="icon"
                    aria-label={'Complete ' + item.title}
                    role="checkbox"
                    aria-checked={!!book.tasks?.[item.task]}
                    onClick={() => toggleTask(item.task!)}
                  >
                    <Icon name={book.tasks?.[item.task] ? 'CircleCheck' : item.icon} size={18} />
                  </button>
                ) : (
                  <span className="sn-stamp">
                    <Icon name={item.icon} />
                  </span>
                )}
                <a href={item.href}>
                  <span className="grow">
                    <strong>{item.title}</strong>
                    <small>{item.sub}</small>
                  </span>
                  <Icon name="ChevronRight" size={16} />
                </a>
              </div>
            ))
          )}
        </section>
        <section className="sn-panel sn-support">
          <h2>Key dates</h2>
          {book.start && (
            <>
              <button onClick={() => pick(book.start!)}>
                <Icon name="BookOpen" size={17} />
                Week 1 · {shortDate(book.start)}
              </button>
              <button onClick={() => pick(weekDate(book.start, 15, 6))}>
                <Icon name="CircleCheck" size={17} />
                Week 15 ends · {shortDate(weekDate(book.start, 15, 6))}
              </button>
            </>
          )}
          {next ? (
            <button onClick={() => pick(next[1].date)}>
              <Icon name="GraduationCap" size={17} />
              {next[1].title} · {shortDate(next[1].date)}
            </button>
          ) : (
            <a href={bookPath + '/schedule'}>
              <Icon name="GraduationCap" size={17} />
              Schedule final exam
            </a>
          )}
          <a href={hub + '/exams/' + active}>
            <Icon name="CalendarDays" size={17} />
            All class exams
          </a>
        </section>
      </div>
    </div>
  )
}
