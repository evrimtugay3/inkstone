import React, { useState, useEffect, useRef } from 'react'
import { day, state, preferences, normalize, deck } from '../public/study.js'
import { levels, wordKey } from '../public/levels.js'
import { readingSummary, eligibleTime } from '../public/reading-log.js'
import { completeReading, shelfItem } from '../public/collection.js'
import { warmupWords, editionKeys } from '../public/shelves.js'
import { readings } from '../public/readings.js'
import { start } from '../public/sessions.js'
import { Icon, Heading, type Word } from './components'
import type { Story } from './books'

const activity = '#library/activity'
const summary = () => readingSummary(state.readingDays, day())
const numbers = (n: number, word: string) => n + ' ' + word + (n === 1 ? '' : 's')
const speedLabel = (value: number | null) => (value ? value + ' chars/min' : 'No timed reads')
const dateLabel = (date: string, style: 'weekday' | 'short') =>
  new Date(date + 'T12:00:00').toLocaleDateString(
    'en-US',
    style === 'weekday' ? { weekday: 'narrow' } : { month: 'short', day: 'numeric' },
  )

export function ReadingPulse() {
  const { streak, speed, week, active, weekReads } = summary()
  return (
    <a className="reading-pulse" href={activity}>
      <span className="pulse-week" aria-label="Last seven days">
        {week.map((d) => (
          <span key={d} title={dateLabel(d, 'short')} className={active.has(d) ? 'read' : ''}>
            {active.has(d) ? <Icon name="Check" size={13} /> : dateLabel(d, 'weekday')}
          </span>
        ))}
      </span>
      <span className="grow">
        <strong>{streak ? streak + '-day reading streak' : 'Reading progress'}</strong>
        <small>
          {weekReads
            ? numbers(weekReads, 'read') + ' this week'
            : 'Finish a reading to start a streak'}
          {speed ? ' · ' + speedLabel(speed) : ''}
        </small>
      </span>
      <span className="pulse-open">View activity</span>
      <Icon name="ChevronRight" size={17} />
    </a>
  )
}

const byId = new Map(readings.map((page) => [page.id, page]))
const occurrences = new Map<string, { id: string; line: number }[]>()
for (const page of readings)
  page.lines.forEach((line: { tokens: string[] }, n: number) => {
    for (const key of new Set<string>(editionKeys(page, line.tokens))) {
      if (!levels[key]) continue
      const list = occurrences.get(key) ?? []
      if (list.at(-1)?.id !== page.id) list.push({ id: page.id, line: n + 1 })
      occurrences.set(key, list)
    }
  })
export function ReadingActivity() {
  const { streak, speed, week, active, weekReads, characters, samples } = summary()
  const [level, setLevel] = useState<number>(preferences().level)
  const [filter, setFilter] = useState('Unseen')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(12)
  const words = deck().filter((w) => levels[wordKey(w)] === level)
  const seen = (w: Word) => occurrences.get(wordKey(w))?.some((o) => shelfItem(o.id).finished)
  const total = words.filter(seen).length
  const q = normalize(query.trim())
  const rows = words.filter(
    (w) =>
      (filter === 'All words' || (filter === 'Seen') === !!seen(w)) &&
      (!q || normalize([w.hanzi, w.traditional, w.pinyin, w.english].join(' ')).includes(q)),
  )
  return (
    <div className="reading-activity">
      <a href="#library" className="back text">
        <Icon name="ArrowLeft" size={15} /> Library
      </a>
      <Heading
        label="Library"
        title="Reading activity"
        text="Finish a text to count the day. Time a read to track your pace."
      />
      <div className="ra-panels">
        <section className="ra-week">
          <div className="eyebrow">Last 7 days</div>
          <h2>{streak ? streak + '-day streak' : 'Start a reading streak'}</h2>
          <div className="ra-days">
            {week.map((d) => (
              <div key={d} className={active.has(d) ? 'read' : ''} title={dateLabel(d, 'short')}>
                <small>{dateLabel(d, 'weekday')}</small>
                <span>{active.has(d) ? <Icon name="Check" size={17} /> : Number(d.slice(-2))}</span>
              </div>
            ))}
          </div>
          <p>
            {weekReads
              ? numbers(weekReads, 'reading') + ' · ' + numbers(characters, 'character')
              : 'Mark a text as read to fill in today.'}
          </p>
        </section>
        <section>
          <div className="eyebrow">Reading speed</div>
          <h2>{speedLabel(speed)}</h2>
          {samples.length ? (
            <>
              <p>Based on {numbers(samples.length, 'timed read')}. Chinese characters only.</p>
              {samples.map((s) => (
                <a key={s.id + s.date} className="ra-log" href={'#library/' + s.id}>
                  <small>{dateLabel(s.date, 'short')}</small>
                  <span className="grow">{byId.get(s.id)?.title}</span>
                  <strong>{s.speed}</strong>
                </a>
              ))}
            </>
          ) : (
            <>
              <p>
                Choose “Time reading” in a book. Pause for a break, then finish at the end of the
                text.
              </p>
              <a className="secondary" href="#library/all">
                Choose a book <Icon name="ArrowRight" size={16} />
              </a>
            </>
          )}
        </section>
      </div>
      <section className="ra-vocab">
        <div className="split flex-wrap">
          <h2>Words in finished readings</h2>
          <div className="tabs">
            {[1, 2].map((n) => (
              <button
                key={n}
                className={n === level ? 'active' : ''}
                aria-pressed={level === n}
                onClick={() => {
                  setLevel(n)
                  setLimit(12)
                }}
              >
                HSK {n}
              </button>
            ))}
          </div>
        </div>
        <p>
          {total} of {words.length} seen in context. Each word links to a line where it appears.
        </p>
        <progress
          aria-label="Words in finished readings"
          className="track"
          max={words.length}
          value={total}
        />
        <div className="ra-tools">
          <label className="lookup">
            <Icon name="Search" size={17} />
            <input
              type="search"
              placeholder="Hanzi, pinyin or English"
              value={query}
              aria-label="Find a word"
              onChange={(e) => {
                setQuery(e.target.value)
                setLimit(12)
              }}
            />
          </label>
          <select
            aria-label="Reading coverage"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value)
              setLimit(12)
            }}
          >
            {['Unseen', 'Seen', 'All words'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        {rows.slice(0, limit).map((w) => {
          const key = wordKey(w)
          const places = occurrences.get(key)!
          const where =
            places.find((o) => shelfItem(o.id).finished) ??
            places.find(
              (o) => byId.get(o.id)?.course === 'HSK ' + level && !byId.get(o.id)?.series,
            ) ??
            places[0]
          return (
            <div className="ra-word" key={key}>
              <button className="text" data-action={'details:' + encodeURIComponent(key)}>
                <span className="zh" lang="zh-Hans">
                  {w.hanzi}
                </span>
                <small>{w.pinyin}</small>
              </button>
              <span className="grow">{w.english}</span>
              <a href={'#library/' + where.id + '/line-' + where.line}>
                {byId.get(where.id)?.title}
                <Icon name="ArrowRight" size={15} />
              </a>
            </div>
          )
        })}
        {limit < rows.length && (
          <button className="secondary" onClick={() => setLimit(limit + 20)}>
            Show more · {rows.length - limit} left
          </button>
        )}
        {!rows.length && (
          <p>
            {query
              ? 'No matching words.'
              : filter === 'Unseen'
                ? 'All words at this level have appeared in your finished readings.'
                : 'Finish a reading to see its words here.'}
          </p>
        )}
      </section>
    </div>
  )
}

export function Warmup({
  page,
  fresh,
  before,
}: {
  page: Story
  fresh: Word[]
  before?: () => void
}) {
  const words = warmupWords(fresh)
  if (!words.length) return null
  return (
    <button
      className="secondary read-warmup"
      onClick={() => {
        before?.()
        start(
          words.map((w: Word) => ['Words', wordKey(w), 'read']),
          'Before you read',
          undefined,
          () => {
            const target = '#library/' + page.id
            if (location.hash !== target) location.hash = target
            else document.querySelector('.folio section')?.scrollIntoView({ block: 'start' })
          },
        )
      }}
    >
      <Icon name="Layers" size={16} />
      Learn {numbers(words.length, 'word')}
    </button>
  )
}

const timeString = (ms: number) =>
  Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0')
// An explicit stopwatch keeps browsing, previews and background tabs out of pace samples.
export function useReadingTimer(page: Story, chars: number, stop: () => void) {
  const running = useRef<number | null>(null),
    elapsed = useRef(0)
  const [mode, setMode] = useState<'idle' | 'running' | 'paused' | 'done'>('idle')
  const [ms, show] = useState(0)
  const [notice, notify] = useState('')
  const current = () =>
    Math.round(
      elapsed.current + (running.current === null ? 0 : performance.now() - running.current),
    )
  function pause() {
    if (running.current === null) return
    elapsed.current = current()
    running.current = null
    show(elapsed.current)
    setMode('paused')
  }
  function run() {
    stop()
    if (mode !== 'paused') {
      elapsed.current = 0
      show(0)
      document.querySelector('.folio section')?.scrollIntoView({ block: 'start' })
    }
    notify('')
    running.current = performance.now()
    setMode('running')
  }
  function reset() {
    running.current = null
    elapsed.current = 0
    setMode('idle')
    notify('')
    show(0)
  }
  useEffect(() => {
    if (mode !== 'running') return
    const tick = () => {
      show(current())
      if (current() >= 10800000) {
        pause()
        notify('Time limit reached. Reset to try again.')
      }
    }
    const handle = () => {
      if (document.hidden || document.querySelector('dialog[open]')) pause()
    }
    const observer = new MutationObserver(handle)
    const dialog = document.querySelector('dialog')
    if (dialog) observer.observe(dialog, { attributes: true, attributeFilter: ['open'] })
    const id = window.setInterval(tick, 1000)
    document.addEventListener('visibilitychange', handle)
    window.addEventListener('pagehide', pause)
    return () => {
      observer.disconnect()
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', handle)
      window.removeEventListener('pagehide', pause)
    }
  }, [mode])
  const active = mode === 'paused' || mode === 'running'
  function finish() {
    const total = current()
    running.current = null
    const eligible = eligibleTime(page.id, total)
    completeReading(page, eligible ? total : 0)
    setMode('done')
    show(total)
    notify(
      eligible
        ? Math.round((chars * 60000) / total) + ' chars/min · ' + timeString(total)
        : total > 10800000
          ? 'Reading saved. Timer exceeded three hours.'
          : 'Reading saved. Read the full text for at least ' +
            Math.max(5, Math.ceil(chars / 10)) +
            ' seconds to record a pace.',
    )
  }
  const control = active ? (
    <div className="rp-watch">
      <button className="text" onClick={mode === 'running' ? pause : run}>
        <Icon name={mode === 'running' ? 'Pause' : 'Play'} size={14} />
        {mode === 'running' ? 'Pause' : 'Resume'} · {timeString(ms)}
      </button>
      <button className="text" onClick={reset}>
        Reset
      </button>
    </div>
  ) : (
    <button className="text" onClick={run}>
      <Icon name="Clock3" size={15} />
      {mode === 'done' ? 'Time again' : 'Time reading'}
    </button>
  )
  return { active, pause, reset, finish, control, notice }
}
