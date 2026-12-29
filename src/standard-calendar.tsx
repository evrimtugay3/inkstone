import React, { useState } from 'react'
import { Icon } from './components'
import { day } from '../public/study.js'
import { weekUrl } from '../public/sin-study.js'
import { plusDays } from '../public/textbook.js'
import {
  lessonLabel,
  page107,
  path107,
  slots107,
  weeks107,
  type Chapter,
} from '../public/sin107.js'
import { examPath, hub, upcoming } from './class-core'
import { get107, toggle107 } from './standard-core'
import { shortDate } from './sin-core'

type Activity = {
  id: string
  date: string
  kind: 'exam' | 'prep' | 'study' | 'review'
  title: string
  subtitle: string
  href: string
  lesson?: Chapter
  time?: string
}

const valid = (value: string) =>
  /^[1-9]\d{3}-\d\d-\d\d$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value
const asDate = (value: string) => new Date(value + 'T12:00:00Z')
function weekday(date: string, full = false) {
  return asDate(date).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: full ? 'long' : 'short',
    ...(full ? { month: 'long', day: 'numeric' } : {}),
  })
}

// iCalendar limits each physical line to 75 UTF-8 bytes, including continuation spaces.
function calendarLine(value: string) {
  let out = '',
    bytes = 0
  const utf8 = new TextEncoder()
  for (const ch of value) {
    const n = utf8.encode(ch).length
    if (bytes + n > 75) {
      out += '\r\n '
      bytes = 1
    }
    out += ch
    bytes += n
  }
  return out
}

function saveWeek(first: string, activities: Activity[]) {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Inkstone//Study calendar//EN']
  for (const item of activities) {
    const date = item.date.replaceAll('-', '')
    // Preserve local wall-clock times. Activities without times are all-day entries.
    const start = item.time
      ? 'DTSTART:' + date + 'T' + item.time.replace(':', '') + '00'
      : 'DTSTART;VALUE=DATE:' + date
    const summary = (item.title + ' · ' + item.subtitle)
      .replace(/[\p{Cc}]+/gu, ' ')
      .replace(/[\\;,]/g, '\\$&')
    lines.push(
      'BEGIN:VEVENT',
      'UID:sin107-' + item.id + '@inkstone.evrimmutlu.io',
      'DTSTAMP:' + stamp,
      start,
      'SUMMARY:' + summary,
      'URL:' + new URL(item.href, location.origin + '/').href,
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR', '')
  const file = new Blob([lines.map(calendarLine).join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'Inkstone-week-' + first + '.ics'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

export function Calendar107({ date = '' }: { date?: string }) {
  const book = get107()
  const today = day()
  const agenda = React.useRef<HTMLElement>(null)
  const [active, pickDate] = useState(valid(date) ? date : today)
  const first = plusDays(active, -((asDate(active).getUTCDay() + 6) % 7))
  const days = Array.from({ length: 7 }, (_, i) => plusDays(first, i))
  const last = days[6]
  function pick(value: string) {
    if (!valid(value)) return
    history.replaceState(history.state, '', path107 + '/calendar/' + value)
    pickDate(value)
  }
  const all = upcoming('')
  const upcomingExams = all.filter(([, e]) => e.date >= today).slice(0, 4)
  const table = new Map<string, Activity[]>()
  function add(item: Activity) {
    const rows = table.get(item.date) ?? []
    rows.push(item)
    table.set(item.date, rows)
  }
  // Keep timed exams in their original sorted order, before the flexible study sessions.
  for (const [id, e] of all) {
    add({
      id,
      date: e.date,
      kind: 'exam',
      title: e.title,
      subtitle: [e.course, e.time || 'Time not set'].join(' · '),
      time: e.time,
      href: examPath(id),
    })
  }
  for (const [id, e] of all) {
    for (const slot of slots107(e)) {
      add({
        id: 'prep-' + id + '-' + slot.date,
        date: slot.date,
        kind: 'prep',
        title: slot.title,
        subtitle: 'Exam prep · ' + e.title,
        href: examPath(id) + '/' + slot.date,
      })
    }
  }
  if (book.start)
    for (const week of weeks107(book)) {
      for (const task of week.tasks) {
        const { lesson, id, date } = task
        const review = id.endsWith('-review')
        add({
          id,
          date,
          lesson,
          kind: 'study',
          title: task.name,
          subtitle: lessonLabel(lesson.key) + ' · ' + (review ? 'Workbook' : 'PDF ' + task.page),
          href: review ? path107 + '/workbook/' + lesson.key : page107(lesson.level, task.page),
        })
      }
    }
  const reviews = new Map<string, number>()
  for (const card of Object.values(book.review ?? {})) {
    const due = card.due < today ? today : card.due
    reviews.set(due, (reviews.get(due) ?? 0) + 1)
  }
  for (const [date, n] of reviews) {
    add({
      id: 'review-' + date,
      date,
      kind: 'review',
      title: 'Smart review',
      subtitle:
        'SIN 107 · ' +
        n +
        (n === 1 ? ' question' : ' questions') +
        (date === today ? ' due' : ' scheduled'),
      href: path107 + '/review',
    })
  }
  const events = table.get(active) ?? []
  const dailyLessons = events.flatMap((e) => (e.lesson ? [e.lesson] : []))
  const visible = days.flatMap((d) => table.get(d) ?? [])
  const tasks = visible.filter((item) => item.kind === 'study')
  const done = tasks.filter((t) => book.tasks?.[t.id]).length
  const next = Array.from(table.keys())
    .filter((d) => d > active)
    .sort()[0]
  const otherDays = days.filter((d) => d !== active && table.has(d))
  const startYear = first.slice(0, 4),
    endYear = last.slice(0, 4)
  const range =
    shortDate(first) +
    (startYear === endYear ? '' : ', ' + startYear) +
    ' – ' +
    (first.slice(0, 7) === last.slice(0, 7) ? Number(last.slice(-2)) : shortDate(last)) +
    ', ' +
    endYear
  return (
    <div className="sc107">
      <div className="sn-title sn-topline">
        <div>
          <div className="eyebrow">SIN 107 · Chinese syntax</div>
          <h1>Study calendar</h1>
        </div>
        <a className={book.start ? 'secondary' : 'primary'} href={path107 + '/plan'}>
          <Icon name={book.start ? 'SlidersHorizontal' : 'CalendarDays'} size={16} />
          {book.start ? 'Edit plan' : 'Set study dates'}
        </a>
      </div>
      <section className="sn-panel sn-calendar" aria-label="Weekly schedule">
        <div className="sn-topline">
          <h2 aria-live="polite">{range}</h2>
          <div className="flex">
            <button
              className="icon"
              aria-label="Previous week"
              disabled={!valid(plusDays(active, -7))}
              onClick={() => pick(plusDays(active, -7))}
            >
              <Icon name="ChevronLeft" />
            </button>
            <button className="text" onClick={() => pick(today)}>
              Today
            </button>
            <button
              className="icon"
              aria-label="Next week"
              disabled={!valid(plusDays(active, 7))}
              onClick={() => pick(plusDays(active, 7))}
            >
              <Icon name="ChevronRight" />
            </button>
          </div>
        </div>
        <div className="sn-days">
          {days.map((d) => {
            const rows = table.get(d) ?? []
            return (
              <button
                key={d}
                disabled={!valid(d)}
                aria-pressed={d === active}
                aria-current={d === today ? 'date' : undefined}
                aria-label={
                  weekday(d, true) +
                  (rows.length ? ' · ' + rows.map((r) => r.title).join(', ') : ' · No events')
                }
                onClick={() => pick(d)}
              >
                <span>{weekday(d)}</span>
                <b>{Number(d.slice(-2))}</b>
                <span className="sn-dots">
                  {rows.slice(0, 4).map((r) => (
                    <i key={r.id} data-kind={r.kind} />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
        {visible.length > 0 && (
          <div className="sc107-foot">
            <div className="sc107-count" aria-live="polite">
              {tasks.length > 0 && (
                <>
                  <progress
                    max={tasks.length}
                    value={done}
                    aria-label="Study tasks completed this week"
                  />
                  <span>
                    {done}/{tasks.length} tasks done
                  </span>
                </>
              )}
              {visible.some((x) => x.kind === 'exam') && <span className="sc107-key">Exam</span>}
            </div>
            <button
              className="text"
              title="Download study sessions and exams as a calendar file (.ics)"
              onClick={() => saveWeek(first, visible)}
            >
              <Icon name="Download" size={15} />
              Save week
            </button>
          </div>
        )}
      </section>
      <div className="sn-prep-layout">
        <div className="sn-left">
          <section ref={agenda} className="sn-panel sn-agenda">
            <h2 aria-live="polite">{weekday(active, true)}</h2>
            {!events.length && (
              <>
                <p>
                  {book.start
                    ? 'No sessions or exams scheduled for this day.'
                    : 'Choose a start date and pace to see HSK 1 and HSK 2 sessions here.'}
                </p>
                <div className="sn-buttons">
                  {!book.start && (
                    <a href={path107 + '/plan'} className="text">
                      Set up my plan <Icon name="ArrowRight" size={15} />
                    </a>
                  )}
                  {next && (
                    <button className="text" onClick={() => pick(next)}>
                      Next event · {shortDate(next)}
                      <Icon name="ArrowRight" size={15} />
                    </button>
                  )}
                  {book.start && !next && (
                    <button className="text" onClick={() => pick(book.start!)}>
                      Go to week 1 <Icon name="ArrowRight" size={15} />
                    </button>
                  )}
                </div>
              </>
            )}
            {events.map((item) => {
              const checked = !!book.tasks?.[item.id]
              return (
                <div
                  className="sn-event"
                  key={item.id}
                  data-kind={item.kind}
                  data-level={item.lesson?.level}
                >
                  {item.lesson ? (
                    <button
                      className="icon"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggle107(item.id)}
                      aria-label={
                        (checked ? 'Mark incomplete · ' : 'Mark complete · ') +
                        item.title +
                        ' · ' +
                        lessonLabel(item.lesson.key)
                      }
                      title={checked ? 'Mark incomplete' : 'Mark complete'}
                    >
                      {checked ? (
                        <Icon name="CircleCheck" size={20} />
                      ) : (
                        <span className="sc107-open" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    <span className="sn-stamp">
                      <Icon
                        name={
                          item.kind === 'exam'
                            ? 'GraduationCap'
                            : item.kind === 'review'
                              ? 'Repeat2'
                              : 'Layers'
                        }
                      />
                    </span>
                  )}
                  <a href={item.href}>
                    <span className="grow">
                      <strong>{item.title}</strong>
                      <small>{item.subtitle}</small>
                    </span>
                    <Icon name="ChevronRight" size={16} />
                  </a>
                </div>
              )
            })}
            {Array.from(new Set(dailyLessons)).map((u) => (
              <a
                className="sc107-lesson"
                key={u.key}
                data-level={u.level}
                href={path107 + '/' + u.key}
              >
                <span>{lessonLabel(u.key)}</span>
                <strong>{u.title}</strong>
                <Icon name="ArrowUpRight" size={15} />
              </a>
            ))}
          </section>
          {otherDays.length > 0 && (
            <section className="sn-panel sc107-other">
              <h3>Other days this week</h3>
              {otherDays.map((d) => {
                const rows = table.get(d)!
                return (
                  <button
                    key={d}
                    onClick={() => {
                      pick(d)
                      agenda.current?.scrollIntoView({ block: 'nearest' })
                    }}
                  >
                    <time dateTime={d}>
                      {weekday(d)} {Number(d.slice(-2))}
                    </time>
                    <span className="grow">
                      {rows[0].title}
                      <small>{rows[0].subtitle}</small>
                    </span>
                    {rows.length > 1 && <small>+{rows.length - 1}</small>}
                    <Icon name="ChevronRight" size={15} />
                  </button>
                )
              })}
            </section>
          )}
        </div>
        <aside className="sn-panel sn-support">
          <h2>Upcoming exams</h2>
          {!upcomingExams.length && <p>No exams scheduled across your classes.</p>}
          {upcomingExams.map(([id, e]) => (
            <a key={id} className="sc107-exam" href={examPath(id)}>
              <span className="grow">
                {e.course} · {e.title}
                <small>
                  {e.date === today
                    ? 'Today'
                    : shortDate(e.date, true) +
                      (e.date.slice(0, 4) !== today.slice(0, 4)
                        ? ', ' + e.date.slice(0, 4)
                        : '')}{' '}
                  · {e.time || 'Time not set'}
                </small>
              </span>
              <Icon name="ChevronRight" size={15} />
            </a>
          ))}
          <a href={hub + '/exams/' + active}>
            <Icon name="CalendarDays" size={16} />
            All class exams
          </a>
          <a href={weekUrl + '/' + active}>
            <Icon name="Brush" size={16} />
            SIN 123 calendar
          </a>
        </aside>
      </div>
    </div>
  )
}
