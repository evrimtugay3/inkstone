import React, { useState } from 'react'
import { Icon } from './components'
import { picker } from '../public/flash.js'
import { start } from '../public/sessions.js'
import { cards } from '../public/app.js'
import { day, state } from '../public/study.js'
import { examKinds } from '../public/classes.js'
import { examPlan } from '../public/class-plan.js'
import { toast } from '../public/ui.js'
import {
  Back,
  CourseField,
  DeleteRow,
  hub,
  folderPath,
  examPath,
  exams,
  folders,
  upcoming,
  listFor,
  wordCount,
  commit,
  type Exam,
} from './class-core'

const asDate = (s: string) => new Date(s + 'T12:00:00')
const when = (s: string, year = false) =>
  asDate(s).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: year ? 'numeric' : undefined,
  })
const left = (n: number) =>
  n < 0 ? 'Past exam' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days'
const examLink = hub + '/add-exam'

export function ClassReminder() {
  const today = day()
  const next = upcoming(today)[0]
  if (!next) return null
  const [id, e] = next
  const { daysLeft, days } = examPlan(e, folders(), state, today)
  if (daysLeft > 13) return null
  const task = days.find((d) => d.date === today)
  return (
    <a href={examPath(id)} className="cl-reminder">
      <Icon name="CalendarDays" />
      <span className="grow">
        <strong>
          {e.title} · {left(daysLeft)}
        </strong>
        <small>
          {e.course} · {task?.title}
          {task?.keys.length ? ' · ' + wordCount(task.keys.length) : ''}
        </small>
      </span>
      <span className="text">Exam plan</span>
      <Icon name="ArrowRight" size={16} />
    </a>
  )
}

function ExamRow({ id, e }: { id: string; e: Exam }) {
  const d = asDate(e.date)
  return (
    <a className="cl-event" href={examPath(id)}>
      <span className="cl-date">
        {d.toLocaleDateString('en-US', { month: 'short' })}
        <b>{d.getDate()}</b>
      </span>
      <span className="grow">
        <strong>{e.title}</strong>
        <small>
          {e.course} · {e.date === day() ? 'Today' : e.kind}
          {d.getFullYear() !== new Date().getFullYear() ? ' · ' + d.getFullYear() : ''}
        </small>
      </span>
      <Icon name="ChevronRight" size={16} />
    </a>
  )
}

export function Calendar() {
  const today = day()
  const list = upcoming(today)
  const past = Object.entries(exams())
    .filter(([, e]) => e.date < today)
    .sort((a, b) => b[1].date.localeCompare(a[1].date))
  const [view, setView] = useState(() => asDate(list[0]?.[1].date || today))
  const y = view.getFullYear(),
    m = view.getMonth()
  const shift = (n: number) => setView(new Date(y, m + n, 1, 12))
  const label = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  return (
    <aside className="cl-calendar cl-card">
      <div className="split">
        <h2>Exams</h2>
        <a className="text" href={examLink}>
          <Icon name="Plus" size={17} />
          Add exam
        </a>
      </div>
      <div className="cl-month split">
        <strong aria-live="polite">{label}</strong>
        <div className="flex">
          <button className="icon" aria-label="Previous month" onClick={() => shift(-1)}>
            <Icon name="ChevronLeft" size={17} />
          </button>
          <button className="icon" aria-label="Next month" onClick={() => shift(1)}>
            <Icon name="ChevronRight" size={17} />
          </button>
        </div>
      </div>
      <div className="cl-calendar-grid">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={-i - 1} />
        ))}
        {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
          const date = day(new Date(y, m, i + 1, 12))
          const events = [...list, ...past].filter(([, e]) => e.date === date)
          if (date < today && !events.length)
            return (
              <span key={date} className="cl-past">
                {i + 1}
              </span>
            )
          const name = when(date, true)
          return (
            <a
              key={date}
              aria-current={date === today ? 'date' : undefined}
              className={events.length ? 'cl-mark' : ''}
              title={name + ' · ' + (events.map(([, e]) => e.title).join(', ') || 'Add exam')}
              aria-label={
                (events.length ? 'View ' + events[0][1].title + ' on ' : 'Add exam on ') + name
              }
              href={events.length ? examPath(events[0][0]) : examLink + '/' + date}
            >
              {i + 1}
            </a>
          )
        })}
      </div>
      <div className="cl-calendar-foot">
        {list.length ? (
          <>
            <span className="eyebrow">Upcoming</span>
            {list.map(([id, e]) => (
              <ExamRow id={id} e={e} key={id} />
            ))}
          </>
        ) : (
          <p>Pick a date to plan for a quiz, midterm or final.</p>
        )}
        {past.length > 0 && (
          <details>
            <summary>Past exams · {past.length}</summary>
            {past.map(([id, e]) => (
              <ExamRow id={id} e={e} key={id} />
            ))}
          </details>
        )}
      </div>
    </aside>
  )
}
export function ExamEditor({
  id = '',
  date = '',
  folderId = '',
}: {
  id?: string
  date?: string
  folderId?: string
}) {
  const [initial] = useState(() => exams()[id])
  const source = Object.hasOwn(folders(), folderId) ? folders()[folderId] : undefined
  const today = day()
  const [course, setCourse] = useState(
    initial?.course || source?.course || Object.values(folders())[0]?.course || 'SIN 107',
  )
  const [custom, setCustom] = useState(false)
  const [selected, select] = useState<string[]>(initial?.folders ?? (source ? [folderId] : []))
  const groups = Object.entries(folders())
    .filter(([, f]) => f.course === course.trim())
    .sort((a, b) => Number(a[1].week) - Number(b[1].week))
  const [kind, setKind] = useState(initial?.kind || 'Quiz')
  const chosen = groups.filter(([k]) => selected.includes(k))
  const size = new Set((chosen.length ? chosen : groups).flatMap(([, f]) => f.words)).size
  const back = initial ? examPath(id) : source ? folderPath(folderId) : hub
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const form = new FormData(ev.currentTarget)
    if (!course.trim()) return toast('Enter a course name.')
    if (JSON.stringify(initial) !== JSON.stringify(exams()[id]))
      return toast('This exam has changed. Reopen it to edit.')
    const title = String(form.get('title')).trim() || course.trim() + ' ' + kind.toLowerCase()
    const to = String(form.get('date'))
    const key = id || crypto.randomUUID()
    const entry: Exam = {
      course: course.trim(),
      title,
      kind,
      date: to,
      start: initial && initial.start <= to ? initial.start : today,
      folders: chosen.map(([k]) => k),
    }
    if (commit({ classExams: { ...exams(), [key]: entry } })) location.hash = examPath(key)
  }
  function remove() {
    if (JSON.stringify(initial) !== JSON.stringify(exams()[id]))
      return toast('This exam changed. Reopen it before deleting.')
    const next = { ...exams() }
    delete next[id]
    if (commit({ classExams: next })) location.hash = hub
  }
  return (
    <div className="cl-page cl-editor">
      <Back to={back} label={initial ? 'Exam plan' : source ? 'Folder' : 'My classes'} />
      <h1>{initial ? 'Edit exam' : 'Add exam'}</h1>
      <form className="cl-form cl-card" onSubmit={submit}>
        <div className="cl-fields">
          <CourseField
            course={course}
            setCourse={(v) => {
              setCourse(v)
              select([])
            }}
            custom={custom}
            setCustom={setCustom}
          />
          <label>
            Exam type
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {examKinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Exam name
            <input
              name="title"
              maxLength={100}
              defaultValue={initial?.title}
              placeholder={course + ' ' + kind.toLowerCase()}
            />
          </label>
          <label>
            Exam date
            <input
              required
              type="date"
              name="date"
              lang="en"
              defaultValue={initial?.date || date}
              min={initial && initial.date < today ? initial.date : today}
              max="9999-12-31"
            />
          </label>
        </div>
        <fieldset className="cl-scope">
          <legend>What to study</legend>
          {groups.length ? (
            <>
              <p>
                {chosen.length ? chosen.length + ' selected' : 'All weeks in this course'} ·{' '}
                {wordCount(size)}.{' '}
                {chosen.length
                  ? 'Clear your selection to include every week.'
                  : 'Select folders to narrow the plan.'}
              </p>
              {groups.map(([key, f]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={selected.includes(key)}
                    onChange={(e) =>
                      select(
                        e.target.checked ? [...selected, key] : selected.filter((k) => k !== key),
                      )
                    }
                  />
                  <span className="grow">
                    Week {f.week} · {f.title}
                  </span>
                  <small>{wordCount(f.words.length)}</small>
                </label>
              ))}
            </>
          ) : (
            <p>New folders for this course will appear in your plan automatically.</p>
          )}
        </fieldset>
        <p>
          Get up to 14 days of practice, ending on the exam date. Your daily study session stays
          separate.
        </p>
        <div className="cl-cta">
          <a className="secondary" href={back}>
            Cancel
          </a>
          <button className="primary">
            {initial ? 'Save changes' : 'Create plan'}
            <Icon name="ArrowRight" size={17} />
          </button>
        </div>
      </form>
      {initial && (
        <DeleteRow
          name="exam"
          text="This removes the date and plan. Your folders and practice history stay in the notebook."
          onDelete={remove}
        />
      )}
    </div>
  )
}

export function ExamDetail({ id }: { id: string }) {
  const exam = exams()[id]
  const today = day()
  const plan = examPlan(exam, folders(), state, today)
  const [focus, focusOn] = useState(today)
  const task =
    plan.days.find((d) => d.date === focus) ??
    (plan.daysLeft < 0 ? plan.days.at(-1)! : plan.days[0])
  const words = listFor(task.keys)
  const scope = Object.entries(folders()).filter(
    ([k, f]) => f.course === exam.course && (!exam.folders.length || exam.folders.includes(k)),
  )
  return (
    <div className="cl-page">
      <Back />
      <div className="cl-head split">
        <div className="grow">
          <div className="eyebrow">
            {exam.course} · {exam.kind}
          </div>
          <h1>{exam.title}</h1>
          <p>
            {when(exam.date, true)} · {left(plan.daysLeft)} · {wordCount(plan.keys.length)}
          </p>
        </div>
        <a className="secondary" href={examPath(id) + '/edit'}>
          <Icon name="Pencil" size={16} />
          Edit exam
        </a>
      </div>
      <div className="cl-plan">
        <section className="cl-plan-task cl-card">
          <div className="eyebrow">
            {task.date === today ? 'Today' : when(task.date, true)} · {wordCount(words.length)}
          </div>
          <h2>{task.title}</h2>
          <p>{task.description}</p>
          {words.length > 0 && (
            <>
              <div className="cl-chips">
                {words.slice(0, 14).map((w, i) => (
                  <button
                    key={i}
                    lang="zh-Hans"
                    className="zh"
                    data-action={'details:' + encodeURIComponent(task.keys[i])}
                  >
                    {w.hanzi}
                  </button>
                ))}
                {words.length > 14 && <small>+{words.length - 14} more</small>}
              </div>
              <button
                className="primary"
                onClick={() =>
                  picker(start, words, { direction: task.direction, examSession: true })
                }
              >
                Practice these words
                <Icon name="ArrowRight" size={17} />
              </button>
            </>
          )}
          {!words.length && (
            <a
              className="primary"
              href={scope.length ? folderPath(scope[0][0]) + '/notes' : hub + '/new/for/' + id}
            >
              {scope.length ? 'Open class notes' : 'Create a folder'}
              <Icon name="ArrowRight" size={17} />
            </a>
          )}
          {task.studied > 0 && (
            <p className="cl-actual">
              <Icon name="CircleCheck" size={15} />
              {wordCount(task.studied)} practiced across this exam’s folders on {when(task.date)}.
            </p>
          )}
        </section>
        <section className="cl-timeline cl-card">
          <div className="split">
            <h2>Study plan</h2>
            <small>
              {plan.days.length} {plan.days.length === 1 ? 'day' : 'days'}
            </small>
          </div>
          {plan.days[0].date > today && (
            <p>Starts {when(plan.days[0].date)}. Preview any day to practice early.</p>
          )}
          {plan.days.map((d) => (
            <button
              key={d.date}
              aria-pressed={d === task}
              onClick={() => {
                focusOn(d.date)
                const panel = document.querySelector('.cl-plan-task')
                if (panel && panel.getBoundingClientRect().top < 0)
                  panel.scrollIntoView({ block: 'start' })
              }}
            >
              <span>{d.date === today ? 'Today' : when(d.date)}</span>
              <strong className="grow">{d.title}</strong>
              <small>{d.keys.length ? wordCount(d.keys.length) : 'Notes'}</small>
              <Icon name="ChevronRight" size={15} />
            </button>
          ))}
          <p>
            Missed words and due reviews come first. Practice counts use recent flashcard and
            dictation attempts in these folders.
          </p>
        </section>
        <section className="cl-sources cl-card">
          <h2>Study material</h2>
          {scope.map(([key, f]) => (
            <a key={key} href={folderPath(key)} className="cl-source">
              <Icon name="BookOpen" size={17} />
              <span className="grow">
                Week {f.week} · {f.title}
              </span>
              <Icon name="ChevronRight" size={16} />
            </a>
          ))}
          {!scope.length ? (
            <p>Create a weekly folder for {exam.course} to include your vocabulary and notes.</p>
          ) : (
            plan.keys.length > 0 && (
              <button className="text" onClick={() => cards(listFor(plan.keys))}>
                Review all {wordCount(plan.keys.length)} <Icon name="ArrowRight" size={16} />
              </button>
            )
          )}
        </section>
      </div>
    </div>
  )
}
