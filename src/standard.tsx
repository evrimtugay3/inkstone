import React, { useEffect, useRef, useState } from 'react'
import { Icon } from './components'
import { day, deck, state } from '../public/study.js'
import { play } from '../public/audio.js'
import { toast } from '../public/ui.js'
import { prepareImport, type StandardBook } from '../public/classes.js'
import { wordKey } from '../public/levels.js'
import { syntaxKeys } from '../public/course-folders.js'
import { courseWordKey } from '../public/course-words.js'
import { normalize, plusDays } from '../public/textbook.js'
import {
  path107,
  lessons,
  related,
  bridge,
  lessonLabel,
  weeks107,
  page107,
  printed107,
  type Chapter,
} from '../public/sin107.js'
import {
  Tabs107,
  get107,
  change107,
  resume107,
  progress107,
  toggle107,
  Saved107,
} from './standard-core'
import { shortDate } from './sin-core'
import { Calendar107 } from './standard-calendar'
import { Prep107, Workbook107, Review107 } from './standard-prep'
import { folders, commit, folderPath } from './class-core'
import { OfflineBook } from './book-core'

const paces = [
  ['intensive', 'In order', '15 weeks', 'Finish HSK 1, then HSK 2. Two lessons per week.'],
  ['paired', 'By topic', '15 weeks', 'Pair one lesson from each book by language skill.'],
  ['steady', 'At a slower pace', '30 weeks', 'Study one lesson per week, starting with HSK 1.'],
] as const
function Plan() {
  const book = get107()
  const [start, setDate] = useState(book.start || day())
  const [pace, choose] = useState<StandardBook['pace']>(book.pace || 'intensive')
  const weeks = weeks107({ pace })
  function save(date?: string) {
    if (change107({ start: date, pace })) {
      toast(date ? 'Study plan saved.' : 'Study dates cleared.')
      location.hash = date ? path107 + '/calendar/' + date : path107
    }
  }
  return (
    <form
      className="sn-panel st-settings"
      onSubmit={(e) => {
        e.preventDefault()
        save(start)
      }}
    >
      <div className="eyebrow">SIN 107 · Both books</div>
      <h1>Study plan</h1>
      <p>
        Choose a pace and the first day of your first week. Changing the schedule keeps your
        progress.
      </p>
      <div className="st-paces">
        {paces.map(([id, title, time, info]) => (
          <button type="button" key={id} aria-pressed={pace === id} onClick={() => choose(id)}>
            <span className="eyebrow">{time}</span>
            <strong>{title}</strong>
            <small>{info}</small>
          </button>
        ))}
      </div>
      <label>
        Start date{' '}
        <input
          required
          type="date"
          min="1900-01-01"
          max="2099-12-31"
          value={start}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      {start && /^\d{4}-\d\d-\d\d$/.test(start) && (
        <p>
          {shortDate(start, true)} – {shortDate(plusDays(start, weeks.length * 7 - 1), true)} ·{' '}
          {weeks.length} weeks
        </p>
      )}
      <div className="sn-buttons">
        <button className="primary">Save plan</button>
        <a className="secondary" href={path107}>
          Cancel
        </a>
        {book.start && (
          <button className="text" type="button" onClick={() => save()}>
            Clear dates
          </button>
        )}
      </div>
    </form>
  )
}
function AddLesson({ u, week }: { u: Chapter; week: number }) {
  const unit = lessonLabel(u.key),
    book = 'HSK Standard Course ' + u.level
  const existing = Object.entries(folders()).find(
    ([, f]) => f.course === 'SIN 107' && f.unit === unit && f.book === book,
  )
  function add() {
    const id = crypto.randomUUID(),
      known = new Set<string>(deck().map(wordKey))
    const keys = syntaxKeys(u)
    const additions = u.words
      .filter((_, i) => !known.has(keys[i]))
      .map(([hanzi, pinyin, english]) => ({
        hanzi,
        pinyin,
        english,
        example: '',
        translation: '',
        note: 'SIN 107 · ' + unit + ' · PDF ' + u.start,
      }))
    const folder = {
      title: u.title,
      week: String(week),
      unit,
      course: 'SIN 107',
      book,
      words: [],
      notes: u.pattern + '\n' + u.aim,
    }
    if (
      commit(
        prepareImport(
          { ...state, classFolders: { ...folders(), [id]: folder } },
          id,
          keys,
          additions,
          known,
        ),
      )
    )
      toast(unit + ' added to My classes.')
  }
  return existing ? (
    <a className="text" href={folderPath(existing[0])}>
      Open class folder <Icon name="ArrowUpRight" size={15} />
    </a>
  ) : (
    <button className="text" onClick={add}>
      <Icon name="Plus" size={16} />
      Add to My classes
    </button>
  )
}
function Lesson({
  u,
  week,
  pick,
}: {
  u: Chapter
  week: ReturnType<typeof weeks107>[number]
  pick: (u: Chapter) => void
}) {
  const book = get107(),
    other = related(u)
  return (
    <div className="st-detail" data-level={u.level}>
      <section className="sn-panel st-focus">
        <div className="sn-topline">
          <div className="eyebrow">
            {lessonLabel(u.key)} · Week {week.week}
          </div>
          <a className="text" href={page107(u.level, u.start)}>
            PDF {u.start}–{u.end} <Icon name="ArrowUpRight" size={14} />
          </a>
        </div>
        <h2>{u.title}</h2>
        <div className="st-zh" lang="zh-Hans">
          {u.zh}
        </div>
        <p>{u.aim}</p>
        <a href={page107(u.level, u.notes)} className="st-pattern">
          <Icon name="Lightbulb" size={18} />
          <span className="grow">{u.pattern}</span>
          <Icon name="ChevronRight" size={15} />
        </a>
        <div className="st-checks">
          {week.tasks
            .filter((t) => t.lesson === u)
            .map((t) => {
              const done = !!book.tasks?.[t.id],
                work = t.id.endsWith('-review')
              return (
                <div key={t.id}>
                  <button
                    aria-label={'Complete ' + t.name}
                    aria-pressed={done}
                    onClick={() => toggle107(t.id)}
                  >
                    {done ? <Icon name="CircleCheck" size={20} /> : <span />}
                  </button>
                  <a href={work ? path107 + '/workbook/' + u.key : page107(u.level, t.page)}>
                    <span className="grow">
                      {t.name}
                      {t.date && <small>{shortDate(t.date, true)}</small>}
                    </span>
                    <small>{work ? 'Workbook' : 'PDF ' + t.page}</small>
                    <Icon name="ChevronRight" size={15} />
                  </a>
                </div>
              )
            })}
        </div>
        <div className="sn-buttons">
          <a className="primary" href={page107(u.level, u.start)}>
            <Icon name="BookOpen" size={17} />
            Read lesson
          </a>
          <a className="secondary" href={path107 + '/workbook/' + u.key}>
            Practice <Icon name="ArrowRight" size={16} />
          </a>
        </div>
      </section>
      <button className="st-bridge" data-level={other.level} onClick={() => pick(other)}>
        <i aria-hidden="true">{other.level}</i>
        <span className="grow">
          <span className="eyebrow">Related · {lessonLabel(other.key)}</span>
          <strong>{other.title}</strong>
          <small>{bridge(u)}</small>
        </span>
        <Icon name="ArrowRight" size={18} />
      </button>
      <div className="sd-lesson-tools">
        <a href={path107 + '/grammar/' + u.key}>
          <Icon name="BookOpenText" size={17} />
          Grammar
        </a>
        <a href={path107 + '/builder/' + u.key}>
          <Icon name="Rows3" size={17} />
          Build
        </a>
        <a href={path107 + '/translate/' + u.key}>
          <Icon name="Languages" size={17} />
          Translate
        </a>
      </div>
      <section className="sn-panel st-words">
        <div className="sn-topline">
          <h3>Key words · {u.words.length}</h3>
          <AddLesson u={u} week={week.week} />
        </div>
        {u.words.map(([zh, py, en]) => (
          <button key={zh} onClick={() => void play(courseWordKey(zh, py, en))}>
            <span lang="zh-Hans">{zh}</span>
            <span>{py}</span>
            <span>{en}</span>
            <Icon name="Volume2" size={16} />
          </button>
        ))}
      </section>
      <small className="st-source">
        HSK Standard Course {u.level} · Jiang Liping · BLCU Press · Printed pages{' '}
        {printed107(u.level, u.start)}–{printed107(u.level, u.end)}
      </small>
    </div>
  )
}
function Books107({ initial }: { initial?: string }) {
  const book = get107(),
    today = day()
  const weeks = weeks107(book)
  const [u, select] = useState(() => lessons[Number(initial) - 1] || resume107(book.volume || 1))
  const [q, search] = useState('')
  const [saved, show] = useState(false)
  const rail = useRef<HTMLDivElement>(null)
  const week = weeks.find((w) => w.lessons.includes(u))!
  const current = weeks.find((w) => w.start && w.start <= today && plusDays(w.start, 6) >= today)
  const order = weeks.flatMap((w) => w.lessons)
  const index = order.indexOf(u)
  const query = normalize(q)
  const visible = query
    ? weeks
        .map((w) => ({
          ...w,
          lessons: w.lessons.filter((l) =>
            normalize(
              [
                'week ' + w.week,
                lessonLabel(l.key),
                'Lesson ' + l.id,
                l.zh,
                l.title,
                l.aim,
                l.pattern,
                ...l.words.flat(),
              ].join(' '),
            ).includes(query),
          ),
        }))
        .filter((w) => w.lessons.length)
    : weeks
  useEffect(() => {
    const row = rail.current?.querySelector<HTMLElement>('[aria-current]')
    if (rail.current) rail.current.scrollTop = row && !q ? Math.max(0, row.offsetTop - 100) : 0
  }, [u, q, saved])
  function pick(l: Chapter, top = false) {
    if (
      !change107({
        volume: l.level,
        selected: { ...get107().selected, [l.level]: l.id },
      })
    )
      return
    select(l)
    search('')

    history.replaceState(history.state, '', path107 + '/' + l.key)
    if (top || innerWidth < 800)
      document.querySelector('.st-books')?.scrollIntoView({ block: 'start' })
  }
  return (
    <>
      <div className="sn-topline st-title st-main">
        <div>
          <div className="eyebrow">SIN 107 · Chinese syntax</div>
          <h1>HSK Standard Course</h1>
        </div>
        <a
          className="secondary"
          href={path107 + '/plan'}
          title={book.start ? 'Edit plan' : 'Set study dates'}
          aria-label={book.start ? 'Edit plan' : 'Set study dates'}
        >
          <Icon name="CalendarDays" size={16} />
          <span>{book.start ? 'Edit plan' : 'Set study dates'}</span>
        </a>
      </div>
      <div className="st-books">
        {[1, 2].map((level) => {
          const p = book.pages?.[level],
            l = u.level === level ? u : resume107(level)
          const total = lessons
            .filter((v) => v.level === level)
            .reduce((n, v) => n + progress107(v.key), 0)
          return (
            <section key={level} data-level={level} data-active={level === u.level}>
              <button aria-pressed={level === u.level} onClick={() => pick(l)}>
                <i aria-hidden="true">{level}</i>
                <span className="grow">
                  <strong>HSK {level}</strong>
                  <small>Lesson {l.id} of 15</small>
                  <progress max={60} value={total} aria-label={'HSK ' + level + ' progress'} />
                </span>
              </button>
              <a
                href={page107(level, p || l.start)}
                aria-label={(p ? 'Resume' : 'Read') + ' HSK ' + level}
              >
                <Icon name="BookOpen" size={16} />
                {p ? 'Resume' : 'Read'} · PDF {p || l.start}
                <Icon name="ArrowUpRight" size={14} />
              </a>
            </section>
          )
        })}
      </div>
      <div className="sn-topline st-menu">
        <div className="cl-tabs">
          <button aria-current={!saved ? 'page' : undefined} onClick={() => show(false)}>
            Study plan
          </button>
          <button aria-current={saved ? 'page' : undefined} onClick={() => show(true)}>
            Saved pages
          </button>
        </div>
        {!saved && (
          <a href={path107 + '/calendar' + (week.start ? '/' + week.start : '')} className="text">
            <Icon name="CalendarDays" size={16} />
            Calendar
          </a>
        )}
      </div>
      {saved ? (
        <section className="sn-panel">
          <h2>HSK {u.level} · Bookmarks</h2>
          <Saved107 level={u.level} />
        </section>
      ) : (
        <div className="st-layout">
          <div className="st-column">
            <section className="sn-panel st-rail">
              <div className="sn-topline">
                <h3>{weeks.length} weeks</h3>
                {current ? (
                  <button
                    className="text"
                    onClick={() =>
                      pick(
                        current.lessons.find((v) => progress107(v.key) < 4) || current.lessons[0],
                      )
                    }
                  >
                    This week
                  </button>
                ) : (
                  <a className="text" href={path107 + '/plan'}>
                    {paces.find(([id]) => id === (book.pace || 'intensive'))?.[1]}{' '}
                    <Icon name="SlidersHorizontal" size={14} />
                  </a>
                )}
              </div>
              <div className="st-pick">
                <button
                  className="icon"
                  aria-label="Previous lesson"
                  disabled={index === 0}
                  onClick={() => pick(order[index - 1])}
                >
                  <Icon name="ChevronLeft" />
                </button>
                <select
                  aria-label="Choose a lesson"
                  value={u.key}
                  onChange={(e) => pick(lessons[Number(e.target.value) - 1])}
                >
                  {weeks.map((w) => (
                    <optgroup key={w.week} label={'Week ' + w.week}>
                      {w.lessons.map((v) => (
                        <option value={v.key} key={v.key}>
                          {lessonLabel(v.key)} · {v.title}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <button
                  className="icon"
                  aria-label="Next lesson"
                  disabled={index === order.length - 1}
                  onClick={() => pick(order[index + 1])}
                >
                  <Icon name="ChevronRight" />
                </button>
              </div>
              <label className="st-search">
                <Icon name="Search" size={16} />
                <input
                  type="search"
                  value={q}
                  placeholder="Search both books"
                  aria-label="Search both books"
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="st-list" data-open={!!q.trim()} ref={rail}>
                {!visible.length && <p>No matching lessons.</p>}
                {visible.map((w) => (
                  <div key={w.week}>
                    <div className="st-week">
                      <span>Week {w.week}</span>
                      {w.start && (
                        <span>
                          {shortDate(w.start)} – {shortDate(plusDays(w.start, 6))}
                        </span>
                      )}
                    </div>
                    {w.lessons.map((v) => (
                      <button
                        key={v.key}
                        aria-current={v === u ? 'step' : undefined}
                        onClick={() => pick(v, true)}
                        data-level={v.level}
                      >
                        <span className="grow">
                          <small>{lessonLabel(v.key)}</small>
                          {v.title}
                        </span>
                        {progress107(v.key) === 4 ? (
                          <Icon name="CircleCheck" size={18} />
                        ) : (
                          <small>{progress107(v.key)}/4</small>
                        )}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </section>
            <div className="st-offline">
              <OfflineBook key={u.level} level={u.level} />
            </div>
          </div>
          <Lesson key={u.key} u={u} week={week} pick={(l) => pick(l, true)} />
        </div>
      )}
    </>
  )
}
export function Standard({ page, child }: { page?: string; child?: string }) {
  if (page === 'prep')
    return (
      <div className="cl-page">
        <Prep107 />
      </div>
    )
  const active = ['calendar', 'workbook', 'review'].includes(page || '') ? page! : ''
  return (
    <div className="cl-page sn-page st-page">
      <Tabs107 active={active} />
      {page === 'plan' ? (
        <Plan />
      ) : page === 'calendar' ? (
        <Calendar107 date={child} />
      ) : page === 'workbook' ? (
        <Workbook107 initial={child} />
      ) : page === 'review' ? (
        <Review107 />
      ) : (
        <Books107 initial={page} />
      )}
    </div>
  )
}
