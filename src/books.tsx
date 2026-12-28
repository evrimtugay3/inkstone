import { ReadingCover } from './reading-cover'
import { ReadingPulse, Warmup } from './reading-tools'
import { CultureCover } from './culture-cover'
import React, { useState, useEffect } from 'react'
import { Icon, Glyph, Sound, Save, type Word } from './components'
import { readings } from '../public/readings.js'
import { shelfItem, updateStory } from '../public/collection.js'
import { deck, preferences } from '../public/study.js'
import { wordKey } from '../public/levels.js'
import {
  readingStats,
  sequenceFor,
  progress,
  sections,
  courseLevel,
  findBooks,
  suggestions,
  lastRead,
  series,
  inSection,
} from '../public/shelves.js'
import { cards } from '../public/app.js'
import { createDeck } from '../public/flash.js'

export type Story = {
  course: string
  id: string
  title: string
  zhTitle?: string
  topic: string
  genre: string
  intro: string
  level: string
  cover?: string
  context?: string
  source?: string
  audioSeconds?: number
  credit?: {
    author: string
    translator: string
    illustrator: string
    narrator?: string
    license: string
    source: string
  }
  lines: {
    tokens: string[]
    py: string
    en: string
    audio?: string
    image?: string
    alt?: string
    speaker?: string
  }[]
}
export const books = readings as Story[]
type Stats = Omit<ReturnType<typeof readingStats>, 'list' | 'fresh'> & {
  list: Word[]
  fresh: Word[]
}
export function statsFor(page: Story): Stats {
  return readingStats(page)
}
const prints: Record<string, string> = {
  'culture-newyear': '年',
  'culture-moon': '月',
  'culture-boats': '舟',
  'culture-pear': '梨',
  'culture-elephant': '象',
  'culture-mencius': '孟',
  'culture-rabbit': '兔',
  'culture-snake': '蛇',
  'culture-monkeys': '猴',
  'culture-confucius': '孔',
  'culture-libai': '诗',
  'culture-sushi': '苏',
  morning: '早',
  lunch: '饭',
  cat: '猫',
  rain: '雨',
  shop: '买',
  movie: '影',
  breakfast: '包',
  names: '名',
  snow: '雪',
  apples: '果',
  bookshop: '书',
  seat: '坐',
  call: '电',
  train: '车',
  clothes: '衣',
  teacher: '学',
  song: '歌',
  tea: '茶',
  bookcat: '猫',
  lostphone: '找',
  visit: '家',
  taxi: '路',
  lunchbox: '饺',
  readingclub: '读',
  letter: '字',
  reunion: '见',
  'hsk2-name': '姓',
  'hsk2-birthday': '岁',
  'hsk2-bag': '包',
  'hsk2-sky': '天',
  'hsk2-hotel': '气',
  'hsk2-thanks': '谢',
  'hsk2-order': '菜',
  'hsk2-airport': '飞',
  'hsk2-pants': '裤',
  'hsk2-visit': '病',
  'hsk2-swim': '泳',
  'hsk2-breakfast': '早',
  'hsk2-writing': '写',
  'hsk2-team': '球',
  'hsk2-office': '工',
  'hsk2-newyear': '年',
  'hsk2-address': '您',
}
const palettes = [
  ['#dfeddb', '#709689', '#264d45', '#ed825e'],
  ['#fae3bc', '#ca855b', '#7a4038', '#cf5535'],
  ['#d1e6e6', '#7496b0', '#264462', '#edb16f'],
  ['#efe5c9', '#9ca474', '#48543d', '#d86d48'],
  ['#f2d6c9', '#c38476', '#653a4b', '#d85844'],
]
export function Cover({ page }: { page: Story }) {
  if (/^(one|two|life|heritage)-/.test(page.id)) return <ReadingCover page={page} />
  if (page.id.startsWith('culture-'))
    return <CultureCover id={page.id.slice(8)} glyph={prints[page.id]} />
  const illustration = page.cover || page.lines[0].image
  if (illustration)
    return (
      <span className="print painted">
        <img src={illustration} alt="" loading="lazy" />
      </span>
    )
  const i = books.indexOf(page)
  const [paper, far, ink, sun] = palettes[i % palettes.length]
  const k = i % 3
  return (
    <svg className="print" viewBox="0 0 100 132" aria-hidden="true">
      <rect width="100" height="132" fill={paper} />
      <circle cx={k === 0 ? 74 : 25} cy={k === 2 ? 58 : 31} r={k === 0 ? 15 : 12} fill={sun} />
      <text
        textAnchor="middle"
        x="51"
        y="63"
        fontFamily="var(--zh)"
        fill={ink}
        fontSize="45"
        fontWeight="600"
      >
        {prints[page.id] || page.zhTitle?.[0]}
      </text>
      <g transform={i % 2 ? 'translate(100 0) scale(-1 1)' : undefined}>
        <path
          d={'M-5 93 Q12 85 29 75 T58 84 L80 ' + (61 + 6 * k) + ' L101 76 V133 H-5Z'}
          fill={far}
          opacity=".65"
        />
        <path d="M-2 84Q17 73 36 87T82 93L104 86V135H-2Z" fill={far} />
        <path d="M0 98Q33 100 44 103Q63 106 98 95L100 132H0Z" fill={paper} opacity=".72" />
        <path d="M0 89Q15 87 35 101L63 108L21 111L52 115L98 105L100 132H0Z" fill={ink} />
        <path
          d="M86 108V82m-6 17 6-10 6 10m-10-5 4-9 4 9m-12 10 8-12 8 12"
          stroke={ink}
          strokeWidth="2"
          fill={ink}
        />
        {k !== 1 && (
          <path
            d="M8 97V76m-6 15 6-10 6 10m-10-5 4-9 4 9m-12 10 8-12 8 12"
            stroke={ink}
            strokeWidth="2"
            fill={ink}
          />
        )}
      </g>
      <rect x="3" y="3" width="94" height="126" fill="none" stroke={paper} opacity=".42" />
      <path d="M5 0V132" stroke={ink} opacity=".16" strokeWidth="3" />
    </svg>
  )
}
export function StoryMark({ page }: { page: Story }) {
  const saved = shelfItem(page.id).bookmarked
  const label = (saved ? 'Unsave ' : 'Save ') + page.title
  return (
    <button
      className="icon story-mark"
      aria-pressed={saved}
      aria-label={label}
      title={label}
      onClick={() => updateStory(page.id, { bookmarked: !saved })}
    >
      <Icon name="Bookmark" />
    </button>
  )
}
export function LibraryLink() {
  const book = lastRead() as Story | undefined
  return (
    <a className="row library-link" href={book ? '#library/' + book.id : '#library'}>
      <Glyph name="BookMarked" color="gold" />
      <span className="grow">
        <strong>{book ? 'Continue reading · ' + book.title : 'Reading library'}</strong>
        <small>
          {book
            ? progress(book) + ' · ' + book.level
            : books.length + ' stories and dialogues with audio and reading checks'}
        </small>
      </span>
      <Icon name="ArrowRight" />
    </a>
  )
}

// Retain the shelf a reader came from, including search and scroll position.
// This is ephemeral tab state. Search text never enters a URL or a profile.
type Settings = { query: string; section: string; status: string; order: string; level: string }
const defaults: Settings = { query: '', section: '', status: '', order: '', level: '' }
let visit: { href: string; settings: Settings; y: number; id: string } | undefined
export const backLink = (page: Story) =>
  visit?.id === page.id ? visit.href : courseLevel(page) === 'HSK 2' ? '#library/hsk2' : '#library'
export function rememberNext(id: string) {
  if (visit) visit.id = id
}
function metadata(page: Story) {
  const series = sequenceFor(page.id)
  if (series)
    return series.title + ' · ' + (series.ids.indexOf(page.id) + 1) + '/' + series.ids.length
  return (
    (courseLevel(page) || page.level) +
    ' · ' +
    (page.genre === 'Story' && page.credit ? 'World stories' : page.genre)
  )
}
function Rating({ info }: { info: Stats }) {
  if (!info.reviewed)
    return (
      <span className="rating-line">
        <Icon name="Layers" size={14} />
        {info.total} words
      </span>
    )
  return (
    <span
      className="rating-line"
      title={info.known + ' of ' + info.total + ' distinct words recalled'}
    >
      <span className="level-track">
        <i style={{ width: info.percent + '%' }} />
      </span>
      <span>{info.percent}% familiar</span>
    </span>
  )
}
type Pick = (page: Story) => void
function Card({ page, info, pick }: { page: Story; info: Stats; pick: Pick }) {
  const saved = shelfItem(page.id)
  return (
    <article className="book-card">
      <a href={'#library/' + page.id} onClick={() => pick(page)}>
        <Cover page={page} />
        <div className="grow">
          <small>
            {metadata(page)}
            {page.audioSeconds && info.reviewed ? (
              <span
                className="narrated"
                title="Narrated in Mandarin"
                aria-label="Narrated in Mandarin"
              >
                <Icon name="Headphones" size={13} />
              </span>
            ) : null}
          </small>
          <h3>{page.title}</h3>
          <small>
            {saved.finished
              ? '✓ Finished'
              : saved.recent
                ? progress(page)
                : info.minutes + ' min read'}
            {info.reviewed
              ? ' · ' + (info.count ? info.count + ' to learn' : 'All familiar')
              : page.audioSeconds
                ? ' · Narrated'
                : ''}
          </small>
        </div>
      </a>
      <StoryMark page={page} />
      <a
        className="preview-row"
        href={'#library/' + page.id + '/preview'}
        aria-label={'Preview vocabulary for ' + page.title}
        onClick={() => pick(page)}
      >
        <Rating info={info} />
        <span>
          Preview <Icon name="ChevronRight" size={13} />
        </span>
      </a>
    </article>
  )
}
function Feature({ page, info, pick }: { page: Story; info: Stats; pick: Pick }) {
  const item = shelfItem(page.id)
  const group = sequenceFor(page.id)
  const middle = books.find((b) => b.id === 'culture-moon')!
  const last = books.find((b) => b.id === 'daily-0018')!
  const stack = [middle, last, books[0]].filter((b) => b && b !== page).slice(0, 2)
  return (
    <section className="reading-feature">
      <div className="feature-art" aria-hidden="true">
        <div className="sun-disc" />
        <svg className="wind" viewBox="0 0 470 240" fill="none">
          <path
            d="M12 121H90Q111 121 111 110T96 99H65Q46 99 46 90T66 81H141M145 100h-8M308 140h83q17 0 17 10t-18 10h-16q-13 0-13 7t15 7h62M355 160h-30M400 63h50"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {[
            [85, 153, 6],
            [121, 52, 12],
            [384, 38, 9],
            [421, 123, 6],
            [358, 201, 7],
            [59, 57, 4],
          ].map(([x, y, r]) => (
            <path
              key={x}
              d="M0 -1Q.03 -.03 1 0Q.03 .03 0 1Q-.03 .03 -1 0Q-.03 -.03 0 -1"
              transform={'translate(' + x + ' ' + y + ') scale(' + r + ')'}
              fill="currentColor"
            />
          ))}
        </svg>
        <div className="volume-stack">
          {stack.map((b) => (
            <Cover key={b.id} page={b} />
          ))}
          <Cover page={page} />
        </div>
      </div>
      <div className="feature-copy">
        <div className="eyebrow">
          {item.recent && !item.finished
            ? 'Continue reading · ' + progress(page)
            : info.reviewed
              ? 'Picked for your vocabulary'
              : 'Featured reading'}
        </div>
        <h2>{page.title}</h2>
        <p>{page.intro}</p>
        <div className="feature-meta">
          {courseLevel(page) || page.level}
          <span /> {group ? 'Chapter ' + (group.ids.indexOf(page.id) + 1) : page.genre}
          {info.reviewed && (
            <>
              <span />
              {info.count ? info.count + ' to learn' : 'All familiar'}
            </>
          )}
          <span /> {info.minutes} min read
          {page.audioSeconds ? (
            <>
              <span />
              <Icon name="Headphones" size={15} /> Narrated
            </>
          ) : null}
        </div>
        <div className="feature-links">
          <a className="primary" href={'#library/' + page.id} onClick={() => pick(page)}>
            {item.recent && !item.finished ? 'Resume reading' : 'Start reading'}{' '}
            <Icon name="ArrowRight" size={16} />
          </a>
          <a className="text" href={'#library/' + page.id + '/preview'} onClick={() => pick(page)}>
            Preview words
          </a>
        </div>
      </div>
    </section>
  )
}

const shelves = [
  ['stories', 'Short stories', 'BookOpenText', 'pine'],
  ['letters', 'Diaries & letters', 'NotebookPen', 'honey'],
  ['messages', 'Messages', 'Rows3', 'blue'],
  ['campus', 'Campus life', 'GraduationCap', 'rose'],
  ['illustrated', 'Picture books', 'BookOpen', 'honey'],
  ['culture', 'Chinese culture', 'ScrollText', 'rose'],
  ['series', 'Chapter books', 'Library', 'blue'],
  ['daily', 'Daily life', 'Sun', 'pine'],
]
export function Shelf({ route, part }: { route: string; part: string }) {
  const personal = route === 'mine'
  const explore = !route
  const current = location.hash
  const initialStatus = () =>
    ['reading', 'saved', 'finished'].find((status) => findBooks({ status }, new Map()).length) ||
    'reading'
  const [returning] = useState(() => (visit?.href === current ? visit : undefined))
  const [settings, set] = useState<Settings>(
    () =>
      returning?.settings || {
        ...defaults,
        status: personal ? initialStatus() : '',
        section: route === 'all' ? part : '',
        level: route === 'hsk2' ? 'HSK 2' : route === 'hsk1' ? 'HSK 1' : '',
      },
  )
  const { query, section, status, order, level } = settings
  const change = (values: Partial<Settings>) => set((prev) => ({ ...prev, ...values }))
  const [limit, setLimit] = useState(returning ? books.length : 12)
  useEffect(() => {
    if (returning) {
      const timer = requestAnimationFrame(() => window.scrollTo(0, returning.y))
      visit = undefined
      return () => cancelAnimationFrame(timer)
    }
  }, [])
  const pick = (page: Story) => {
    visit = { href: current, settings, y: window.scrollY, id: page.id }
  }
  const wordMap = new Map(deck().map((w) => [wordKey(w), w]))
  const metrics = new Map<string, Stats>(books.map((b) => [b.id, readingStats(b, wordMap)]))
  const info = (b: Story) => metrics.get(b.id)!
  const finished = books.filter((b) => shelfItem(b.id).finished).length
  const discover = explore && !query.trim() && !section && !level && !order
  const visible = findBooks(settings, metrics) as Story[]
  const shown = visible.length <= limit + 8 ? visible.length : limit
  const levelName = 'HSK ' + preferences().level
  const resume = lastRead() as Story | undefined
  const ranked = suggestions(books, metrics, levelName, resume?.id) as Story[]
  const personalMatch = ranked.some((b) => info(b).reviewed)
  const first = books.find(
    (b) => b.id === (levelName === 'HSK 1' ? 'one-puppies' : 'two-bird-book'),
  )
  const feature = resume ?? (!personalMatch && !finished && first ? first : ranked[0]) ?? books[0]
  const matches = ranked.filter((b) => b !== feature)
  const picks = matches.slice(0, 3)
  const show = (page: Story) => <Card page={page} key={page.id} info={info(page)} pick={pick} />
  const reset = () => {
    set({ ...defaults, status })
    setLimit(12)
  }
  return (
    <div className="reading-room">
      <div className="library-head">
        <div>
          <h1>Library</h1>
          <p>
            {books.length} readings <span>·</span> {finished} finished
          </p>
        </div>
        <label className="lookup book-search">
          <Icon name="Search" size={18} />
          <input
            value={query}
            type="search"
            placeholder="Search titles, words or pinyin"
            aria-label="Search stories"
            onChange={(e) => {
              change({ query: e.target.value })
              setLimit(12)
            }}
          />
        </label>
      </div>
      <div className="library-tabs">
        {[
          ['', 'Discover', 'BookOpen'],
          ['all', 'All books', 'Library'],
          ['mine', 'My shelf', 'Bookmark'],
        ].map(([key, label, icon]) => {
          const active = key === (personal ? 'mine' : explore ? '' : 'all')
          return (
            <a
              key={key}
              aria-current={active ? 'page' : undefined}
              href={key ? '#library/' + key : '#library'}
              onClick={() => {
                visit = undefined
                if (active) reset()
              }}
            >
              <Icon name={icon} size={17} />
              {label}
            </a>
          )
        })}
      </div>
      {discover ? (
        <>
          <Feature page={feature} info={info(feature)} pick={pick} />
          <ReadingPulse />
          <div className="shelf-heading">
            <h2>Collections</h2>
            <div className="ra-shelf-links">
              <a className="text" href="#library/all/new">
                New · 50
              </a>
              <a className="text" href="#library/all">
                Browse all <Icon name="ArrowRight" size={16} />
              </a>
            </div>
          </div>
          <div className="collections">
            {shelves.map(([key, label, icon, c]) => (
              <a key={key} href={'#library/all/' + key} className={'collection ' + c}>
                <span className="collection-icon">
                  <Icon name={icon} size={23} />
                </span>
                <span className="grow">
                  <strong>{label}</strong>
                  <small>
                    {key === 'series'
                      ? series.length + ' series'
                      : books.filter((p) => inSection(p, key)).length + ' titles'}
                  </small>
                </span>
                <Icon name="ChevronRight" size={15} />
              </a>
            ))}
          </div>
          {picks.length > 0 && (
            <>
              <div className="shelf-heading">
                <h2>{personalMatch ? 'For your vocabulary' : levelName + ' picks'}</h2>
                <a
                  href={
                    matches.some((b) => b.course === levelName)
                      ? levelName === 'HSK 2'
                        ? '#library/hsk2'
                        : '#library/hsk1'
                      : '#library/all'
                  }
                  className="text"
                >
                  See all <Icon name="ArrowRight" size={16} />
                </a>
              </div>
              <div className="shelf">{picks.map(show)}</div>
            </>
          )}
        </>
      ) : (
        <>
          {personal && (
            <div className="tabs my-shelves">
              {[
                ['reading', 'Reading'],
                ['saved', 'Saved'],
                ['finished', 'Finished'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={status === key}
                  className={status === key ? 'active' : ''}
                  onClick={() => {
                    set({ ...defaults, status: key })
                    setLimit(12)
                  }}
                >
                  {label} · {findBooks({ status: key }, metrics).length}
                </button>
              ))}
            </div>
          )}
          <div className="book-filters">
            <select
              aria-label="Collection"
              value={section}
              onChange={(e) => {
                change({ section: e.target.value })
                setLimit(12)
              }}
            >
              <option value="">All collections</option>
              {sections.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <select
              aria-label="Reading level"
              value={level}
              onChange={(e) => {
                change({ level: e.target.value })
                setLimit(12)
              }}
            >
              <option value="">All levels</option>
              {['HSK 1', 'HSK 2', 'Starter', 'Core', 'Stretch'].map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
            <select
              aria-label="Sort books"
              value={order}
              onChange={(e) => {
                change({ order: e.target.value })
                setLimit(12)
              }}
            >
              <option value="">Default order</option>
              <option value="familiar">Most familiar</option>
              <option value="short">Shortest first</option>
              <option value="title">Title A–Z</option>
            </select>
            {(query || section || level || order) && (
              <button className="text" onClick={reset}>
                Clear filters
              </button>
            )}
          </div>
          <div className="result-count" aria-live="polite">
            {visible.length} {visible.length === 1 ? 'title' : 'titles'}
            {section === 'series' ? ' · Read each series in order' : ''}
          </div>
          {!visible.length ? (
            <section className="panel blank-shelf">
              <Icon name="BookOpen" size={32} />
              <h2>
                {query || level || section
                  ? 'No matches'
                  : status === 'saved'
                    ? 'Save a book for later'
                    : status === 'reading'
                      ? 'No reading in progress'
                      : 'No finished books yet'}
              </h2>
              <p>
                {query || level || section
                  ? 'Try a different word or reading level.'
                  : status === 'saved'
                    ? 'Tap the bookmark on a book to keep it here.'
                    : status === 'reading'
                      ? 'Listen or tap a line to remember where you stopped.'
                      : 'Mark a story as read when you reach the end.'}
              </p>
              {query || level || section ? (
                <button className="secondary" onClick={reset}>
                  Clear filters
                </button>
              ) : (
                <a className="secondary" href="#library/all">
                  Explore books
                </a>
              )}
            </section>
          ) : section === 'series' && !order && !status ? (
            series.map((group) => {
              const chapters = visible.filter((page) => group.ids.includes(page.id))
              if (!chapters.length) return null
              const read = group.ids.filter((id: string) => shelfItem(id).finished).length
              return (
                <section className="ra-volume" key={group.title}>
                  <div className="shelf-heading">
                    <h2>{group.title}</h2>
                    <small>
                      {read} of {group.ids.length} read
                    </small>
                  </div>
                  <div className="shelf">{chapters.map(show)}</div>
                </section>
              )
            })
          ) : (
            <div className="shelf">{visible.slice(0, shown).map(show)}</div>
          )}
          {visible.length > shown && (
            <div className="more-books">
              <button className="secondary" onClick={() => setLimit(limit + 12)}>
                Show more · {visible.length - limit} left
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export function BookNote({ page }: { page: Story }) {
  const c = page.credit
  if (!c && !page.context) return null
  return (
    <details className="book-note">
      <summary>
        <Icon name={c ? 'Feather' : 'ScrollText'} size={16} />
        {c ? 'Credits & license' : 'Culture note'}
        <Icon name="ChevronRight" size={15} />
      </summary>
      {c ? (
        <div>
          <strong>
            {page.title} · <span lang="zh-Hans">{page.zhTitle}</span>
          </strong>
          <p>
            Written by {c.author}. Illustrated by {c.illustrator}. Mandarin translation by{' '}
            {c.translator}.{c.narrator ? ' Narrated by ' + c.narrator + '.' : ''}
          </p>
          <p>
            Inkstone added pinyin, vocabulary links and reading checks. Images are optimized for
            small screens.{!c.narrator ? ' This edition uses Inkstone word recordings.' : ''}
          </p>
          <div className="note-links">
            <a href={c.source} target="_blank" rel="noreferrer">
              {page.id.startsWith('world') ? 'Storybooks Canada' : 'LIDA Stories'}
            </a>
            <a
              href={
                'https://creativecommons.org/licenses/by/' +
                (c.license.includes('3.0') ? '3.0' : '4.0') +
                '/'
              }
              target="_blank"
              rel="noreferrer"
            >
              {c.license}
            </a>
            <a
              href={page.id.startsWith('world') ? '/BOOKS.md' : '/DAILY.md'}
              target="_blank"
              rel="noreferrer"
            >
              Edition notes
            </a>
          </div>
        </div>
      ) : (
        <div>
          <p>{page.context}</p>
          {page.source && (
            <a href={page.source} target="_blank" rel="noreferrer">
              Further reading <Icon name="ArrowUpRight" size={14} />
            </a>
          )}
        </div>
      )}
    </details>
  )
}
export function Preview({ page }: { page: Story }) {
  const info = statsFor(page)
  const [fresh, setFresh] = useState(info.fresh.length > 0)
  const list = fresh ? info.fresh : info.list
  return (
    <div className="preview-page">
      <a className="back" href={backLink(page)}>
        <Icon name="ChevronLeft" size={16} /> Library
      </a>
      <div className="preview-intro">
        <Cover page={page} />
        <div className="grow">
          <div className="eyebrow">{metadata(page)}</div>
          <h1>{page.title}</h1>
          <p>{page.intro}</p>
          <div className="ra-actions">
            <a className="primary" href={'#library/' + page.id}>
              {shelfItem(page.id).recent && !shelfItem(page.id).finished
                ? 'Resume'
                : 'Start reading'}{' '}
              <Icon name="ArrowRight" size={15} />
            </a>
            <Warmup page={page} fresh={info.fresh} />
          </div>
        </div>
      </div>
      <section className="panel coverage">
        <div className="split">
          <h2>Vocabulary coverage</h2>
          <strong>{info.percent}%</strong>
        </div>
        <progress
          className="track"
          max={info.total}
          value={info.known}
          aria-label="Familiar vocabulary"
        />
        <div className="split">
          <strong>
            {info.known} familiar · {info.count} to learn
          </strong>
          {info.reviewed && <span>{info.difficulty}</span>}
        </div>
        <div className="syllabus-counts">
          <span>
            HSK 1 <strong>{info.first}</strong>
          </span>
          <span>
            HSK 2 <strong>{info.total - info.first - info.beyond}</strong>
          </span>
          {info.beyond > 0 && (
            <span>
              Other <strong>{info.beyond}</strong>
            </span>
          )}
        </div>
        <p>
          {info.fresh.length > 8
            ? 'Start with eight unfamiliar words. Saved words and previous misses come first. '
            : ''}
          Each word counts once. A successful flashcard review makes a word familiar. “Again” puts
          it back on your study list.
        </p>
      </section>
      <BookNote page={page} />
      <div className="preview-tools">
        <div className="tabs">
          <button
            aria-pressed={fresh}
            className={fresh ? 'active' : ''}
            onClick={() => setFresh(true)}
          >
            To learn · {info.count}
          </button>
          <button
            aria-pressed={!fresh}
            className={!fresh ? 'active' : ''}
            onClick={() => setFresh(false)}
          >
            All · {info.total}
          </button>
        </div>
        <div className="flex">
          <button className="text" disabled={!list.length} onClick={() => createDeck(list)}>
            <Icon name="Plus" size={16} /> Deck
          </button>
          <button className="secondary" disabled={!list.length} onClick={() => cards(list)}>
            <Icon name="Layers" size={16} /> Flashcards
          </button>
        </div>
      </div>
      <div className="preview-table">
        {list.map((w) => (
          <div key={wordKey(w)} className="preview-entry">
            <button data-action={'details:' + encodeURIComponent(wordKey(w))}>
              <span lang="zh-Hans" className="zh">
                {w.hanzi}
              </span>
              <span className="py">{w.pinyin}</span>
              <span>{w.english}</span>
            </button>
            <Sound w={w} />
            <Save w={w} />
          </div>
        ))}
        {!list.length && <p className="empty">All words are familiar. You’re ready to read.</p>}
      </div>
      <a className="primary" href={'#library/' + page.id}>
        Open book <Icon name="ArrowRight" size={16} />
      </a>
    </div>
  )
}
