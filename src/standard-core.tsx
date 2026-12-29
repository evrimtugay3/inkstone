import React from 'react'
import { Icon } from './components'
import { Back, commit, exams, examPath } from './class-core'
import { day, state } from '../public/study.js'
import { toast } from '../public/ui.js'
import { type StandardBook, type PracticeScope } from '../public/classes.js'
import { modeNames, priority } from '../public/sin-study.js'
import {
  path107,
  lessons,
  page107,
  scope107,
  label107,
  material107,
  lessonLabel,
  lessonAt,
  weeks107,
  steps107,
} from '../public/sin107.js'
import { seedForRound } from './sin-core'

export const get107 = (): StandardBook => state.courseBooks?.sin107 ?? {}
export const change107 = (patch: Partial<StandardBook>) =>
  commit({
    courseBooks: { ...state.courseBooks, sin107: { ...get107(), ...patch } },
  })
export function toggle107(id: string) {
  const tasks = { ...get107().tasks }
  if (tasks[id]) delete tasks[id]
  else tasks[id] = true
  return change107({ tasks })
}
export const keys107 = lessons.map((u) => u.key)
export const progress107 = (key: number) =>
  steps107(lessons[key - 1]).filter((t) => get107().tasks?.[t.id]).length
export function resume107(level: number) {
  const book = get107()
  return lessons[
    (level - 1) * 15 + (book.selected?.[level] || lessonAt(level, book.pages?.[level])?.id || 1) - 1
  ]
}
export function due107(ids: number[] = keys107) {
  const book = get107(),
    today = day()
  return priority(material107(ids), book, today).filter(
    (c) => !!book.review?.[c] && book.review[c].due <= today,
  )
}
export function return107(s: PracticeScope) {
  if (s.exam && exams()[s.exam]?.course === 'SIN 107' && exams()[s.exam].units?.length)
    return examPath(s.exam)
  if (s.mode === 'workbook') return path107 + '/workbook/' + s.units[0]
  return path107 + (s.mode === 'review' ? '/review' : '/prep')
}
export function practice107(
  mode: PracticeScope['mode'],
  units: number[],
  chars: string[],
  exam?: string,
  seed = seedForRound(),
) {
  const old = get107().session
  if (!chars.length) return toast('No questions available in this selection.')
  if (
    old?.answers.length &&
    !confirm('Replace your unfinished SIN 107 round? Completed rounds will stay saved.')
  )
    return
  if (
    change107({
      session: {
        mode,
        units,
        chars: chars.join(''),
        seed,
        answers: [],
        ...(exam ? { exam } : {}),
      },
    })
  )
    location.hash = path107 + '/session'
}
export function Resume107() {
  const s = get107().session
  return s ? (
    <div className="sn-resume">
      <a className="grow" href={path107 + '/session'}>
        <Icon name="History" />
        <span>
          <strong>Resume {modeNames[s.mode].toLowerCase()}</strong>
          <small>
            {scope107(s.units)} · {s.answers.length} of {s.chars.length} answered
          </small>
        </span>
        <Icon name="ArrowRight" size={16} />
      </a>
      <button
        className="icon"
        aria-label="Discard SIN 107 round"
        onClick={() => {
          if (confirm('Discard this unfinished round?')) change107({ session: undefined })
        }}
      >
        <Icon name="X" size={16} />
      </button>
    </div>
  ) : null
}
export function Tabs107({ active }: { active: string }) {
  return (
    <>
      <div className="sn-links">
        <Back />
        <div role="navigation" aria-label="SIN 107 tools" className="sn-tabs">
          {[
            ['', 'Books', 'BookOpen'],
            ['calendar', 'Calendar', 'CalendarDays'],
            ['workbook', 'Workbook', 'PenLine'],
            ['prep', 'Exam prep', 'GraduationCap'],
            ['review', 'Review', 'Repeat2'],
          ].map(([slug, title, icon]) => (
            <a
              key={slug}
              href={path107 + (slug ? '/' + slug : '')}
              aria-current={slug === active ? 'page' : undefined}
            >
              <Icon name={icon} size={16} />
              {title}
            </a>
          ))}
        </div>
      </div>
      <Resume107 />
    </>
  )
}
export function Saved107({ level, jump }: { level: number; jump?: (p: number) => void }) {
  const list = Object.entries(get107().bookmarks ?? {})
    .filter(([id]) => id.startsWith(level + '-'))
    .sort(([a], [b]) => +a.slice(2) - +b.slice(2))
  return !list.length ? (
    <p className="tb-empty">Bookmark a page in HSK {level} to find it here.</p>
  ) : (
    <div className="tb-saved">
      {list.map(([id, note]) => {
        const page = Number(id.slice(2))
        return (
          <a
            key={id}
            href={page107(level, page)}
            onClick={(e) => {
              if (jump) {
                e.preventDefault()
                jump(page)
              }
            }}
          >
            <Icon name="Bookmark" size={16} />
            <span className="grow">
              <strong>{label107(level, page)}</strong>
              {note && <small>{note}</small>}
            </span>
            <small>{page}</small>
          </a>
        )
      })}
    </div>
  )
}
export function StandardLink({ compact = false }: { compact?: boolean }) {
  const book = get107(),
    level = book.volume || 1,
    p = book.pages?.[level],
    due = due107().length
  const link = (
    <a href={path107} className="tb-link st-link">
      <span className="st-pair" aria-hidden="true">
        <i>2</i>
        <i>1</i>
      </span>
      <span className="grow">
        <small>SIN 107 · Chinese syntax</small>
        <strong>HSK Standard Course</strong>
        <small>{p ? 'HSK ' + level + ' · PDF ' + p : '2 books · 30 lessons'}</small>
      </span>
      <Icon name="ChevronRight" size={17} />
    </a>
  )
  if (compact) return link
  return (
    <div className="sn-card">
      {link}
      <div className="sn-links-card">
        <div>
          <a href={path107 + '/calendar'}>
            <Icon name="CalendarDays" size={15} />
            Calendar
          </a>
          <a href={path107 + (due ? '/review' : '/prep')}>
            <Icon name={due ? 'Repeat2' : 'GraduationCap'} size={16} />
            {due ? 'Review · ' + due : 'Exam prep'}
          </a>
        </div>
      </div>
    </div>
  )
}
export function Reminder107() {
  const book = get107(),
    due = due107().length,
    today = day()
  const tasks = weeks107(book)
    .flatMap((w) => w.tasks)
    .filter((t) => t.date && t.date <= today && !book.tasks?.[t.id])
  const t = tasks.find((t) => t.date === today) ?? tasks[0],
    s = book.session
  if (!s && !due && !t) return null
  return (
    <a
      className="cl-reminder"
      href={path107 + (s ? '/session' : due ? '/review' : '/' + t.lesson.key)}
    >
      <Icon name="BookOpenText" />
      <span className="grow">
        <strong>
          SIN 107 ·{' '}
          {s ? 'Resume ' + modeNames[s.mode].toLowerCase() : due ? 'Smart review' : t.name}
        </strong>
        <small>
          {s
            ? scope107(s.units)
            : due
              ? due + ' due today'
              : lessonLabel(t.lesson.key) + ' · ' + t.lesson.title}
        </small>
      </span>
      <Icon name="ArrowRight" size={16} />
    </a>
  )
}
