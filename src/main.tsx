import React, { useEffect, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { motion, MotionConfig } from 'motion/react'
import { cards } from '../public/app.js'
import { icon, dialog } from '../public/ui.js'
import { words, patterns } from '../public/lessons.js'
import { levels } from '../public/levels.js'
import { daily, state, day, search, deck } from '../public/study.js'
import { reviewSet, start } from '../public/sessions.js'
import { initialize, flush, syncStatus, useServerCopy } from '../public/sync.js'

type Word = (typeof words)[number] & { note?: string; course?: string; week?: string }
type Attempt = { date: string; kind: string; id: string | number; right: boolean; answer?: number }
type Plan = { index: number; plan: [string, string | number][]; score: number }
const notebook = state as {
  extra: Word[]
  saved: string[]
  log: Attempt[]
  reviews: Record<string, { due: number; level: number }>
}
const tags: Record<string, number> = levels
const pages = [
  ['today', 'Today', 'Sun'],
  ['courses', 'Courses', 'BookOpen'],
  ['practice', 'Practice', 'Layers'],
  ['notebook', 'Notebook', 'NotebookPen'],
  ['progress', 'Progress', 'ChartNoAxesColumn'],
]
const studio = [
  ['cards', 'Flashcards', 'Review vocabulary', 'Layers', ''],
  ['tones', 'Tone trainer', 'Listen and identify', 'AudioLines', 'clay'],
  ['write', 'Hanzi writing', 'Practice stroke order', 'Brush', 'blue'],
  ['sentence', 'Sentence builder', 'Put words in order', 'Rows3', 'gold'],
]
const courses = [
  ['121', 'Chinese phonetics', 'Compare the four Mandarin tones.', 'Headphones', 'clay'],
  ['123', 'Chinese writing', 'Watch, trace and write characters.', 'Brush', 'blue'],
  ['107', 'Chinese syntax', 'Build a sentence around a verb.', 'Rows3', 'gold'],
  ['113', 'Sentence patterns I', 'Turn a statement into a question.', 'Languages', ''],
  ['115', 'Introduction to Sinology', 'Meet the people and texts.', 'ScrollText', 'clay'],
]
function Icon({ name, size = 19 }: { name: string; size?: number }) {
  return (
    <span
      className="inline-block shrink-0"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icon(name, size) }}
    />
  )
}
function Glyph({ name, color = '' }: { name: string; color?: string }) {
  return (
    <span className={'glyph ' + color}>
      <Icon name={name} size={24} />
    </span>
  )
}
function Tool({
  name,
  label,
  action,
  pressed,
}: {
  name: string
  label: string
  action: string
  pressed?: boolean
}) {
  return (
    <button
      className={'icon ' + (name === 'Bookmark' ? 'save' : '')}
      data-action={action}
      title={label}
      aria-label={label}
      aria-pressed={pressed}
    >
      <Icon name={name} />
    </button>
  )
}
function Save({ w }: { w: Word }) {
  const on = notebook.saved.includes(w.hanzi)
  return (
    <Tool
      name="Bookmark"
      action={'star:' + encodeURIComponent(w.hanzi)}
      label={on ? 'Remove bookmark' : 'Bookmark word'}
      pressed={on}
    />
  )
}
function Sound({ w }: { w: Word }) {
  return (
    <button
      className="say"
      data-action={'hear:' + encodeURIComponent(w.hanzi)}
      title="Play pronunciation"
      aria-label={'Listen to ' + w.hanzi}
    >
      <Icon name="Volume2" size={17} />
    </button>
  )
}
function Heading({
  label,
  title,
  text,
  children,
}: {
  label: string
  title: string
  text: string
  children?: React.ReactNode
}) {
  return (
    <div className="title split">
      <div className="grow">
        <div className="eyebrow">{label}</div>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {children}
    </div>
  )
}
function Tiles() {
  return (
    <div className="grid">
      {studio.map(([action, name, sub, i, col]) => (
        <motion.button
          key={action}
          data-action={action}
          className="tile"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.985 }}
        >
          <span className="split">
            <Glyph name={i} color={col} />
            <Icon name="ArrowUpRight" />
          </span>
          <strong>{name}</strong>
          <small>{sub}</small>
        </motion.button>
      ))}
    </div>
  )
}
function CourseRows({ count = 5 }: { count?: number }) {
  return (
    <div className="grid list">
      {courses.slice(0, count).map(([code, name, tip, i, color]) => (
        <button key={code} className="row" data-action={'guide:' + code}>
          <Glyph name={i} color={color} />
          <span className="grow">
            <small className="eyebrow">SIN {code}</small>
            <strong>{name}</strong>
            {count > 2 && <small>{tip}</small>}
          </span>
          <Icon name="ChevronRight" size={17} />
        </button>
      ))}
    </div>
  )
}
function WordOfDay() {
  const now = new Date()
  const dateIndex =
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 14)) / 86400000
  const w = words[((dateIndex % words.length) + words.length) % words.length]
  return (
    <div className="panel feature">
      <div className="word">
        <Save w={w} />
        <div className="word-main">
          <button
            data-action={'details:' + encodeURIComponent(w.hanzi)}
            className="big"
            aria-label={'Study ' + w.hanzi}
          >
            <span className="zh" lang="zh-Hans">
              {w.hanzi}
            </span>
          </button>
          <div className="flex">
            <span className="py">{w.pinyin}</span>
            <Sound w={w} />
          </div>
          <span className="meaning">{w.english}</span>
        </div>
        <div className="example">
          <span lang="zh-Hans" className="zh">
            {w.example}
          </span>
          <p className="small">{w.translation}</p>
        </div>
      </div>
    </div>
  )
}
function Today() {
  const now = new Date(),
    hour = now.getHours()
  const greeting =
    hour < 5 ? 'Hello' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const date = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const s: Plan = daily()
  const left = s.plan.length - s.index
  const count = s.plan.filter(([mode]) => mode === 'Words').length
  const missed = reviewSet().length
  const prompt = !left
    ? 'Daily study complete. Well done.'
    : s.index
      ? left + ' left in today’s session.'
      : count + ' word' + (count !== 1 ? 's' : '') + ' and 3 exercises for today.'
  return (
    <>
      <section className="hero">
        <div className="eyebrow">{date}</div>
        <h1>
          {greeting}
          <span>.</span>
        </h1>
        <p>{prompt}</p>
        <div className="cta">
          <button className="primary" data-action={left ? 'daily' : missed ? 'mistakes' : 'cards'}>
            {left
              ? s.index
                ? 'Continue studying'
                : 'Start studying'
              : missed
                ? 'Review mistakes'
                : 'More practice'}
            <Icon name="ArrowRight" />
          </button>
          {left > 0 && (
            <span className="tag">
              <Icon name="Clock3" size={16} />
              About {Math.max(1, Math.ceil(left * 0.6))} min
            </span>
          )}
        </div>
      </section>
      <div className="grid main-grid">
        <section className="group">
          <h2>Quick practice</h2>
          <Tiles />
        </section>
        <section className="group">
          <h2>Word of the day</h2>
          <WordOfDay />
        </section>
      </div>
      <section className="group course-list">
        <div className="split">
          <h2>Your courses</h2>
          <a className="text flex" href="#courses">
            View all
            <Icon name="ArrowRight" size={17} />
          </a>
        </div>
        <CourseRows count={2} />
      </section>
    </>
  )
}
function Courses() {
  const topics = [...new Set(words.map((w) => w.topic))]
  return (
    <>
      <Heading
        label="Semester 1"
        title="Courses"
        text="Start with a worked example, then practice the same skill."
      />
      <CourseRows />
      <section className="course-list group">
        <h2>Vocabulary by topic</h2>
        <div className="grid list">
          {topics.map((t) => (
            <button key={t} className="row" data-action={'topic:' + t}>
              <span className="grow">
                <strong>{t}</strong>
              </span>
              <small>{words.filter((w) => w.topic === t).length} words</small>
              <Icon name="ChevronRight" size={17} />
            </button>
          ))}
        </div>
      </section>
      <p className="course-note">
        Independent study guides inspired by first-semester Sinology courses. Examples and practice order
        are flexible.
      </p>
    </>
  )
}
function reviewTitle(mode: string, id: string | number) {
  if (mode === 'Sentences') return patterns[Number(id)]?.en
  if (mode === 'Tones') return 'Tone ' + String(id).slice(-1) + ' · ' + String(id).slice(0, -1)
  return id
}
function Practice() {
  const missed = reviewSet() as [string, string | number][]
  const p: Plan = daily()
  const done = p.index === p.plan.length
  return (
    <>
      <Heading label="Study at your pace" title="Practice" text="Choose a skill for a short session.">
        <button className="primary" data-action={done ? 'cards' : 'daily'}>
          {done ? 'More flashcards' : 'Daily study'}
          <Icon name="ArrowRight" size={18} />
        </button>
      </Heading>
      <Tiles />
      <section className="group course-list">
        <h2>Review</h2>
        <button className="row" data-action="mistakes" disabled={!missed.length}>
          <Glyph name="History" color="clay" />
          <span className="grow">
            <strong>Try again</strong>
            <small>{missed.length ? missed.length + ' to revisit' : 'No missed items right now'}</small>
          </span>
          <Icon name="ChevronRight" />
        </button>
        <button className="row" data-action="savedRound" disabled={!notebook.saved.length}>
          <Glyph name="Bookmark" />
          <span className="grow">
            <strong>Bookmarked words</strong>
            <small>{notebook.saved.length} saved</small>
          </span>
          <Icon name="ChevronRight" />
        </button>
        {missed.length > 0 && (
          <>
            <h3 className="mt-4">Recent mistakes</h3>
            <div className="grid list">
              {missed.slice(0, 12).map(([kind, id]) => (
                <button className="row" key={kind + id} onClick={() => start([[kind, id]], 'Try again')}>
                  <span className="grow">
                    <small>{kind}</small>
                    <strong>{reviewTitle(kind, id)}</strong>
                  </span>
                  <Icon name="RotateCcw" size={16} />
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  )
}
let personal = false
document.addEventListener('personal-words', () => {
  personal = true
})
function Notebook() {
  const [q, setQ] = useState(''),
    [tab, setTab] = useState('All words')
  const [course, setCourse] = useState(''),
    [week, setWeek] = useState('')
  const list: Word[] = deck()
  const mine = tab === 'My words'
  const pool = mine
    ? notebook.extra.filter((w) => (!course || course === w.course) && (!week || week === w.week))
    : tab === 'Saved'
      ? list.filter((w) => notebook.saved.includes(w.hanzi))
      : tab.startsWith('HSK')
        ? list.filter((w) => tags[w.hanzi] === Number(tab.at(-1)))
        : list
  const results: Word[] = search(pool, q)
  useEffect(() => {
    if (personal) {
      personal = false
      setQ('')
      setCourse('')
      setWeek('')
      setTab('My words')
    }
  })
  return (
    <>
      <Heading
        label="Personal collection"
        title="Notebook"
        text="Search vocabulary or add your own examples from class."
      >
        <button data-action="add" className="primary">
          <Icon name="Plus" />
          Add word
        </button>
      </Heading>
      <section className="stack">
        <label className="lookup">
          <Icon name="Search" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.currentTarget.value)}
            placeholder="Hanzi, pinyin or English"
            aria-label="Find a word"
            autoComplete="off"
          />
        </label>
        <div className="tabs" aria-label="Filter words">
          {['All words', 'Saved', 'My words', 'HSK 1', 'HSK 2'].map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              className={tab === t ? 'active' : ''}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        {mine && notebook.extra.length > 0 && (
          <div className="flex flex-wrap entry filters">
            <select
              aria-label="Filter course"
              value={course}
              onChange={(e) => setCourse(e.currentTarget.value)}
            >
              <option value="">All courses</option>
              {courses.map(([code]) => (
                <option key={code}>SIN {code}</option>
              ))}
            </select>
            <select
              aria-label="Filter week"
              value={week}
              onChange={(e) => setWeek(e.currentTarget.value)}
            >
              <option value="">All weeks</option>
              {[...new Set(notebook.extra.map((w) => w.week).filter(Boolean))]
                .sort((a, b) => Number(a) - Number(b))
                .map((w) => (
                  <option key={w} value={w}>
                    Week {w}
                  </option>
                ))}
            </select>
          </div>
        )}
        <div className="split collection-info">
          <small aria-live="polite">
            {results.length} {results.length === 1 ? 'word' : 'words'}
            {tab.startsWith('HSK') ? ' · HSK 3.0 selection' : ''}
          </small>
          <button className="text" disabled={!results.length} onClick={() => cards(results)}>
            Review
            <Icon name="ArrowRight" size={16} />
          </button>
        </div>
      </section>
      {!results.length && (
        <p className="help mt-4">
          {q
            ? 'No matches. Try another word.'
            : tab === 'Saved'
              ? 'Tap the bookmark on a word to save it here.'
              : mine
                ? 'Add a word from class or clear your filters.'
                : 'No words here yet.'}
        </p>
      )}
      <div className="grid" id="results">
        {results.map((w) => (
          <div className="result" key={w.hanzi}>
            <button data-action={'details:' + encodeURIComponent(w.hanzi)} className="grow">
              <span className="zh break-words" lang="zh-Hans">
                {w.hanzi}
              </span>
              <span className="grow">
                <span className="py">{w.pinyin}</span>
                <small>{w.english}</small>
                {mine && <small>{w.topic}</small>}
              </span>
            </button>
            <Sound w={w} />
            <Save w={w} />
          </div>
        ))}
      </div>
    </>
  )
}
function Progress() {
  const log = notebook.log
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    return d
  })
  const week = days.map((d) => log.filter((a) => a.date === day(d)).length)
  const max = Math.max(...week, 1)
  const tried = log.filter((r) => r.kind === 'Words')
  return (
    <>
      <Heading
        label="Study journal"
        title="Progress"
        text="See what you practiced and what to review next."
      >
        <button className="secondary" data-action="activity">
          <Icon name="Settings" size={17} />
          Data & account
        </button>
      </Heading>
      <div className="summary totals text-center">
        <div>
          <strong>{new Set(tried.map((a) => a.id)).size}</strong>
          <small>Words studied</small>
        </div>
        <div>
          <strong>
            {new Set(log.filter((r) => r.kind === 'Writing' && r.right).map((r) => r.id)).size}
          </strong>
          <small>Characters written</small>
        </div>
        <div>
          <strong>{reviewSet().length}</strong>
          <small>To revisit</small>
        </div>
      </div>
      <div className="grid list mt-6">
        <article className="panel stack">
          <h2>Last seven days</h2>
          <div className="week">
            {days.map((d, i) => (
              <div key={i} className="flex flex-col justify-end">
                <small>{week[i]}</small>
                <motion.div
                  initial={{ height: 3 }}
                  animate={{ height: Math.max(3, (90 * week[i]) / max) }}
                  className={'daybar' + (week[i] ? ' filled' : '')}
                />
                <small>{d.toLocaleDateString('en-US', { weekday: 'short' })}</small>
              </div>
            ))}
          </div>
          <p className="small">{week.reduce((a, b) => a + b, 0)} attempts this week</p>
        </article>
        <article className="panel stack">
          <h2>First tries</h2>
          {['Words', 'Tones', 'Writing', 'Sentences'].map((k) => {
            const all = log.filter((a) => a.kind === k)
            const correct = all.filter((a) => a.right).length
            return (
              <div key={k}>
                <div className="split">
                  <span>{k}</span>
                  <small>{all.length ? correct + ' / ' + all.length : 'No attempts'}</small>
                </div>
                <progress aria-label={k} className="track" value={correct} max={all.length || 1} />
              </div>
            )
          })}
        </article>
      </div>
      <section className="group course-list">
        <h2>HSK vocabulary</h2>
        <p className="small">Words reviewed in this starter selection from HSK 3.0.</p>
        <div className="grid list">
          {[1, 2].map((level) => {
            const hit = words.filter((w) => tags[w.hanzi] === level)
            const n = hit.filter((w) => notebook.reviews['Words|' + w.hanzi]).length
            return (
              <button key={level} className="row" onClick={() => cards(hit)}>
                <span className="grow">
                  <strong>HSK {level}</strong>
                  <small>
                    {n} of {hit.length} studied
                  </small>
                </span>
                <span className="text">Practice</span>
                <Icon name="ChevronRight" size={16} />
              </button>
            )
          })}
        </div>
      </section>
    </>
  )
}
function subscribe(fn: () => void) {
  document.addEventListener('sync', fn)
  return () => document.removeEventListener('sync', fn)
}
function Sync() {
  const status = useSyncExternalStore(subscribe, syncStatus)
  if (!status || status === 'saving') return null
  const conflict = status === 'conflict'
  return (
    <div role="alert" className="help bad flex flex-wrap justify-center">
      {conflict
        ? 'Another device saved changes. Export your edits before loading the newer copy.'
        : status === 'full'
          ? 'Notebook storage is full. Export a backup.'
          : 'Changes haven’t synced yet.'}
      <button className="text" data-action="backup">
        Export
      </button>
      {conflict ? (
        <button
          className="text"
          onClick={() => {
            if (confirm('Discard changes in this tab and load the server copy?')) useServerCopy()
          }}
        >
          Load server copy
        </button>
      ) : (
        <button className="text" onClick={() => void flush()}>
          Retry
        </button>
      )}
    </div>
  )
}
const view = () => pages.find((p) => location.hash === '#' + p[0]) ?? pages[0]
function App() {
  const [[section, name], setPage] = useState(view)
  const [, repaint] = useState(0)
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  useEffect(() => {
    const refresh = () => repaint((v) => v + 1)
    const go = () => {
      if (dialog.open) dialog.close()
      setPage(view())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', go)
    document.addEventListener('refresh', refresh)
    return () => {
      window.removeEventListener('hashchange', go)
      document.removeEventListener('refresh', refresh)
    }
  }, [])
  useEffect(() => {
    document.title = name + ' · Inkstone'
  }, [name])
  useEffect(() => {
    const theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', dark ? '#101916' : '#f9f9f5')
  }, [dark])
  const Page = (
    {
      today: Today,
      courses: Courses,
      practice: Practice,
      notebook: Notebook,
      progress: Progress,
    } as Record<string, () => React.ReactElement>
  )[section]
  return (
    <MotionConfig reducedMotion="user">
      <header>
        <div className="wrap bar">
          <a className="logo" href="#today">
            <img src="/seal.svg" width="36" height="36" alt="" />
            Inkstone
          </a>
          <nav aria-label="Study">
            {pages.map(([id, title, i]) => (
              <a key={id} href={'#' + id} aria-current={id === section ? 'page' : undefined}>
                <Icon name={i} size={18} />
                {title}
              </a>
            ))}
          </nav>
          <div className="tools">
            <Tool action="search" name="Search" label="Search vocabulary" />
            <button
              className="icon"
              title={dark ? 'Light mode' : 'Dark mode'}
              aria-label={dark ? 'Light mode' : 'Dark mode'}
              onClick={() => setDark(!dark)}
            >
              {dark ? (
                <Icon name="Sun" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                >
                  <path d="M20.9 13.1A9 9 0 0 1 10.9 3a9 9 0 1 0 10 10.1Z" />
                </svg>
              )}
            </button>
            <Tool action="activity" name="Settings" label="Study activity and settings" />
          </div>
        </div>
      </header>
      <Sync />
      <motion.main
        key={section}
        className="wrap"
        initial={{ opacity: 0.3, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <Page />
      </motion.main>
      <footer className="wrap">
        <span>Inkstone &nbsp; / &nbsp; Mandarin study</span>
        <button data-action="about">About &amp; credits</button>
      </footer>
    </MotionConfig>
  )
}
const root = createRoot(document.getElementById('root')!)
initialize(state)
  .then(() => root.render(<App />))
  .catch(() =>
    root.render(
      <main className="wrap stack">
        <h1>Inkstone</h1>
        <p>Unable to open your notebook. Check your connection.</p>
        <button className="primary" onClick={() => location.reload()}>
          Try again
        </button>
      </main>,
    ),
  )
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
