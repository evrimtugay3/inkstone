import { wordKey } from '../public/levels.js'
import React, { useState, useEffect, useRef } from 'react'
import { Icon, Heading, Glyph } from './components'
import { readings } from '../public/readings.js'
import { shelfItem, updateStory, readingChecks } from '../public/collection.js'
import { deck, learningStatus } from '../public/study.js'
import { createDeck } from '../public/flash.js'
import { start } from '../public/sessions.js'
import { cards } from '../public/app.js'
import { play, stopAudio } from '../public/audio.js'
import { toast } from '../public/ui.js'
import { analyze, ClipButton } from './translate'

type Story = {
  id: string
  title: string
  topic: string
  level: string
  genre: string
  intro: string
  lines: { tokens: string[]; py: string; en: string }[]
}
const books = readings as Story[]
const series = ['bookshop', 'seat', 'bookcat', 'readingclub']
const vocabulary = (page: Story) => {
  const names = new Set(page.lines.flatMap((l) => l.tokens))
  return deck().filter((w) => names.has(wordKey(w)))
}
const recent = () =>
  books
    .filter(({ id }) => shelfItem(id).recent && !shelfItem(id).finished)
    .sort((a, b) => shelfItem(b.id).recent - shelfItem(a.id).recent)[0]
function progress(page: Story) {
  const item = shelfItem(page.id)
  return item.finished
    ? 'Finished'
    : item.recent
      ? 'Line ' + (item.place + 1) + ' of ' + page.lines.length
      : page.lines.length + ' lines'
}

const prints: Record<string, string> = {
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
function Cover({ page }: { page: Story }) {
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
        {prints[page.id]}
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
function StoryMark({ page }: { page: Story }) {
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
  const book = recent()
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
export function Library() {
  const id = location.hash.split('/')[1]
  return id && id !== 'hsk2' ? <Reader id={id} /> : <Shelf />
}
function Shelf() {
  const [filter, setFilter] = useState('All')
  const [level, setLevel] = useState(location.hash === '#library/hsk2' ? 'HSK 2' : '')
  const [query, setQuery] = useState('')
  const reading = recent()
  const read = books.filter((r) => shelfItem(r.id).finished).length
  const feature =
    reading || books.find((r) => r.id === (series.find((id) => !shelfItem(id).finished) || series[0]))!
  const visible = books.filter((r) => {
    const item = shelfItem(r.id)
    return (
      (!level || r.level === level) &&
      (filter === 'All' ||
        (filter === 'Saved' && item.bookmarked) ||
        (filter === 'Finished' && item.finished) ||
        (filter === 'Reading' && item.recent && !item.finished) ||
        (filter === 'Bookshop' && series.includes(r.id))) &&
      [r.title, r.genre, r.topic, r.intro, ...r.lines.map((l) => l.tokens.join(''))]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
  })
  if (filter === 'Bookshop') visible.sort((a, b) => series.indexOf(a.id) - series.indexOf(b.id))
  return (
    <>
      <Heading
        label="Graded reading"
        title="Library"
        text={books.length + ' short reads · ' + read + ' finished'}
      />
      {!query && !level && filter === 'All' && (
        <section className="book-feature">
          <div className="feature-print">
            <Cover page={feature} />
          </div>
          <div className="grow">
            <div className="eyebrow">
              {reading
                ? 'Continue reading · ' + progress(feature)
                : 'The bookshop series · Part ' + (series.indexOf(feature.id) + 1) + ' of 4'}
            </div>
            <h2>{feature.title}</h2>
            <p>{feature.intro}</p>
            <div className="flex flex-wrap">
              <a href={'#library/' + feature.id} className="primary">
                {reading ? 'Resume' : 'Start reading'}
                <Icon name="ArrowRight" size={16} />
              </a>
              {series.includes(feature.id) && (
                <button className="text" onClick={() => setFilter('Bookshop')}>
                  View series
                </button>
              )}
            </div>
          </div>
        </section>
      )}
      <div className="shelf-filters">
        <div className="tabs">
          {['All', 'Saved', 'Reading', 'Finished', 'Bookshop'].map((f) => (
            <button
              key={f}
              className={filter === f ? 'active' : ''}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="shelf-select">
          <label className="lookup">
            <Icon name="Search" size={17} />
            <input
              type="search"
              aria-label="Search stories"
              placeholder="Find a story"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
            />
          </label>
          <select
            aria-label="Reading level"
            value={level}
            onChange={(e) => setLevel(e.currentTarget.value)}
          >
            <option value="">All levels</option>
            {['Starter', 'Core', 'Stretch', 'HSK 2'].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="shelf">
        {visible.map((r) => {
          const list = vocabulary(r)
          const known = list.filter((w) => learningStatus(wordKey(w)) !== 'New').length
          return (
            <article key={r.id} className="book-card">
              <a href={'#library/' + r.id}>
                <Cover page={r} />
                <div>
                  <small>
                    {filter === 'Bookshop' ? 'Part ' + (series.indexOf(r.id) + 1) : r.level} · {r.genre}
                  </small>
                  <h3>{r.title}</h3>
                  <small>
                    {progress(r)} · {list.length - known} new words
                  </small>
                </div>
              </a>
              <StoryMark page={r} />
            </article>
          )
        })}
      </div>
      {!visible.length && (
        <p className="help">
          {filter === 'Saved'
            ? 'Bookmark a story to find it here.'
            : filter === 'Reading'
              ? 'Your unfinished stories will appear here.'
              : 'No stories match these filters.'}
        </p>
      )}
    </>
  )
}
export function Reader({ id }: { id: string }) {
  const page = books.find((r) => r.id === id)
  if (!page) return <LibraryLink />
  return <Pages page={page} />
}
function Pages({ page }: { page: Story }) {
  const { id, title, lines, level, genre } = page
  const list = vocabulary(page)
  const fresh = list.filter((w) => learningStatus(wordKey(w)) === 'New')
  const item = shelfItem(id)
  const [pin, setPin] = useState(false)
  const [en, setEn] = useState(false)
  const [large, setLarge] = useState(false)
  const [slow, setSlow] = useState(false)
  const [shown, setShown] = useState<number[]>([])
  const [speaking, setSpeaking] = useState('')
  const sequence = useRef(0)
  const nodes = useRef<(HTMLElement | null)[]>([])
  const index = series.indexOf(id)
  const next =
    index >= 0 && index < series.length - 1
      ? books.find((r) => r.id === series[index + 1])
      : books[books.indexOf(page) + 1]
  const jump = (i: number) => nodes.current[i]?.scrollIntoView({ block: 'center' })
  useEffect(() => {
    if (item.recent && !item.finished && item.place > 0) jump(item.place)
    return () => {
      sequence.current++
      stopAudio()
    }
  }, [])
  function stop() {
    sequence.current++
    stopAudio()
    setSpeaking('')
  }
  function mark(i: number, finished = false) {
    updateStory(id, { place: i, finished: finished || item.finished, recent: Date.now() })
  }
  async function listen(i: number, rest: boolean) {
    stop()
    const turn = sequence.current
    for (let j = i; j < (rest ? lines.length : i + 1); j++) {
      if (turn !== sequence.current) return
      if (rest) jump(j)
      mark(j)
      for (const [n, t] of lines[j].tokens.entries()) {
        if (!list.some((w) => w.hanzi === t)) continue
        setSpeaking(j + '-' + n)
        const ok = await play(t, slow ? 0.72 : 1)
        if (turn !== sequence.current) return
        if (!ok) {
          setSpeaking('')
          toast('Playback stopped. Tap a word to hear it again.')
          return
        }
      }
      if (rest) await new Promise((done) => setTimeout(done, 400))
    }
    if (turn === sequence.current) setSpeaking('')
  }
  return (
    <div className="reader-view">
      <div className="split">
        <a className="back" href={level === 'HSK 2' ? '#library/hsk2' : '#library'}>
          <Icon name="ChevronLeft" size={17} />
          Library
        </a>
        <StoryMark page={page} />
      </div>
      <Heading
        label={level + ' · ' + genre + (index >= 0 ? ' · Bookshop ' + (index + 1) + '/4' : '')}
        title={title}
        text={page.intro}
      />
      <div className="reader-tools">
        <div className="flex">
          <button
            className="pill"
            onClick={() => (speaking ? stop() : void listen(item.finished ? 0 : item.place, true))}
          >
            <Icon name={speaking ? 'Pause' : 'Headphones'} size={17} />
            {speaking ? 'Stop' : 'Listen'}
          </button>
          <button
            className="text"
            aria-label="Slow audio"
            aria-pressed={slow}
            onClick={() => {
              stop()
              setSlow(!slow)
            }}
          >
            {slow ? '0.72×' : '1×'}
          </button>
        </div>
        <div className="tabs">
          <button aria-pressed={pin} className={pin ? 'active' : ''} onClick={() => setPin(!pin)}>
            Pinyin
          </button>
          <button
            aria-pressed={en}
            className={en ? 'active' : ''}
            onClick={() => {
              setEn(!en)
              setShown([])
            }}
          >
            English
          </button>
          <button
            aria-pressed={large}
            className={large ? 'active' : ''}
            onClick={() => setLarge(!large)}
            aria-label="Large text"
          >
            Aa
          </button>
        </div>
      </div>
      <p className="reading-tip">
        Tap a word to study it. Listen word by word or mark your place with a line number.
      </p>
      <div className={'folio' + (large ? ' large' : '')}>
        {lines.map(({ tokens, py, en: meaning }, i) => {
          const text = tokens.join('')
          const visible = en || shown.includes(i)
          const current = speaking
            ? speaking.startsWith(i + '-')
            : item.recent && !item.finished && item.place === i
          return (
            <section
              key={i}
              ref={(el) => {
                nodes.current[i] = el
              }}
              className={current ? 'here' : ''}
            >
              <button
                aria-label={'Remember line ' + (i + 1)}
                className="line-number"
                aria-current={current ? 'step' : undefined}
                onClick={() => {
                  stop()
                  updateStory(id, { place: i, finished: false, recent: Date.now() })
                }}
              >
                {String(i + 1).padStart(2, '0')}
              </button>
              <div className="grow">
                {pin && <p className="py">{py}</p>}
                <div className="script zh" lang="zh-Hans">
                  {tokens.map((t, n) => {
                    if (!list.some((w) => w.hanzi === t)) return null
                    const after = tokens
                      .slice(n + 1)
                      .join('')
                      .match(/^[。！？，、；：”’]+/u)?.[0]
                    const before = tokens
                      .slice(0, n)
                      .join('')
                      .match(/[“‘]+$/u)?.[0]
                    return (
                      <span key={n} className="word-group">
                        {before}
                        <button
                          className={speaking === i + '-' + n ? 'voiced' : ''}
                          data-action={'details:' + encodeURIComponent(t)}
                          onClick={() => {
                            stop()
                            mark(i)
                          }}
                        >
                          {t}
                        </button>
                        {after}
                      </span>
                    )
                  })}
                </div>
                {visible && <p>{meaning}</p>}
                <div className="line-actions">
                  <button
                    className="icon"
                    aria-label={'Listen to line ' + (i + 1)}
                    onClick={() => (speaking ? stop() : void listen(i, false))}
                  >
                    <Icon name={speaking.startsWith(i + '-') ? 'Pause' : 'Volume2'} size={17} />
                  </button>
                  {!en && (
                    <button
                      className="text"
                      aria-pressed={visible}
                      onClick={() => {
                        mark(i)
                        setShown(visible ? shown.filter((n) => n !== i) : [...shown, i])
                      }}
                    >
                      {visible ? 'Hide' : 'Meaning'}
                    </button>
                  )}
                  <button
                    className="text"
                    onClick={() => {
                      mark(i)
                      analyze(text)
                    }}
                  >
                    <Icon name="Languages" size={16} />
                    Explore
                  </button>
                  <ClipButton clip={{ hanzi: text, pinyin: py, english: meaning, tokens }} compact />
                </div>
              </div>
            </section>
          )
        })}
      </div>
      <div className="split flex-wrap reader-end">
        <button
          className="secondary"
          onClick={() => {
            stop()
            updateStory(id, {
              place: item.finished ? 0 : lines.length - 1,
              finished: !item.finished,
              recent: Date.now(),
            })
          }}
        >
          <Icon name={item.finished ? 'CircleCheck' : 'Check'} size={17} />
          {item.finished ? 'Finished · Mark unread' : 'Mark as read'}
        </button>
        <button
          className="primary"
          onClick={() => {
            stop()
            start(
              readingChecks(page).map((key: string) => ['Reading', key]),
              'Reading check',
            )
          }}
        >
          Reading check <Icon name="ArrowRight" size={17} />
        </button>
      </div>
      <section className="study-words">
        <h2>Story vocabulary</h2>
        <p>
          {list.length} words · {fresh.length} new
        </p>
        <div className="flex flex-wrap">
          {list.map((w) => (
            <button
              className="chip"
              key={w.hanzi}
              data-action={'details:' + encodeURIComponent(w.hanzi)}
              onClick={stop}
            >
              <span className="zh" lang="zh-Hans">
                {w.hanzi}
              </span>
              {w.pinyin}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap mt-4">
          <button
            className="secondary"
            onClick={() => {
              stop()
              createDeck(list)
            }}
          >
            <Icon name="Plus" size={16} />
            Add to deck
          </button>
          <button
            className="text"
            onClick={() => {
              stop()
              cards(fresh.length ? fresh : list)
            }}
          >
            {fresh.length ? 'Review new words' : 'Review words'}
            <Icon name="ArrowRight" size={16} />
          </button>
        </div>
      </section>
      {next && (
        <a className="row" href={'#library/' + next.id}>
          <Glyph name="BookOpenText" />
          <span className="grow">
            <small>Read next</small>
            <strong>{next.title}</strong>
          </span>
          <Icon name="ArrowRight" />
        </a>
      )}
    </div>
  )
}
