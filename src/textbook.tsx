import React, { useEffect, useRef, useState } from 'react'
import { Icon, type Word } from './components'
import { StudyLinks, Resume } from './sin-core'
import { workbookUrl } from '../public/sin-study.js'
import { folders, folderPath, commit } from './class-core'
import { ClothBook, getBook, changeBook, toggleTask, OfflineBook, PageSaves } from './book-core'
import { day, deck, state } from '../public/study.js'
import { cards } from '../public/app.js'
import { canWrite } from '../public/ink.js'
import { start } from '../public/sessions.js'
import { prepareImport } from '../public/classes.js'
import { wordKey } from '../public/levels.js'
import { writingKey } from '../public/course-folders.js'
import { toast } from '../public/ui.js'
import { units, characterIndex, type TextbookUnit } from '../public/sin123.js'
import {
  bookTitle,
  readPage,
  printed,
  pageName,
  unitUrl,
  unitLabel,
  currentWeek,
  doneCount,
  weekTasks,
  weekDate,
  suggestedWeek,
} from '../public/textbook.js'

const short = (s: string, weekday = false) =>
  new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    weekday: weekday ? 'short' : undefined,
  })
function dates(s: string, id: number) {
  return short(weekDate(s, id)) + ' – ' + short(weekDate(s, id, 6))
}

export function StudyDates({ close }: { close: () => void }) {
  const previous = getBook().start
  const [value, change] = useState(previous || day())
  const save = (start?: string) => {
    if (changeBook({ start })) close()
  }
  return (
    <form
      className="tb-dates"
      onSubmit={(e) => {
        e.preventDefault()
        save(value)
      }}
    >
      <label>
        First day of week 1
        <input
          name="start"
          type="date"
          value={value}
          min="1900-01-01"
          max="9998-12-31"
          required
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <div className="grow">
        <strong>One unit per week</strong>
        <p>
          {value &&
          value.length === 10 &&
          value.slice(0, 4) < '9999' &&
          Number.isFinite(Date.parse(value))
            ? 'Week 15 ends ' +
              new Date(weekDate(value, 15, 6) + 'T12:00:00Z').toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                timeZone: 'UTC',
              }) +
              '. '
            : ''}
          Four short sessions each week. Changing dates keeps your progress.
        </p>
      </div>
      <div className="flex flex-wrap">
        <button className="primary">Save dates</button>
        <button type="button" className="text" onClick={close}>
          Cancel
        </button>
        {previous && (
          <button className="text" type="button" onClick={() => save()}>
            Clear dates
          </button>
        )}
      </div>
    </form>
  )
}

function createWeek(u: TextbookUnit) {
  const id = crypto.randomUUID()
  const keys = [...u.chars].map(writingKey)
  const known = new Set<string>(deck().map(wordKey))
  const additions = keys
    .filter((c) => !known.has(c))
    .map((hanzi) => {
      const [pinyin, english, n] = characterIndex[hanzi]
      return {
        hanzi,
        pinyin,
        english,
        example: '',
        translation: '',
        note: 'SIN 123 · ' + unitLabel(u.id) + ' · PDF ' + n,
      }
    })
  const folder = {
    title: u.title,
    book: bookTitle,
    unit: unitLabel(u.id),
    week: String(u.id),
    course: 'SIN 123',
    words: [],
    notes: '',
  }
  const patch = prepareImport(
    { ...state, classFolders: { ...folders(), [id]: folder } },
    id,
    keys,
    additions,
    known,
  )
  if (commit(patch)) toast('Week ' + u.id + ' added to My classes.')
}
function Rehearsal({ u }: { u: TextbookUnit }) {
  const known = new Map<string, Word>(deck().map((w: Word) => [wordKey(w), w]))
  const letters = [...u.chars]
  const pool = letters.map((c) => known.get(writingKey(c))).filter((x): x is Word => !!x)
  const ink = letters.filter(canWrite)
  const existing = Object.entries(folders()).find(
    ([, f]) => f.course === 'SIN 123' && f.unit === unitLabel(u.id) && f.book === bookTitle,
  )
  const [open, expand] = useState(false)
  const [which, choose] = useState('')
  const shown = open ? letters : u.focus.map(([h]) => h)
  const c = shown.includes(which) ? which : shown[0]
  const [pinyin, meaning, p] = characterIndex[c]
  return (
    <section className="tb-practice">
      <div className="split">
        <h3>Character practice</h3>
        <button className="text" onClick={() => expand(!open)} aria-expanded={open}>
          {open ? 'Key six' : 'All ' + letters.length + ' characters'}
        </button>
      </div>
      <div className="tb-glyphs">
        {shown.map((ch) => (
          <button key={ch} onClick={() => choose(ch)} aria-pressed={ch === c} lang="zh-Hans">
            {ch}
          </button>
        ))}
      </div>
      <div className="tb-gloss">
        <strong>{pinyin}</strong>
        <span className="grow">{meaning}</span>
        <a className="text" href={readPage(p, u.id)}>
          PDF {p}
        </a>
        {canWrite(c) && (
          <button className="text" data-action={'char:' + c}>
            <Icon name="PenTool" size={16} /> Write {c}
          </button>
        )}
      </div>
      <a className="primary sn-workbook-open" href={workbookUrl + '/' + u.id}>
        <Icon name="PenLine" size={17} />
        Open unit workbook
        <Icon name="ArrowRight" size={16} />
      </a>
      <div className="tb-activities">
        <button className="secondary" onClick={() => cards(pool)} disabled={!pool.length}>
          <Icon name="Layers" size={17} />
          Flashcards · {pool.length}
        </button>
        <button
          className="secondary"
          onClick={() =>
            start(
              ink.map((h) => ['Writing', h]),
              'SIN 123 · ' + unitLabel(u.id),
            )
          }
          disabled={!ink.length}
        >
          <Icon name="Brush" size={17} />
          Hanzi writing · {ink.length}
        </button>
      </div>
      {existing ? (
        <a href={folderPath(existing[0])} className="text">
          Open week folder <Icon name="ArrowRight" size={16} />
        </a>
      ) : (
        <div className="tb-keep">
          <button className="text" onClick={() => createWeek(u)}>
            <Icon name="Plus" size={16} />
            Add week to My classes
          </button>
          <small>
            Creates a folder with {letters.length} characters.{' '}
            {pool.length === letters.length
              ? 'Reuses existing cards.'
              : letters.length - pool.length + ' new cards will be added.'}
          </small>
        </div>
      )}
    </section>
  )
}
function Lesson({ unit: u }: { unit: TextbookUnit }) {
  const book = getBook()
  const n = doneCount(u.id, book)
  return (
    <article className="tb-lesson">
      <div className="tb-intro">
        <div className="grow">
          <div className="eyebrow">
            Week {String(u.id).padStart(2, '0')} ·{' '}
            {book.start
              ? dates(book.start, u.id)
              : 'Pages ' + printed(u.start) + '–' + printed(u.end)}
          </div>
          <h2>{u.title}</h2>
          <p>{u.aim}</p>
        </div>
        <div className="tb-rads" lang="zh-Hans">
          {u.radicals.split(' ').map((r) => (
            <span key={r}>{r}</span>
          ))}
        </div>
      </div>
      <div className="tb-line">
        <h3>Study sessions</h3>
        <small>{n} of 4 complete</small>
      </div>
      <div className="tb-tasks">
        {weekTasks(u).map((step, i) => (
          <div className="tb-task" data-done={!!book.tasks?.[step.id]} key={step.id}>
            <button
              role="checkbox"
              aria-label={step.name + ' completed'}
              aria-checked={!!book.tasks?.[step.id]}
              onClick={() => toggleTask(step.id)}
            >
              <span>{book.tasks?.[step.id] && <Icon name="Check" size={15} />}</span>
            </button>
            <a href={readPage(step.page, u.id)}>
              <span className="grow">
                <strong>{step.name}</strong>
                <small>
                  {book.start
                    ? weekDate(book.start, u.id, step.offset) === day()
                      ? 'Today'
                      : short(weekDate(book.start, u.id, step.offset), true)
                    : 'Day ' + (step.offset + 1)}{' '}
                  · {i === 3 ? 'Answer key' : 'Book p. ' + printed(step.page)}
                </small>
              </span>
              <span className="tb-pdf">PDF {step.page}</span>
              <Icon name="ChevronRight" size={16} />
            </a>
          </div>
        ))}
      </div>
      {n === 4 && (
        <div className="tb-complete">
          <Icon name="CircleCheck" />
          Week complete{u.id < 15 ? <a href={unitUrl(u.id + 1)}>Next week →</a> : null}
        </div>
      )}
      <Rehearsal u={u} />
    </article>
  )
}

export function Textbook({ initial }: { initial: string }) {
  const book = getBook()
  const today = day()
  const current = currentWeek(book.start, today)
  const [id, select] = useState(() =>
    units.some((u) => u.id === +initial) ? +initial : suggestedWeek(book, today),
  )
  const [settings, setSettings] = useState(false)
  const [panel, show] = useState<'plan' | 'saved'>('plan')
  const list = useRef<HTMLDivElement>(null)
  const u = units[id - 1]
  const finished = units.filter((u) => doneCount(u.id, book) === 4).length
  const count = Object.keys(book.bookmarks ?? {}).length
  const progress = units.reduce((total, u) => total + doneCount(u.id, book), 0)
  function pick(n: number) {
    select(n)
    history.replaceState(history.state, '', unitUrl(n))
  }
  useEffect(() => {
    const node = list.current
    const active = node?.querySelector<HTMLElement>('[aria-current]')
    if (node && active) {
      const reveal = () => {
        const top = active.offsetTop
        if (
          node.clientHeight &&
          (top < node.scrollTop || top + active.offsetHeight > node.scrollTop + node.clientHeight)
        )
          node.scrollTop = top - node.clientHeight / 3
      }
      const observer = new ResizeObserver(reveal)
      observer.observe(node)
      reveal()
      return () => observer.disconnect()
    }
  }, [id, panel])
  return (
    <div className="cl-page tb-plan">
      <StudyLinks active="book" />
      <Resume />
      <section className="tb-hero">
        <ClothBook />
        <div className="tb-title">
          <div className="eyebrow">SIN 123 · Chinese writing</div>
          <h1>{bookTitle}</h1>
          <p>A Chinese Character Course Book (I)</p>
        </div>
        <div className="tb-resume">
          <a className="primary" href={readPage(book.page || 7)}>
            <Icon name="BookOpen" size={18} />
            {book.page ? 'Continue reading' : 'Read textbook'}
          </a>
          <small>
            {book.page ? pageName(book.page) + ' · PDF ' + book.page : '141 pages · 15 units'}
          </small>
        </div>
      </section>
      <div className="tb-menu">
        <div className="cl-tabs">
          <button aria-current={panel === 'plan' ? 'page' : undefined} onClick={() => show('plan')}>
            Study plan
          </button>
          <button
            aria-current={panel === 'saved' ? 'page' : undefined}
            onClick={() => show('saved')}
          >
            Bookmarks{count ? ' · ' + count : ''}
          </button>
        </div>
        {panel === 'plan' && (
          <button className="text" aria-expanded={settings} onClick={() => setSettings(!settings)}>
            <Icon name="CalendarDays" size={17} />
            {book.start ? 'Edit dates' : 'Set dates'}
          </button>
        )}
      </div>
      {panel === 'saved' ? (
        <div className="tb-bookmarks">
          <h2>Saved pages</h2>
          <PageSaves />
        </div>
      ) : (
        <>
          {settings && <StudyDates close={() => setSettings(false)} />}
          <div className="tb-layout">
            <aside className="tb-rail">
              <div className="tb-overview">
                <div className="split">
                  <h3>Weekly plan</h3>
                  {current && id !== current ? (
                    <button className="text" onClick={() => pick(current)}>
                      This week
                    </button>
                  ) : (
                    <small>{finished} / 15 weeks</small>
                  )}
                </div>
                <progress max="60" value={progress} aria-label="Completed study sessions" />
                <div className="tb-mobileWeeks">
                  <button
                    className="icon"
                    aria-label="Previous week"
                    disabled={id === 1}
                    onClick={() => pick(id - 1)}
                  >
                    <Icon name="ChevronLeft" />
                  </button>
                  <select
                    aria-label="Choose week"
                    value={id}
                    onChange={(e) => pick(+e.target.value)}
                  >
                    {units.map((o) => (
                      <option key={o.id} value={o.id}>
                        Week {o.id} · {o.title}
                        {o.id === current ? ' · This week' : ''}
                        {doneCount(o.id, book) === 4 ? ' ✓' : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    className="icon"
                    aria-label="Next week"
                    disabled={id === 15}
                    onClick={() => pick(id + 1)}
                  >
                    <Icon name="ChevronRight" />
                  </button>
                </div>
              </div>
              <div className="tb-weeks" ref={list}>
                {units.map((item) => {
                  const n = doneCount(item.id, book)
                  return (
                    <button
                      aria-current={id === item.id ? 'step' : undefined}
                      key={item.id}
                      onClick={() => pick(item.id)}
                    >
                      <span className="tb-n">
                        {n === 4 ? (
                          <Icon name="Check" size={17} />
                        ) : (
                          String(item.id).padStart(2, '0')
                        )}
                      </span>
                      <span className="grow">
                        <strong>{item.title}</strong>
                        <small>
                          {item.id === current ? 'This week · ' : ''}
                          {book.start
                            ? dates(book.start, item.id)
                            : 'Pages ' + printed(item.start) + '–' + printed(item.end)}
                        </small>
                      </span>
                      <small>{n}/4</small>
                    </button>
                  )
                })}
              </div>
            </aside>
            <Lesson key={id} unit={u} />
            <aside className="tb-reference">
              <h3>Before unit 1</h3>
              <div className="tb-task">
                <button
                  role="checkbox"
                  aria-label="Introduction completed"
                  aria-checked={!!book.tasks?.['0-read']}
                  onClick={() => toggleTask('0-read')}
                >
                  <span>{book.tasks?.['0-read'] && <Icon name="Check" size={15} />}</span>
                </button>
                <a href={readPage(7, id)}>
                  <span className="grow">
                    <strong>Writing basics</strong>
                    <small>Strokes, numbers & forms</small>
                  </span>
                  <Icon name="ChevronRight" size={16} />
                </a>
              </div>
              <OfflineBook />
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
