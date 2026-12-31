import React, { useState } from 'react'
import { Icon } from './components'
import { picker } from '../public/flash.js'
import { start } from '../public/sessions.js'
import { cards } from '../public/app.js'
import { day, state } from '../public/study.js'
import { compareExams, examKinds } from '../public/classes.js'
import { ExamPrep } from './sin-prep'
import { Prep107 } from './standard-prep'
import { examPlan } from '../public/class-plan.js'
import { lessonLabel, lessons, path107, scope107 } from '../public/sin107.js'
import { units as writingUnits } from '../public/sin123.js'
import { bookPath, bookTitle } from '../public/textbook.js'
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

const agenda = hub + '/exams'
const onDate = (date: string) => agenda + '/' + date
const dateText = (e: Exam) => when(e.date, true) + (e.time ? ' · ' + e.time : '')
type Pair = [string, Exam]
const sorted = () => Object.entries(exams()).sort((a, b) => compareExams(a[1], b[1]))
const countText = (n: number) => n + (n === 1 ? ' exam' : ' exams')
const schedule = (e: Exam) => e.time || 'Time not set'
const allWritingIds = writingUnits.map((unit) => unit.id)
const finalWritingIds = allWritingIds.filter((id) => id <= 13)
function scopeLabel(ids: number[], course = 'SIN 123') {
  if (course === 'SIN 107') return scope107(ids)
  if (!ids.length) return 'No units selected'
  if (ids.length === 1) return 'Unit ' + ids[0]
  return ids.at(-1)! - ids[0] + 1 === ids.length
    ? 'Units ' + ids[0] + '–' + ids.at(-1)
    : ids.length + ' units'
}
const displayDay = (date: string, today: string) =>
  (date === today ? 'Today' : asDate(date).toLocaleDateString('en-US', { weekday: 'short' })) +
  ' · ' +
  when(date, date.slice(0, 4) !== today.slice(0, 4))

export function ClassReminder({ featuredId }: { featuredId?: string }) {
  const today = day()
  const time = new Date().toTimeString().slice(0, 5)
  const due = upcoming(today).filter(([, e]) => e.date !== today || !e.time || e.time > time)
  const date = due[0]?.[1].date
  if (!date || Date.parse(date) - Date.parse(today) > 13 * 86400000) return null
  const next = due.filter(([id, e]) => id !== featuredId && e.date === date)
  if (!next.length) return null
  return (
    <section aria-label="Upcoming class exams" className="cx-today">
      {next.map(([id, e]) => {
        const { daysLeft, days } = examPlan(e, folders(), state, today)
        const task = days.find((d) => d.date === today)
        return (
          <a key={id} href={examPath(id)} className="cl-reminder">
            <Icon name="CalendarDays" />
            <span className="grow">
              <strong>
                {e.title} · {left(daysLeft)}
                {e.time && ' · ' + e.time}
              </strong>
              <small>
                {(e.units
                  ? [e.course, scopeLabel(e.units, e.course)]
                  : [e.course, task?.title, task?.keys.length ? wordCount(task.keys.length) : '']
                )
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </span>
            <span className="text">Exam plan</span>
            <Icon name="ArrowRight" size={16} />
          </a>
        )
      })}
    </section>
  )
}

function ExamRow({ id, e, preview = false }: { id: string; e: Exam; preview?: boolean }) {
  return (
    <a className="cl-event" href={examPath(id)}>
      {preview ? (
        <span className="cl-date">
          {asDate(e.date).toLocaleDateString('en-US', { month: 'short' })}
          <b>{asDate(e.date).getDate()}</b>
        </span>
      ) : (
        <span className="cx-time" data-untimed={!e.time}>
          {schedule(e)}
        </span>
      )}
      <span className="grow">
        <strong>{e.title}</strong>
        <small>
          {[e.course, e.kind, e.units && scopeLabel(e.units, e.course), preview && e.time]
            .filter(Boolean)
            .join(' · ')}
        </small>
      </span>
      <Icon name="ChevronRight" size={16} />
    </a>
  )
}
export function ExamPreview() {
  const items = upcoming(day())
  return (
    <aside className="cl-card cx-preview">
      <div className="split">
        <h2>Next exams</h2>
        <a className="text" href={examLink}>
          <Icon name="Plus" size={16} />
          Add exam
        </a>
      </div>
      {items.length ? (
        items.slice(0, 3).map(([id, e]) => <ExamRow key={id} id={id} e={e} preview />)
      ) : (
        <p>Add an exam to plan your review by folder or textbook lesson.</p>
      )}
      <a className="text cx-view" href={agenda}>
        <Icon name="CalendarDays" size={16} />
        {items.length > 3 ? 'View all ' + countText(items.length) : 'Open calendar'}
        <Icon name="ChevronRight" size={16} />
      </a>
    </aside>
  )
}

export function Calendar({
  focusDate,
  setSelected,
}: {
  focusDate: string
  setSelected: (s: string) => void
}) {
  const today = day()
  const all = sorted()
  const upcomingRows = all.filter(([, e]) => e.date >= today)
  const past = all
    .filter(([, e]) => e.date < today)
    .sort((a, b) => b[1].date.localeCompare(a[1].date))
  const start =
    focusDate && /^\d{4}-\d\d-\d\d$/.test(focusDate) && day(asDate(focusDate)) === focusDate
      ? focusDate
      : ''
  const selected = start
  const [mode, setMode] = useState('Upcoming')
  const [view, setView] = useState(() => asDate(start || upcomingRows[0]?.[1].date || today))
  const y = view.getFullYear(),
    m = view.getMonth()
  const label = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  function show(date: string, filter = 'Upcoming') {
    setSelected(date)
    setMode(filter)
    const focus = date || (filter === 'Past' ? past : upcomingRows)[0]?.[1].date
    if (focus) setView(asDate(focus))
    history.replaceState(history.state, '', date ? onDate(date) : agenda)
    if (date && window.innerWidth <= 800)
      requestAnimationFrame(() => {
        const schedule = document.querySelector('.cx-agenda')
        if (schedule && schedule.getBoundingClientRect().top > window.innerHeight * 0.45)
          schedule.scrollIntoView({ block: 'start' })
      })
  }
  function shift(by: number) {
    show('', 'Month')
    setView(new Date(y, m + by, 1, 12))
  }
  const items = selected
    ? all.filter(([, e]) => e.date === selected)
    : mode === 'Month'
      ? all.filter(([, e]) => e.date.startsWith(day(view).slice(0, 7)))
      : mode === 'Past'
        ? past
        : upcomingRows
  const groups = new Map<string, Pair[]>()
  for (const pair of items) {
    const date = pair[1].date
    if (!groups.has(date)) groups.set(date, [])
    groups.get(date)!.push(pair)
  }
  return (
    <div className="cx-schedule">
      <section className="cl-calendar cl-card" aria-label="Exam calendar">
        <div className="cl-month split">
          <h2 aria-live="polite">{label}</h2>
          <div className="flex">
            <button
              className="icon"
              aria-label="Previous month"
              onClick={() => shift(-1)}
              disabled={y === 1000 && m === 0}
            >
              <Icon name="ChevronLeft" size={17} />
            </button>
            <button className="text" onClick={() => show(today)}>
              Today
            </button>
            <button
              className="icon"
              aria-label="Next month"
              onClick={() => shift(1)}
              disabled={y === 9999 && m === 11}
            >
              <Icon name="ChevronRight" size={17} />
            </button>
          </div>
        </div>
        <div className="cl-calendar-grid">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={i} />
          ))}
          {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
            const date = day(new Date(y, m, i + 1, 12))
            const events = all.filter(([, e]) => e.date === date)
            const marked = events.length > 0
            const name = when(date, true)
            return (
              <button
                key={date}
                type="button"
                data-date={date}
                aria-current={date === today ? 'date' : undefined}
                aria-pressed={date === selected}
                className={marked ? 'cl-mark' : date < today ? 'cl-past' : ''}
                title={
                  events.map(([, e]) => [e.time, e.title].filter(Boolean).join(' ')).join(' • ') ||
                  name
                }
                aria-label={name + ' · ' + countText(events.length)}
                onClick={() => show(date)}
              >
                {i + 1}
                {marked && (
                  <span aria-hidden="true">
                    {events.length === 1 ? '' : events.length > 9 ? '9+' : events.length}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <p className="cx-hint">Choose a day to see its exams or add another.</p>
      </section>
      <section className="cx-agenda cl-card" aria-label="Exam schedule">
        <div className="cx-agenda-top">
          <h2>{selected ? displayDay(selected, today) : mode === 'Month' ? label : 'Schedule'}</h2>
          {selected || mode === 'Month' ? (
            <button className="text" onClick={() => show('')}>
              All upcoming
            </button>
          ) : (
            <div className="cx-toggle">
              {['Upcoming', 'Past'].map((name) => (
                <button key={name} onClick={() => show('', name)} aria-pressed={mode === name}>
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div aria-live="polite">
          {!items.length && (
            <p className="cx-none">
              {selected
                ? 'No exams on this day.'
                : mode === 'Past'
                  ? 'No past exams.'
                  : mode === 'Month'
                    ? 'No exams in ' + label + '.'
                    : 'No upcoming exams.'}
            </p>
          )}
          {[...groups].map(([date, rows]) => (
            <div key={date} className="cx-day">
              <div className="cx-day-head">
                <strong>{selected ? countText(rows.length) : displayDay(date, today)}</strong>
                {date >= today && !selected && (
                  <a
                    href={examLink + '/' + date}
                    className="text"
                    aria-label={'Add exam on ' + when(date, true)}
                  >
                    <Icon name="Plus" size={15} />
                    Add
                  </a>
                )}
              </div>
              {rows.map(([id, e]) => (
                <ExamRow id={id} e={e} key={id} />
              ))}
            </div>
          ))}
        </div>
        {selected && selected >= today && (
          <a className="secondary cx-add" href={examLink + '/' + selected}>
            <Icon name="Plus" size={17} />
            Add exam on {when(selected)}
          </a>
        )}
      </section>
    </div>
  )
}
function TextbookScope({ ids, onSelect }: { ids: number[]; onSelect: (ids: number[]) => void }) {
  const isFinal =
    ids.length === finalWritingIds.length && ids.every((n, i) => n === finalWritingIds[i])
  const [expanded, expand] = useState(
    ids.length > 0 && !isFinal && ids.length < allWritingIds.length,
  )
  const count = writingUnits
    .filter((u) => ids.includes(u.id))
    .reduce((sum, u) => sum + u.chars.length, 0)
  return (
    <fieldset className="cl-scope sx-units">
      <legend>Textbook units</legend>
      <div className="sx-summary">
        <div>
          <strong>{bookTitle}</strong>
          <small role="status">
            {scopeLabel(ids)}
            {count > 0 && ' · ' + count + ' characters'}
          </small>
        </div>
        <button
          type="button"
          className="sx-expand"
          aria-controls="sx-unit-list"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          {expanded ? 'Hide units' : 'Choose units'}
          <Icon name="ChevronRight" size={16} />
        </button>
      </div>
      <div className="sx-options" role="group" aria-label="Textbook presets">
        <button type="button" aria-pressed={isFinal} onClick={() => onSelect(finalWritingIds)}>
          Final · 1–13
        </button>
        <button
          type="button"
          aria-pressed={ids.length === allWritingIds.length}
          onClick={() => onSelect(allWritingIds)}
        >
          All 15
        </button>
        <button type="button" aria-pressed={!ids.length} onClick={() => onSelect([])}>
          Folders only
        </button>
      </div>
      <div id="sx-unit-list" className="sx-list" hidden={!expanded}>
        {writingUnits.map((u) => (
          <label key={u.id}>
            <input
              type="checkbox"
              checked={ids.includes(u.id)}
              onChange={(e) =>
                onSelect(
                  e.target.checked
                    ? [...ids, u.id].sort((a, b) => a - b)
                    : ids.filter((n) => n !== u.id),
                )
              }
            />
            <span>
              Unit {u.id} · {u.title}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const standardBooks = [1, 2].map((level) => ({
  level,
  chapters: lessons.filter((lesson) => lesson.level === level),
}))

function StandardScope({ ids, onSelect }: { ids: number[]; onSelect: (ids: number[]) => void }) {
  const [expanded, expand] = useState<number>()
  function toggle(keys: number[], include: boolean) {
    const next = new Set(ids)
    for (const key of keys) {
      if (include) next.add(key)
      else next.delete(key)
    }
    onSelect([...next].sort((a, b) => a - b))
  }
  return (
    <fieldset className="cl-scope sx-units sx-standard">
      <legend>HSK Standard Course</legend>
      <div className="sx-summary">
        <div role="status">
          <strong>{ids.length ? scope107(ids) : 'Folders only'}</strong>
          <small>
            {ids.length
              ? ids.length + (ids.length === 1 ? ' lesson selected' : ' lessons selected')
              : 'Choose lessons from either book to add textbook practice.'}
          </small>
        </div>
        {ids.length > 0 && (
          <button
            type="button"
            className="text"
            aria-label="Clear all textbook lessons"
            onClick={() => onSelect([])}
          >
            Clear all
          </button>
        )}
      </div>
      {standardBooks.map(({ level, chapters }) => {
        const selected = chapters.filter((u) => ids.includes(u.key)).length
        const open = expanded === level
        const name = 'HSK ' + level
        const list = 'sx-lessons-' + level
        return (
          <div key={level} className="sx-level">
            <div className="sx-level-head">
              <label>
                <input
                  type="checkbox"
                  aria-label={'All ' + name + ' lessons'}
                  ref={(box) => {
                    if (box) box.indeterminate = selected > 0 && selected < chapters.length
                  }}
                  checked={selected === chapters.length}
                  onChange={(e) =>
                    toggle(
                      chapters.map((u) => u.key),
                      e.target.checked,
                    )
                  }
                />
                {name}
                <small>
                  {selected}/{chapters.length}
                </small>
              </label>
              <button
                type="button"
                className="sx-expand"
                aria-label={(open ? 'Hide lessons for ' : 'Choose lessons for ') + name}
                aria-controls={list}
                aria-expanded={open}
                onClick={() => expand(open ? undefined : level)}
              >
                {open ? 'Hide lessons' : 'Choose lessons'}
                <Icon name="ChevronRight" size={16} />
              </button>
            </div>
            <div
              id={list}
              className="sx-list"
              role="group"
              aria-label={name + ' lessons'}
              hidden={!open}
            >
              {chapters.map(({ key, title, id }) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    aria-label={lessonLabel(key) + ' · ' + title}
                    checked={ids.includes(key)}
                    onChange={(e) => toggle([key], e.target.checked)}
                  />
                  <small>{String(id).padStart(2, '0')}</small>
                  <span>{title}</span>
                </label>
              ))}
            </div>
          </div>
        )
      })}
    </fieldset>
  )
}

export function ExamEditor({
  id = '',
  date = '',
  folderId = '',
  finalPreset = false,
  syntaxPreset = false,
}: {
  id?: string
  date?: string
  folderId?: string
  finalPreset?: boolean
  syntaxPreset?: boolean
}) {
  const [initial] = useState(() => exams()[id])
  const source = Object.hasOwn(folders(), folderId) ? folders()[folderId] : undefined
  const today = day()
  const [course, setCourse] = useState(
    initial?.course ||
      (finalPreset
        ? 'SIN 123'
        : syntaxPreset
          ? 'SIN 107'
          : source?.course || Object.values(folders())[0]?.course || 'SIN 107'),
  )
  const [custom, setCustom] = useState(false)
  const [selected, select] = useState<string[]>(initial?.folders ?? (source ? [folderId] : []))
  const groups = Object.entries(folders())
    .filter(([, f]) => f.course === course.trim())
    .sort((a, b) => Number(a[1].week) - Number(b[1].week))
  const [kind, setKind] = useState(initial?.kind || (finalPreset ? 'Final' : 'Quiz'))
  // Preserve a manual scope (including folders only) across course and type changes.
  // A pre-existing SIN 123 exam without units stays folder-based when reopened.
  const [unitDraft, setUnitDraft] = useState<number[] | undefined>(
    initial?.course === 'SIN 123' ? (initial.units ?? []) : undefined,
  )
  // The same number means different things in each course. Keep both drafts independent.
  const [lessonDraft, setLessonDraft] = useState<number[]>(
    initial?.course === 'SIN 107' ? (initial.units ?? []) : [],
  )
  const writing = course.trim() === 'SIN 123'
  const syntax = course.trim() === 'SIN 107'
  const unitIds = writing
    ? (unitDraft ?? (kind === 'Final' ? finalWritingIds : []))
    : syntax
      ? lessonDraft
      : []
  const [titleDraft, setTitleDraft] = useState(initial?.title)
  const chosen = groups.filter(([k]) => selected.includes(k))
  const size = new Set((chosen.length ? chosen : groups).flatMap(([, f]) => f.words)).size
  const [examDate, setExamDate] = useState(initial?.date || date)
  const [time, setTime] = useState(initial?.time || '')
  const others = sorted().filter(([k, e]) => k !== id && e.date === examDate)
  const clash = !!time && others.some(([, e]) => e.time === time)
  const back = initial
    ? examPath(id)
    : finalPreset
      ? bookPath + '/final'
      : syntaxPreset
        ? path107 + '/prep'
        : source
          ? folderPath(folderId)
          : date
            ? onDate(date)
            : agenda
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
      ...(time ? { time } : {}),
      start: initial && initial.start <= to ? initial.start : today,
      folders: chosen.map(([k]) => k),
      ...(unitIds.length ? { units: unitIds } : {}),
    }
    if (commit({ classExams: { ...exams(), [key]: entry } })) location.hash = examPath(key)
  }
  function remove() {
    if (JSON.stringify(initial) !== JSON.stringify(exams()[id]))
      return toast('This exam changed. Reopen it before deleting.')
    const next = { ...exams() }
    delete next[id]
    if (commit({ classExams: next })) location.hash = agenda
  }
  return (
    <div className="cl-page cl-editor">
      <Back
        to={back}
        label={
          initial
            ? 'Exam plan'
            : finalPreset
              ? 'Final preparation'
              : syntaxPreset
                ? 'Exam preparation'
                : source
                  ? 'Folder'
                  : 'Exams'
        }
      />
      <h1>{initial ? 'Edit exam' : 'Add exam'}</h1>
      <form className="cl-form cl-card cx-form" onSubmit={submit}>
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
          <label className="cl-wide">
            Exam name <small>Optional</small>
            <input
              name="title"
              maxLength={100}
              value={
                titleDraft ?? (finalPreset && writing && kind === 'Final' ? 'SIN 123 Final' : '')
              }
              onChange={(e) => setTitleDraft(e.target.value)}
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
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              min={initial && initial.date < today ? initial.date : today}
              max="9999-12-31"
            />
          </label>
          <label>
            Start time <small>Optional</small>
            <input
              name="time"
              type="time"
              step={60}
              lang="en-GB"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </label>
        </div>
        {others.length > 0 && (
          <div className="cx-also" role="status">
            <strong>
              {clash ? 'Another exam starts at this time' : 'Also on ' + when(examDate)}
            </strong>
            {others.map(([key, e]) => (
              <div key={key}>
                <span>{schedule(e)}</span>
                {e.title} · {e.course}
              </div>
            ))}
          </div>
        )}
        {writing && <TextbookScope ids={unitIds} onSelect={setUnitDraft} />}
        {syntax && <StandardScope ids={lessonDraft} onSelect={setLessonDraft} />}
        {(groups.length > 0 || !unitIds.length) && (
          <fieldset className="cl-scope">
            <legend>{unitIds.length ? 'Folder review' : 'What to study'}</legend>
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
        )}

        <div className="cl-cta">
          <a className="secondary" href={back}>
            Cancel
          </a>
          <button className="primary">
            {initial ? 'Save changes' : 'Save exam'}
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
      {exam.units?.length ? (
        <>
          {exam.course === 'SIN 107' ? (
            <Prep107 examId={id} />
          ) : (
            <ExamPrep id={id} date={location.hash.split('/')[4]} />
          )}
          {scope.length > 0 && (
            <details className="sn-folders">
              <summary>Additional folder materials · {scope.length}</summary>
              <p>These folders are separate from the selected textbook units.</p>
              {scope.map(([key, f]) => (
                <a href={folderPath(key)} className="cl-source" key={key}>
                  <Icon name="BookOpen" size={17} />
                  {f.title}
                  <Icon name="ChevronRight" size={16} />
                </a>
              ))}
            </details>
          )}
        </>
      ) : (
        <>
          <Back to={onDate(exam.date)} label="Exams" />
          <div className="cl-head split">
            <div className="grow">
              <div className="eyebrow">
                {exam.course} · {exam.kind}
              </div>
              <h1>{exam.title}</h1>
              <p>
                {dateText(exam)} · {left(plan.daysLeft)} · {wordCount(plan.keys.length)}
              </p>
            </div>
            <a className="secondary" href={examPath(id) + '/edit'}>
              <Icon name="Pencil" size={16} />
              Edit exam
            </a>
          </div>
          {exam.date >= today && (
            <div className="cx-follow">
              <a className="text" href={onDate(exam.date)}>
                <Icon name="CalendarDays" size={16} />
                {countText(sorted().filter(([, e]) => e.date === exam.date).length)} on{' '}
                {when(exam.date)}
              </a>
              <a className="text" href={examLink + '/' + exam.date}>
                <Icon name="Plus" size={16} />
                Add another exam
              </a>
            </div>
          )}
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
                  {wordCount(task.studied)} practiced across this exam’s folders on{' '}
                  {when(task.date)}.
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
                <p>
                  Create a weekly folder for {exam.course} to include your vocabulary and notes.
                </p>
              ) : (
                plan.keys.length > 0 && (
                  <button className="text" onClick={() => cards(listFor(plan.keys))}>
                    Review all {wordCount(plan.keys.length)} <Icon name="ArrowRight" size={16} />
                  </button>
                )
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
