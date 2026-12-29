import React, { useEffect, useState } from 'react'
import { Icon } from './components'
import { Back, examPath, exams, hub, upcoming } from './class-core'
import { ClothBook, getBook, toggleTask } from './book-core'
import { get107, resume107, toggle107 } from './standard-core'
import { shortDate } from './sin-core'
import { state, day } from '../public/study.js'
import {
  dashboard,
  masteryPath,
  masteryRows,
  studyAgenda,
  dailyStudy,
  mondayOf,
  type Event as Activity,
} from '../public/study-dashboard.js'
import { plusDays, bookPath, readPage, sectionAt, suggestedWeek } from '../public/textbook.js'
import { path107, lessonLabel, page107 } from '../public/sin107.js'
import { units } from '../public/sin123.js'
import { formatTimer, remainingSeconds, type TimedAttempt } from '../public/syntax-final.js'
import { scopeName } from '../public/sin-study.js'

function planFor(today: string) {
  const books = state.courseBooks ?? {}
  const events = studyAgenda(books, exams(), today)
  const rows = masteryRows(books, today)
  return { events, ...dailyStudy(books, today, events, rows) }
}
type DayPlan = ReturnType<typeof planFor>
const dateText = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })
const full = (s: string) => dateText(s, { weekday: 'long', month: 'long', day: 'numeric' })
const validDay = (s?: string): s is string =>
  !!s &&
  /^[1-9]\d{3}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s
function running(s: TimedAttempt) {
  const left = remainingSeconds(s)
  return left ? formatTimer(left) + ' left' : 'Time is up'
}
export function DashboardLink({ home = false }: { home?: boolean }) {
  const today = day(),
    { next, current } = planFor(today)
  const n = current.filter((e) => !e.done && e.kind !== 'exam').length
  const sim = get107().simulator
  return (
    <a href={dashboard} className={'sd-invite' + (home ? ' sd-home' : '')}>
      <span className="sd-invite-icon">
        <Icon name="CalendarDays" size={22} />
      </span>
      <span className="grow">
        <strong>Study dashboard</strong>
        <small>
          {next.course} · {next.title}
          {sim ? ' · Timed session' : ''}
        </small>
      </span>
      <span className="sd-invite-count">{n ? n + ' for today' : 'SIN 107 & 123'}</span>
      <Icon name="ArrowRight" size={18} />
    </a>
  )
}

function Spotlight({ item, today }: { item: Activity; today: string }) {
  const sim = get107().simulator
  const [, tick] = useState(0)
  useEffect(() => {
    if (!sim) return
    const timer = window.setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(timer)
  }, [sim])
  const overdue = item.date < today
  const expired = sim && !remainingSeconds(sim)
  const label = sim
    ? expired
      ? 'Time is up'
      : 'Exam in progress'
    : item.kind === 'session'
      ? 'Continue studying'
      : item.kind === 'prep'
        ? 'Exam preparation'
        : item.kind === 'review'
          ? 'Due today'
          : item.kind === 'repair'
            ? 'Try again'
            : overdue
              ? 'Catch up'
              : item.kind === 'suggestion'
                ? 'Suggested practice'
                : 'Next up'
  const action = sim
    ? expired
      ? 'Submit & see results'
      : 'Resume exam'
    : item.kind === 'session'
      ? 'Resume round'
      : item.kind === 'prep'
        ? 'Open exam plan'
        : item.kind === 'review'
          ? 'Open review'
          : item.kind === 'task'
            ? 'Open task'
            : 'Start practice'
  return (
    <section className="sd-focus">
      <div className="sd-art" aria-hidden="true" />
      <div className="sd-focus-body">
        <div className="sd-kicker">
          <span>{label}</span>
          <b>·</b>
          {item.course}
        </div>
        <h2>{item.title}</h2>
        <p>
          {item.detail}
          {overdue && ' · ' + shortDate(item.date)}
        </p>
        <div className="sd-act">
          <a href={item.href} className="primary">
            {action}
            <Icon name="ArrowRight" size={17} />
          </a>
          {sim && !expired && (
            <strong className="sd-time">
              <Icon name="Clock3" size={16} />
              {running(sim)}
            </strong>
          )}
        </div>
      </div>
    </section>
  )
}
const courseName = (item: Activity) =>
  item.course === 'SIN 107' ? 'syntax' : item.course === 'SIN 123' ? 'writing' : 'other'
function Task({ item, late = false }: { item: Activity; late?: boolean }) {
  const icon =
    item.kind === 'exam'
      ? 'GraduationCap'
      : item.kind === 'review' || item.kind === 'repair'
        ? 'Repeat2'
        : item.kind === 'prep'
          ? 'Layers'
          : item.kind === 'session'
            ? 'History'
            : item.kind === 'timer'
              ? 'Clock3'
              : 'BookOpen'
  return (
    <div className="sd-task" data-done={!!item.done} data-kind={item.kind}>
      {item.task ? (
        <button
          className="sd-check"
          aria-label={item.course + ' · ' + item.title}
          aria-pressed={!!item.done}
          onClick={() =>
            item.task && (item.course === 'SIN 107' ? toggle107 : toggleTask)(item.task)
          }
        >
          {item.done ? <Icon name="CircleCheck" size={21} /> : <i />}
        </button>
      ) : (
        <span className="sd-symbol">
          <Icon name={item.done ? 'CircleCheck' : icon} size={18} />
        </span>
      )}
      <a href={item.href}>
        <span className="grow">
          <small data-course={courseName(item)}>
            {item.course}
            {late && ' · ' + shortDate(item.date)}
            {item.kind === 'prep' ? ' · Exam prep' : item.kind === 'exam' ? ' · Exam' : ''}
          </small>
          <strong>{item.title}</strong>
          <small>{item.detail}</small>
        </span>
        <Icon name="ChevronRight" size={16} />
      </a>
    </div>
  )
}
function Week({ today, plan, initial }: { today: string; plan: DayPlan; initial?: string }) {
  const [date, select] = useState(validDay(initial) ? initial : today)
  const active = validDay(date) ? date : today
  const first = mondayOf(active)
  const dates = Array.from({ length: 7 }, (_, i) => plusDays(first, i))
  const last = dates[6]
  const daily = (s: string) =>
    s === today ? plan.current : plan.events.filter((e) => e.date === s)
  const rows = daily(active),
    tasks = rows.filter((r) => r.task)
  const done = tasks.filter((r) => r.done)
  const noStart = !get107().start && !getBook().start
  function pick(s: string) {
    if (!validDay(s)) return
    select(s)
    history.replaceState(history.state, '', dashboard + (s === today ? '' : '/' + s))
  }
  return (
    <section className="sd-panel sd-week">
      <div className="sd-between">
        <h2>Weekly plan</h2>
        <div className="sd-week-nav">
          <button
            aria-label="Previous week"
            className="icon"
            onClick={() => pick(plusDays(active, -7))}
          >
            <Icon name="ChevronLeft" size={17} />
          </button>
          <button className="text" onClick={() => pick(today)}>
            Today
          </button>
          <button className="icon" aria-label="Next week" onClick={() => pick(plusDays(active, 7))}>
            <Icon name="ChevronRight" size={17} />
          </button>
        </div>
      </div>
      <p className="sd-range">
        {shortDate(first)}
        {first.slice(0, 4) !== last.slice(0, 4) && ', ' + first.slice(0, 4)} – {shortDate(last)},{' '}
        {last.slice(0, 4)}
      </p>
      <div className="sd-strip" role="group" aria-label="Select a study day">
        {dates.map((s) => {
          const events = daily(s),
            labels = [...new Set(events.map((e) => (e.kind === 'exam' ? 'exam' : courseName(e))))]
          return (
            <button
              key={s}
              aria-label={full(s) + ' · ' + events.length + ' planned'}
              aria-pressed={active === s}
              aria-current={s === today ? 'date' : undefined}
              onClick={() => pick(s)}
            >
              <span>{dateText(s, { weekday: 'short' })}</span>
              <b>{Number(s.slice(-2))}</b>
              <span className="sd-dots">
                {labels.map((l) => (
                  <i data-course={l} key={l} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <div className="sd-between sd-day">
        <h3>{active === today ? 'Today' : full(active)}</h3>
        {tasks.length > 0 && (
          <small>
            {done.length} / {tasks.length} tasks done
          </small>
        )}
      </div>
      <div aria-live="polite">
        {rows.map((item, i) => (
          <Task key={item.href + i} item={item} />
        ))}
        {!rows.length && (
          <div className="sd-empty">
            <p>
              {active === today && noStart
                ? 'Choose a practice session or set study dates for your courses.'
                : 'No sessions planned for this day.'}
            </p>
            {active === today && (
              <div className="sd-options">
                {plan.suggestions.map((s) => (
                  <a key={s.course} href={s.href}>
                    <span data-course={courseName(s)}>{s.course}</span>
                    <strong>{s.title}</strong>
                    <small>{s.detail}</small>
                    <Icon name="ArrowRight" size={16} />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {active === today && !!plan.missed.length && (
        <details className="sd-catch">
          <summary>Earlier tasks · {plan.missed.length} unfinished</summary>
          {plan.missed.map((item) => (
            <Task key={item.course + item.task} item={item} late />
          ))}
        </details>
      )}
    </section>
  )
}

function CourseCard({ syntax }: { syntax: boolean }) {
  const standard = get107(),
    writing = getBook()
  const book = syntax ? standard : writing
  const u = resume107(standard.volume || 1)
  const unit = sectionAt(writing.page) || units[suggestedWeek(writing, day()) - 1]
  const page = syntax ? standard.pages?.[u.level] : writing.page
  const course = syntax ? 'SIN 107' : 'SIN 123'
  const href = syntax ? path107 : bookPath
  const count = Object.keys(book.tasks ?? {}).filter((t) => t !== '0-read').length
  const title = syntax ? 'Chinese syntax' : 'Chinese writing'
  const active = syntax ? lessonLabel(u.key) : 'Unit ' + unit.id
  return (
    <article className="sd-course">
      <a href={href} className="sd-course-title">
        {syntax ? (
          <span className="st-pair" aria-hidden="true">
            <i>2</i>
            <i>1</i>
          </span>
        ) : (
          <ClothBook />
        )}
        <span className="grow">
          <small data-course={syntax ? 'syntax' : 'writing'}>{course}</small>
          <strong>{title}</strong>
          <small>
            {active} · {syntax ? u.title : unit.title}
          </small>
        </span>
        <Icon name="ChevronRight" size={16} />
      </a>
      <div className="sd-meter">
        <progress max={syntax ? 120 : 60} value={count} aria-label={course + ' study tasks'} />
        <small>
          {count} / {syntax ? 120 : 60} tasks
        </small>
      </div>
      <div className="sd-course-tools">
        <a
          href={syntax ? page107(u.level, page || u.start) : readPage(page || unit.start, unit.id)}
        >
          <Icon name="BookOpen" size={15} />
          {page ? 'Resume PDF · ' + page : 'Read textbook'}
        </a>
        <a href={href + (book.start ? '/calendar' : syntax ? '/plan' : '/calendar/setup')}>
          <Icon name="CalendarDays" size={15} />
          {book.start ? 'Calendar' : 'Set dates'}
        </a>
      </div>
    </article>
  )
}
function Assessments({ today }: { today: string }) {
  const list = upcoming(today)
  return (
    <section className="sd-panel sd-exams">
      <div className="sd-between">
        <h2>Exams</h2>
        <a className="text" href={hub + '/add-exam'}>
          <Icon name="Plus" size={16} />
          Add exam
        </a>
      </div>
      {list.length ? (
        <>
          {list.slice(0, 3).map(([id, e]) => (
            <a className="sd-exam" key={id} href={examPath(id)}>
              <span className="sd-date">
                {dateText(e.date, { month: 'short' })}
                <b>{Number(e.date.slice(-2))}</b>
              </span>
              <span className="grow">
                <strong>{e.title}</strong>
                <small>
                  {e.course}
                  {e.time && ' · ' + e.time}
                  {e.date === today
                    ? ' · Today'
                    : e.date === plusDays(today, 1)
                      ? ' · Tomorrow'
                      : ''}
                </small>
                {e.units && (
                  <small>
                    {e.course === 'SIN 123'
                      ? scopeName(e.units)
                      : e.units.length + (e.units.length === 1 ? ' lesson' : ' lessons')}
                  </small>
                )}
              </span>
              <Icon name="ChevronRight" size={15} />
            </a>
          ))}
          {list.length > 3 && (
            <a href={hub + '/exams'} className="text">
              All exams · {list.length}
            </a>
          )}
        </>
      ) : (
        <p>No upcoming exams. Add a date and select lessons for a revision plan.</p>
      )}
    </section>
  )
}
export function SyntaxTools({ lesson }: { lesson?: number }) {
  const suffix = lesson ? '/' + lesson : ''
  return (
    <section className="sd-panel sd-tools">
      <div className="sd-between">
        <h2>Practice tools</h2>
        <small>SIN 107</small>
      </div>
      <div>
        {[
          ['builder', 'Rows3', 'Sentence builder'],
          ['translate', 'Languages', 'Translation practice'],
          ['grammar', 'BookOpenText', 'Grammar explorer'],
          ['simulator', 'Clock3', 'Final exam simulator'],
        ].map(([slug, icon, title]) => (
          <a key={slug} href={path107 + '/' + slug + (slug === 'simulator' ? '' : suffix)}>
            <Icon name={icon} size={18} />
            <span className="grow">{title}</span>
            <Icon name="ChevronRight" size={16} />
          </a>
        ))}
      </div>
    </section>
  )
}
export function StudyDashboard({ initial }: { initial?: string }) {
  const [today, reset] = useState(day())
  useEffect(() => {
    const check = () => reset(day())
    const timer = window.setInterval(check, 30000)
    window.addEventListener('focus', check)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [])
  const plan = planFor(today)
  return (
    <div className="cl-page sd-page">
      <div className="sd-between sd-back">
        <Back />
        <span>{full(today)}</span>
      </div>
      <div className="sd-between sd-title">
        <h1>Study dashboard</h1>
        <a className="secondary" href={masteryPath}>
          <Icon name="ChartNoAxesColumn" size={17} />
          Unit mastery
        </a>
      </div>
      <div className="sd-grid">
        <div className="sd-column">
          <Spotlight item={plan.next} today={today} />
          <Week key={today} plan={plan} today={today} initial={initial} />
          <SyntaxTools lesson={resume107(get107().volume || 1).key} />
        </div>
        <div className="sd-column">
          <section className="sd-panel sd-courses">
            <div className="sd-between">
              <h2>My courses</h2>
              <a className="text" href={hub + '/textbooks'}>
                Textbooks
                <Icon name="ArrowUpRight" size={15} />
              </a>
            </div>
            <CourseCard syntax />
            <CourseCard syntax={false} />
          </section>
          <Assessments today={today} />
        </div>
      </div>
    </div>
  )
}
