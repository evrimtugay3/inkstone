import { PlanBar, Planner } from './planner'
import { StudioPage, StudioLink, refreshStudio } from './studio'
import { Speaking, SpeakingLink } from './speaking'
import { Listening, ListeningLink } from './listening'
import { TestLink, PracticeTests } from './exams'
import { Library, LibraryLink } from './library'
import { Translate, SavedSentences } from './translate'
import { sentences } from '../public/collection.js'
import React, { useEffect, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { motion, MotionConfig } from 'motion/react'
import { createDeck } from '../public/flash.js'
import { cards } from '../public/app.js'
import { Icon, Heading, Tool, Glyph, Save, Sound } from './components'
import { Learn, ExtraPractice, Progress, HskPath } from './sections'
import { dialog } from '../public/ui.js'
import { words } from '../public/lessons.js'
import { wordKey, levels } from '../public/levels.js'
import { daily, state, search, deck, preferences, day } from '../public/study.js'
import { reviewSet } from '../public/sessions.js'
import { mergeNotebook } from '../public/merge.js'
import { initialize, flush, syncStatus, useServerCopy } from '../public/sync.js'

type Word = (typeof words)[number] & { note?: string; course?: string; week?: string }
type Attempt = {
  date: string
  kind: string
  id: string | number
  right: boolean
  answer?: number | string
}
type Plan = { index: number; plan: [string, string | number, string?][]; score: number }
const notebook = state as {
  extra: Word[]
  saved: string[]
  log: Attempt[]
  reviews: Record<string, { due: number; level: number }>
}
const tags: Record<string, number> = levels
const pages = [
  ['today', 'Today', 'Sun'],
  ['courses', 'Learn', 'BookOpen'],
  ['practice', 'Practice', 'Layers'],
  ['library', 'Library', 'Library'],
  ['notebook', 'Notebook', 'NotebookPen'],
  ['progress', 'Progress', 'ChartNoAxesColumn'],
]
const studio = [
  ['cards', 'Flashcards', 'Review vocabulary', 'Layers', ''],
  ['tones', 'Tone trainer', 'Listen and identify', 'AudioLines', 'clay'],
  ['write', 'Hanzi writing', 'Practice stroke order', 'Brush', 'blue'],
  ['dictation', 'Dictation', 'Listen and recall words', 'Ear', 'gold'],
  ['sentence', 'Sentence builder', 'Put words in order', 'Rows3', 'gold'],
  ['confusing', 'Confusing words', 'Spot the difference', 'Languages', 'clay'],
]
const courses = [
  ['121', 'Chinese phonetics', 'Compare the four Mandarin tones.', 'Headphones', 'clay'],
  ['123', 'Chinese writing', 'Watch, trace and write characters.', 'Brush', 'blue'],
  ['107', 'Chinese syntax', 'Build a sentence around a verb.', 'Rows3', 'gold'],
  ['113', 'Sentence patterns I', 'Turn a statement into a question.', 'Languages', ''],
  ['115', 'Introduction to Sinology', 'Meet the people and texts.', 'ScrollText', 'clay'],
]
function Tiles({ quick = false }: { quick?: boolean }) {
  return (
    <div className="grid">
      {studio.slice(0, quick ? 4 : 6).map(([action, name, sub, i, col]) => (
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
function WordOfDay() {
  const now = new Date()
  const dateIndex =
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 14)) / 86400000
  const pool = words.filter((w) => tags[wordKey(w)] === preferences().level)
  const w = pool[((dateIndex % pool.length) + pool.length) % pool.length]
  return (
    <div className="panel feature">
      <div className="word">
        <Save w={w} />
        <div className="word-main">
          <button
            data-action={'details:' + encodeURIComponent(wordKey(w))}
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
  const [, update] = useState(() => Math.floor(Date.now() / 60_000))
  useEffect(() => {
    const check = () => {
      if (!dialog.open) update(Math.floor(Date.now() / 60_000))
    }
    const timer = window.setInterval(check, 30000)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [])
  if (location.hash === '#today/plan') return <Planner />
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
      : (count ? count + ' word' + (count !== 1 ? 's' : '') + ' and ' : '') +
        (left - count) +
        ' exercises for today.'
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
              About {Math.max(1, Math.ceil((left * 5) / 8))} min
            </span>
          )}
        </div>
      </section>
      <PlanBar />
      <div className="grid main-grid">
        <section className="group">
          <div className="split">
            <h2>Quick practice</h2>
            <a className="text flex" href="#practice">
              All practice <Icon name="ArrowRight" size={16} />
            </a>
          </div>
          <Tiles quick />
        </section>
        <section className="group">
          <h2>Word of the day</h2>
          <WordOfDay />
        </section>
      </div>
      <section className="group course-list">
        <h2>Your learning path</h2>
        <HskPath />
        <LibraryLink />
        <TestLink />
      </section>
    </>
  )
}
function Practice() {
  const missed = reviewSet()
  if (location.hash.split('/')[1] === 'studio') return <StudioPage />
  if (location.hash.split('/')[1] === 'speaking') return <Speaking />
  if (location.hash.split('/')[1] === 'listening') return <Listening />
  if (location.hash.split('/')[1] === 'tests') return <PracticeTests />
  if (location.hash.includes('/')) return <ExtraPractice />
  return (
    <>
      <Heading
        label="Study at your pace"
        title="Practice"
        text="Choose a skill or revisit a tricky word."
      >
        <button className="primary" data-action="cards">
          Review cards <Icon name="ArrowRight" size={17} />
        </button>
      </Heading>
      <TestLink featured />
      <div className="audio-skills"><ListeningLink /><SpeakingLink /></div>
      <StudioLink />
      <div className="practice">
        <Tiles />
      </div>
      <section className="group course-list">
        <h2>Review</h2>
        <div className="grid list">
          <button className="row" data-action="mistakes">
            <Glyph name="History" color="clay" />
            <span className="grow">
              <strong>Mistake Notebook</strong>
              <small>
                {missed.length ? missed.length + ' to revisit' : 'No missed items right now'}
              </small>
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
        </div>
      </section>
    </>
  )
}
let personal = false
document.addEventListener('personal-words', () => {
  personal = true
})
function Notebook() {
  if (location.hash === '#notebook/sentences') return <SavedSentences />
  return <WordNotebook />
}
function WordNotebook() {
  const [q, setQ] = useState(''),
    [tab, setTab] = useState('All words')
  const [course, setCourse] = useState(''),
    [week, setWeek] = useState('')
  const list: Word[] = deck()
  const mine = tab === 'My words'
  const pool = mine
    ? notebook.extra.filter((w) => (!course || course === w.course) && (!week || week === w.week))
    : tab === 'Saved'
      ? list.filter((w) => notebook.saved.includes(wordKey(w)))
      : tab.startsWith('HSK')
        ? list.filter((w) => tags[wordKey(w)] === Number(tab.at(-1)))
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
        <div className="flex flex-wrap">
          <a className="secondary" href="#notebook/sentences">
            <Icon name="Rows3" size={17} />
            Sentences · {sentences().length}
          </a>
          <button data-action="add" className="primary">
            <Icon name="Plus" />
            Add word
          </button>
        </div>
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
            {tab.startsWith('HSK') ? ' · HSK 3.0' : ''}
          </small>
          <div className="flex">
            <button className="text" disabled={!results.length} onClick={() => createDeck(results)}>
              <Icon name="Plus" size={15} />
              Deck
            </button>
            <button className="text" disabled={!results.length} onClick={() => cards(results)}>
              Review
              <Icon name="ArrowRight" size={16} />
            </button>
          </div>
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
          <div className="result" key={wordKey(w)}>
            <button data-action={'details:' + encodeURIComponent(wordKey(w))} className="grow">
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
function subscribe(fn: () => void) {
  document.addEventListener('sync', fn)
  return () => document.removeEventListener('sync', fn)
}
function Sync() {
  const status = useSyncExternalStore(subscribe, syncStatus)
  if (!status || status === 'saving') return null
  if (status === 'offline')
    return (
      <div className="offline-strip" role="status">
        Offline · Changes will sync when you reconnect.
      </div>
    )
  const conflict = status === 'conflict'
  return (
    <div role="alert" className="help bad flex flex-wrap justify-center">
      {conflict
        ? 'These edits overlap or have no shared backup. Download your edits before loading the server copy.'
        : status === 'storage'
          ? 'Device storage unavailable. Export your changes before closing.'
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
            if (confirm('Download this device’s changes and replace them with the server copy?'))
              useServerCopy()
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
const view = () => [
  ...(location.hash === '#translate'
    ? ['translate', 'Translate', 'Languages']
    : (pages.find((p) => location.hash.split('/')[0] === '#' + p[0]) ?? pages[0])),
  location.hash,
]
function App() {
  const [[section, name, , route], setPage] = useState(view)
  const [, repaint] = useState(0)
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light')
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
    try {
      localStorage.setItem('inkstone.theme', theme)
    } catch {}
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', dark ? '#0d1614' : '#f9f9f5')
  }, [dark])
  const Page = (
    {
      today: Today,
      courses: Learn,
      practice: Practice,
      notebook: Notebook,
      progress: Progress,
      library: Library,
      translate: Translate,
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
            <a
              href="#translate"
              className="open-translator"
              aria-label="Translate"
              title="Translate"
              aria-current={section === 'translate' ? 'page' : undefined}
            >
              <Icon name="Languages" />
              <span>Translate</span>
            </a>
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
            <Tool action="activity" name="Settings" label="Settings and offline study" />
          </div>
        </div>
      </header>
      <Sync />
      <motion.main
        key={route}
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
initialize(state, mergeNotebook)
  .then(() => {
    root.render(<App />)
    void refreshStudio()
    window.addEventListener('online', () => void refreshStudio())
  })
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
