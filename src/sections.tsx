import React, { useEffect, useState } from 'react'
import { Icon, Glyph, Heading, Save, Sound, type Word } from './components'
import { levels, legacy } from '../public/levels.js'
import { words, patterns } from '../public/lessons.js'
import { play, stopAudio, hasRecording } from '../public/audio.js'
import {
  state,
  day,
  activityTotals,
  deck,
  learningStatus,
  search,
  shuffle,
  skills,
} from '../public/study.js'
import { readings } from '../public/readings.js'
import { strokes } from '../public/strokes.js'
import { grammar, pairs, tonePairs } from '../public/material.js'
import { reviewSet, start } from '../public/sessions.js'
import { createDeck } from '../public/flash.js'
import { cards } from '../public/app.js'
import { toast } from '../public/ui.js'

const tags: Record<string, number> = levels
const levelOne = words.filter((w) => tags[w.hanzi] === 1)
const links = [
  ['level', 'HSK 1', '300 words · Current syllabus', 'GraduationCap', ''],
  ['legacy', 'HSK 1 · Legacy', '150 words · Previous syllabus', 'BookOpen', 'blue'],
  ['grammar', 'Grammar', '34 lessons with practice', 'BookOpenText', 'clay'],
  ['level2', 'HSK 2 · Preview', '14 words · Next steps', 'Layers', 'gold'],
]
const guides = [
  ['121', 'Chinese phonetics', 'Headphones', 'clay'],
  ['123', 'Chinese writing', 'Brush', 'blue'],
  ['107', 'Chinese syntax', 'Rows3', 'gold'],
  ['113', 'Sentence patterns', 'Languages', ''],
  ['115', 'Introduction to Sinology', 'ScrollText', 'clay'],
]
const known = (w: Word) => state.reviews['Words|' + w.hanzi]
const topicList = [...new Set(levelOne.map((w) => w.topic))]
const topicLink = (name: string) => '#courses/topic/' + encodeURIComponent(name)

function Back({ practice = false }) {
  return (
    <a className="back text" href={practice ? '#practice' : '#courses'}>
      <Icon name="ArrowLeft" size={16} />
      {practice ? 'Practice' : 'Learn'}
    </a>
  )
}
function Filter({
  tabs,
  value,
  onChange,
}: {
  tabs: string[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button
          key={t}
          className={value === t ? 'active' : ''}
          aria-pressed={value === t}
          onClick={() => onChange(t)}
        >
          {t}
        </button>
      ))}
    </div>
  )
}
export function HskPath() {
  const count = levelOne.filter(known).length
  const next = levelOne.find((w) => !known(w))
  const due = levelOne.filter((w) => known(w)?.due <= Date.now()).length
  return (
    <div className="panel path">
      <div className="grow stack">
        <div className="split">
          <strong>
            HSK 1{' '}
            <span className="small">
              {' '}
              · {count} of {levelOne.length} studied
            </span>
          </strong>
          <span className="py">{Math.round((100 * count) / levelOne.length)}%</span>
        </div>
        <progress
          aria-label="HSK 1 vocabulary studied"
          className="track"
          max={levelOne.length}
          value={count}
        />
        <small>
          {next ? 'Next topic · ' + next.topic : 'All topics visited'} · {due} due for review
        </small>
      </div>
      <a className="secondary" href={next ? topicLink(next.topic) : '#courses/level'}>
        {next ? 'Explore topic' : 'Browse words'} <Icon name="ArrowRight" size={16} />
      </a>
    </div>
  )
}

export function Learn() {
  const [, section, topic] = location.hash.split('/')
  if (section === 'read') return <Reader id={topic} />
  if (section === 'grammar') return <Grammar />
  if (section === 'level') return <Vocabulary title="HSK 1" sub="HSK 3.0" list={levelOne} />
  if (section === 'legacy')
    return (
      <Vocabulary
        title="HSK 1"
        sub="HSK 2.0 · Legacy"
        list={legacy.map((h) => words.find((w) => w.hanzi === h)!).filter(Boolean)}
      />
    )
  if (section === 'level2')
    return (
      <Vocabulary
        title="HSK 2"
        sub="HSK 3.0 · Preview"
        list={words.filter((w) => tags[w.hanzi] === 2)}
      />
    )
  const name = topicList.find((t) => encodeURIComponent(t) === topic)
  if (section === 'topic' && name)
    return (
      <Vocabulary title={name} sub="Vocabulary by topic" list={words.filter((w) => w.topic === name)} />
    )
  return (
    <>
      <Heading
        label="Mandarin foundations"
        title="Learn"
        text="Build your vocabulary and see how words fit together."
      />
      <div className="grid list">
        {links.map(([key, title, n, i, c]) => (
          <a key={key} className="row" href={'#courses/' + key}>
            <Glyph name={i} color={c} />
            <span className="grow">
              <strong>{title}</strong>
              <small>{n}</small>
            </span>
            <Icon name="ChevronRight" size={17} />
          </a>
        ))}
      </div>
      <section className="group course-list">
        <div className="split">
          <h2>Vocabulary by topic</h2>
          <small>{topicList.length} topics</small>
        </div>
        <div className="topics">
          {topicList.map((t) => {
            const list = words.filter((w) => w.topic === t)
            const n = list.filter(known).length
            return (
              <a className="topic" key={t} href={topicLink(t)}>
                <span className="zh" lang="zh-Hans">
                  {list.find((w) => w.hanzi.length === 1)?.hanzi || list[0].hanzi.slice(0, 1)}
                </span>
                <span className="grow">
                  <strong>{t}</strong>
                  <small>
                    {n} / {list.length} studied
                  </small>
                </span>
                <Icon name="ChevronRight" size={16} />
              </a>
            )
          })}
        </div>
      </section>
      <ReadingList />
      <section className="group course-list">
        <h2>Study guides</h2>
        <div className="grid list">
          {guides.map(([code, title, i, col]) => (
            <button key={code} className="row" data-action={'guide:' + code}>
              <Glyph name={i} color={col} />
              <strong className="grow">{title}</strong>
              <Icon name="ChevronRight" size={16} />
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

function Vocabulary({ title, sub, list }: { title: string; sub: string; list: Word[] }) {
  const [q, setQ] = useState(''),
    [status, setStatus] = useState('All'),
    [sort, setSort] = useState('Default')
  const [pinyin, setPinyin] = useState(true),
    [english, setEnglish] = useState(true),
    [picks, setPicks] = useState<string[]>([])
  const [playing, setPlaying] = useState('')
  const [track] = useState(() => ({ id: 0 }))
  const entries: Word[] = deck()
  const pool = list.map((w) => entries.find((item) => item.hanzi === w.hanzi) || w)
  const results: Word[] = search(
    pool.filter((w) => status === 'All' || learningStatus(w.hanzi) === status),
    q,
  )
  if (sort !== 'Default')
    results.sort((a, b) =>
      sort === 'Pinyin'
        ? a.pinyin.localeCompare(b.pinyin, 'en')
        : a.english.localeCompare(b.english, 'en'),
    )
  const batch = picks.length ? pool.filter((w) => picks.includes(w.hanzi)) : results
  function stop() {
    track.id++
    stopAudio()
    setPlaying('')
  }
  useEffect(
    () => () => {
      track.id++
      stopAudio()
    },
    [track],
  )
  useEffect(() => {
    stop()
  }, [q, status, sort])
  async function playlist() {
    if (playing) {
      stop()
      return
    }
    const token = ++track.id
    const items = batch.filter((w) => hasRecording(w.hanzi))
    if (items.length !== batch.length) toast('Playing available recordings only.')
    for (const w of items) {
      if (token !== track.id) return
      setPlaying(w.hanzi)
      if (!(await play(w.hanzi))) break
      await new Promise((r) => setTimeout(r, 650))
    }
    if (token === track.id) setPlaying('')
  }
  function toggle(h: string) {
    stop()
    setPicks(picks.includes(h) ? picks.filter((t) => t !== h) : [...picks, h])
  }
  const current = list.filter(known).length
  return (
    <>
      <Back />
      <Heading label={sub} title={title} text={list.length + ' words · ' + current + ' studied'}>
        <button
          className="primary"
          disabled={!batch.length}
          onClick={() => {
            stop()
            cards(batch)
          }}
        >
          <Icon name="Layers" size={18} />
          {picks.length ? 'Practice selected' : 'Practice words'}
        </button>
      </Heading>
      <section className="stack">
        <div className="v-controls">
          <label className="lookup">
            <Icon name="Search" />
            <input
              type="search"
              placeholder="Hanzi, Pinyin or English"
              aria-label="Find in list"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <div className="entry">
            <select aria-label="Sort words" value={sort} onChange={(e) => setSort(e.target.value)}>
              {['Default', 'Pinyin', 'English'].map((t) => (
                <option value={t} key={t}>
                  {t === 'Default' ? 'Original order' : t}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="split wrap-tools">
          <Filter tabs={['All', 'New', 'Learning', 'Mastered']} value={status} onChange={setStatus} />
          <div className="flex switches">
            <label>
              <input type="checkbox" checked={pinyin} onChange={() => setPinyin(!pinyin)} /> Pinyin
            </label>
            <label>
              <input type="checkbox" checked={english} onChange={() => setEnglish(!english)} /> Meaning
            </label>
          </div>
        </div>
        {(readings as Reading[])
          .filter((r) => r.topic === title)
          .map((r) => (
            <a className="row" href={'#courses/read/' + r.id} key={r.id}>
              <Glyph name="BookOpenText" color="gold" />
              <span className="grow">
                <strong>{r.title}</strong>
                <small>Read these words in context</small>
              </span>
              <Icon name="ArrowRight" size={17} />
            </a>
          ))}
        <div className="table-panel">
          <div className="list-actions">
            <small>{picks.length ? picks.length + ' selected' : results.length + ' results'}</small>
            {picks.length > 0 && (
              <button
                className="text"
                onClick={() => {
                  stop()
                  setPicks([])
                }}
              >
                Clear
              </button>
            )}
            <button className="text" disabled={!batch.length} onClick={playlist}>
              <Icon name={playing ? 'Pause' : 'Play'} size={15} />
              {playing ? 'Stop' : picks.length ? 'Listen' : 'Play all'}
            </button>
            <button
              className="text"
              disabled={!batch.length}
              onClick={() => {
                stop()
                createDeck(batch)
              }}
            >
              <Icon name="Plus" size={15} />
              Deck
            </button>
          </div>
          {results.map((w) => (
            <div className={'vocab-row' + (playing === w.hanzi ? ' speaking' : '')} key={w.hanzi}>
              <input
                type="checkbox"
                aria-label={'Select ' + w.hanzi}
                checked={picks.includes(w.hanzi)}
                onChange={() => toggle(w.hanzi)}
              />
              <button
                className="vocab-cell"
                onClick={stop}
                data-action={'details:' + encodeURIComponent(w.hanzi)}
              >
                <span className="zh" lang="zh-Hans">
                  {w.hanzi}
                </span>
                {pinyin && <span className="py">{w.pinyin}</span>}
                {english && <span>{w.english}</span>}
              </button>
              <small className={'stage ' + learningStatus(w.hanzi)}>{learningStatus(w.hanzi)}</small>
              <Sound w={w} />
              <Save w={w} />
            </div>
          ))}
          {!results.length && <p className="empty">No matching words. Try another search or filter.</p>}
        </div>
      </section>
      {picks.length > 0 && (
        <div className="selection-bar">
          <strong>{picks.length} selected</strong>
          <button
            className="text"
            onClick={() => {
              stop()
              createDeck(batch)
            }}
          >
            Save deck
          </button>
          <button
            className="primary"
            onClick={() => {
              stop()
              cards(batch)
            }}
          >
            Practice
          </button>
        </div>
      )}
    </>
  )
}

function Grammar() {
  const [q, setQ] = useState('')
  const list = grammar.filter((g) => g.join(' ').toLowerCase().includes(q.toLowerCase().trim()))
  return (
    <>
      <Back />
      <Heading
        label="HSK 1"
        title="Grammar"
        text="Explore one pattern at a time, then try it in a new sentence."
      >
        <button
          className="primary"
          disabled={!list.length}
          onClick={() => start(shuffle(list.map((g) => ['Grammar', g[0]])).slice(0, 8), 'Grammar')}
        >
          Quick practice <Icon name="ArrowRight" size={17} />
        </button>
      </Heading>
      <div className="stack">
        <label className="lookup">
          <Icon name="Search" />
          <input
            type="search"
            aria-label="Find grammar"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a pattern, e.g. 吗"
          />
        </label>
        {list.map(([key, name, pattern, note, example, py, en]) => (
          <details className="lesson panel" key={key}>
            <summary>
              <span className="grow">
                <strong>{name}</strong>
                <small>{pattern}</small>
              </span>
              {state.reviews['Grammar|' + key]?.level > 0 && <Icon name="CircleCheck" />}
              <Icon name="ChevronRight" />
            </summary>
            <p>{note}</p>
            <div className="lesson-example">
              <span lang="zh-Hans" className="zh">
                {example}
              </span>
              <span className="py">{py}</span>
              <p>{en}</p>
            </div>
            <button className="secondary" onClick={() => start([['Grammar', key]], 'Grammar')}>
              Try this pattern <Icon name="ArrowRight" size={16} />
            </button>
          </details>
        ))}
        {!list.length && <p>No matching lessons.</p>}
      </div>
    </>
  )
}

function reviewTitle(mode: string, id: string | number) {
  if (mode === 'Sentences') return patterns[Number(id)]?.en
  if (mode === 'Tones') return String(id).slice(0, -1) + ' · Tone ' + String(id).slice(-1)
  if (mode === 'Tone pairs')
    return id + ' · ' + (tonePairs as Record<string, string>)[id]?.split('').join(' + ')
  if (mode === 'Reading') return readings.find((r) => r.id === id)?.title
  if (mode === 'Grammar') return grammar.find((g) => g[0] === id)?.[1]
  if (mode === 'Confusing words')
    return pairs
      .find((p) => p[0] === id || p[3] === id)
      ?.filter((_, i) => i === 0 || i === 3)
      .join(' / ')
  const w = deck().find((v) => v.hanzi === id)
  return w ? w.hanzi + ' · ' + w.english : id
}
function Mistakes() {
  const items = reviewSet()
  const [filter, setFilter] = useState('All')
  const categories = ['All', ...new Set(items.map(([k]) => k))]
  const active = categories.includes(filter) ? filter : 'All'
  const results = items.filter(([kind]) => active === 'All' || active === kind)
  return (
    <>
      <Back practice />
      <Heading
        label="Targeted review"
        title="Mistake Notebook"
        text="A correct first try clears the item. Handwriting stays in Progress."
      >
        <button
          disabled={!results.length}
          className="primary"
          onClick={() => start(results.slice(0, 12), 'Review mistakes')}
        >
          Review {Math.min(12, results.length) || ''} <Icon name="RotateCcw" size={16} />
        </button>
      </Heading>
      {items.length ? (
        <div className="stack">
          <Filter value={active} onChange={setFilter} tabs={categories} />
          <div className="grid list">
            {results.map(([kind, id]) => {
              const errors = state.log.filter((a) => a.kind === kind && a.id === id && !a.right)
              const last = errors.at(-1)!
              const wrong =
                kind === 'Tones'
                  ? 'Tone ' + last.answer
                  : kind === 'Confusing words' ||
                      kind === 'Grammar' ||
                      kind === 'Reading' ||
                      kind === 'Tone pairs'
                    ? last.answer
                    : ''
              return (
                <button
                  key={kind + '|' + id}
                  className="row"
                  onClick={() => start([[kind, id]], 'Review mistake')}
                >
                  <span className="grow">
                    <small>
                      {kind} · {last.date}
                    </small>
                    <strong>{reviewTitle(kind, id)}</strong>
                    <small>
                      {errors.length} {errors.length === 1 ? 'miss' : 'misses'}
                      {wrong ? ' · Last choice ' + wrong : ''}
                    </small>
                  </span>
                  <Icon name="RotateCcw" size={17} />
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="panel stack">
          <Icon name="CircleCheck" size={28} />
          <h2>All caught up</h2>
          <p>Missed questions from your study sessions will appear here.</p>
        </div>
      )}
    </>
  )
}

const highlighted: Record<string, number[]> = {
  人: [0],
  入: [1],
  太: [3],
  本: [4],
  日: [2],
  目: [2, 3],
  卖: [0, 1],
  他: [0, 1],
  她: [0, 1, 2],
  天: [2],
  夫: [2],
  土: [2],
  士: [0],
  永: [0],
  未: [1],
  末: [0],
  问: [3, 4, 5],
  间: [3, 4, 5, 6],
  右: [1],
  石: [1],
  千: [0],
  干: [0],
  百: [0],
  牛: [3],
  午: [3],
}
function Contrast({ h }: { h: string }) {
  const data = (strokes as Record<string, { strokes: string[] }>)[h]
  return (
    <button
      className="zh"
      lang="zh-Hans"
      aria-label={h}
      title="Show stroke order"
      data-action={'char:' + h}
    >
      <svg className="contrast" aria-hidden="true" viewBox="0 0 1024 1024">
        <g transform="translate(0 900) scale(1 -1)" fill="currentColor">
          {data.strokes.map((d, i) => (
            <path key={i} d={d} className={highlighted[h]?.includes(i) ? 'accent' : ''} />
          ))}
        </g>
      </svg>
    </button>
  )
}
export function ExtraPractice() {
  if (location.hash !== '#practice/pairs') return <Mistakes />
  const exercises = pairs.flatMap((p) => [p[0], p[3]])
  const trouble = (p: string[]) =>
    state.log.filter(
      (r) => r.kind === 'Confusing words' && !r.right && (r.id === p[0] || r.id === p[3]),
    ).length
  return (
    <>
      <Back practice />
      <Heading
        label="Character contrasts"
        title="Confusing words"
        text="Compare the highlighted strokes. Tap a character to see how it’s written."
      >
        <button
          className="primary"
          onClick={() =>
            start(
              shuffle(exercises)
                .slice(0, 10)
                .map((h: string) => ['Confusing words', h]),
              'Confusing words',
            )
          }
        >
          Practice 10 <Icon name="ArrowRight" size={17} />
        </button>
      </Heading>
      <div className="grid list">
        {[...pairs]
          .sort((a, b) => trouble(b) - trouble(a))
          .map((pair) => (
            <article key={pair[0]} className="panel stack comparison">
              <div className="duo">
                {[0, 3].map((i) => (
                  <div key={i}>
                    <Contrast h={pair[i]} />
                    <div className="center">
                      <span className="py">{pair[i + 1]}</span>
                      {hasRecording(pair[i]) && (
                        <button
                          data-action={'hear:' + encodeURIComponent(pair[i])}
                          className="say"
                          aria-label={'Play ' + pair[i]}
                        >
                          <Icon name="Volume2" size={16} />
                        </button>
                      )}
                    </div>
                    <small>{pair[i + 2]}</small>
                  </div>
                ))}
              </div>
              <p>{pair[6]}</p>
              <button
                className="text"
                onClick={() =>
                  start(
                    shuffle([pair[0], pair[3]]).map((h: string) => ['Confusing words', h]),
                    'Confusing words',
                  )
                }
              >
                Practice pair <Icon name="ArrowRight" size={16} />
              </button>
            </article>
          ))}
      </div>
    </>
  )
}

const percent = (n: number, d: number) => (d ? Math.round((n / d) * 100) + '%' : '—')
function duration(seconds: number) {
  if (seconds < 60) return seconds + 's'
  const minutes = Math.floor(seconds / 60)
  return minutes < 60
    ? minutes + 'm ' + (seconds % 60) + 's'
    : Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm'
}
export function Progress() {
  const log = state.log
  const totals: Record<string, { attempts: number; seconds: number; right: number }> = activityTotals()
  const [period, setPeriod] = useState('7 days')
  const n = period === '7 days' ? 7 : period === '30 days' ? 30 : 365
  const dateAt = (offset: number) => {
    const d = new Date()
    d.setDate(d.getDate() - offset)
    return d
  }
  const dates = Array.from({ length: 365 }, (_, i) => dateAt(364 - i))
  const days = dates.slice(-n)
  const all = days.map((d) => totals[day(d)])
  const attempts = all.reduce((v, row) => v + (row?.attempts || 0), 0)
  const correct = all.reduce((v, row) => v + (row?.right || 0), 0)
  const seconds = all.reduce((v, row) => v + (row?.seconds || 0), 0)
  const recent = log.filter((row) => row.date >= day(days[0]))
  const studied = levelOne.filter(known).length
  const mastered = levelOne.filter((w) => learningStatus(w.hanzi) === 'Mastered').length
  const week = dates.slice(-7)
  const max = Math.max(1, ...week.map((d) => totals[day(d)]?.attempts || 0))
  const due = levelOne.filter((w) => known(w)?.due <= Date.now()).length
  const missed = reviewSet()
  const mixups = recent.filter((r) => !r.right && r.kind === 'Tones' && r.answer)
  const swaps = new Map<string, number>()
  for (const m of mixups) {
    const label = 'Tone ' + String(m.id).at(-1) + ' heard as ' + m.answer
    swaps.set(label, (swaps.get(label) || 0) + 1)
  }
  const difficult = topicList
    .map((topic) => {
      const vocab = new Set(words.filter((w) => w.topic === topic).map((w) => w.hanzi))
      const rows = recent.filter(
        (a) => ['Words', 'Dictation'].includes(a.kind) && vocab.has(String(a.id)),
      )
      return { topic, misses: rows.filter((a) => !a.right).length, total: rows.length }
    })
    .filter((row) => row.misses > 0)
    .sort((a, b) => b.misses - a.misses)
    .slice(0, 3)
  const weakest = [...swaps].sort((a, b) => b[1] - a[1])[0]
  return (
    <>
      <Heading
        label="Study history"
        title="Progress"
        text="Track active practice, recall and vocabulary coverage."
      >
        <button className="secondary" data-action="activity">
          <Icon name="Settings" size={17} />
          Data &amp; account
        </button>
      </Heading>
      <div className="stack">
        <Filter tabs={['7 days', '30 days', '1 year']} value={period} onChange={setPeriod} />
        <div className="summary totals text-center">
          <div>
            <strong>{duration(seconds)}</strong>
            <small>Active study</small>
          </div>
          <div>
            <strong>{all.filter((v) => v?.attempts).length}</strong>
            <small>Study days</small>
          </div>
          <div>
            <strong>{percent(correct, attempts)}</strong>
            <small>First try · {attempts} attempts</small>
          </div>
        </div>
        <div className="grid list">
          <article className="panel stack">
            <h2>First tries by skill</h2>
            {skills.map((k) => {
              const items = recent.filter((a) => a.kind === k)
              const right = items.filter((a) => a.right).length
              return (
                <div key={k}>
                  <div className="split">
                    <span>{k}</span>
                    <small>
                      {items.length
                        ? right + ' / ' + items.length + ' · ' + percent(right, items.length)
                        : '—'}
                    </small>
                  </div>
                  <progress className="track" aria-label={k} max={items.length || 1} value={right} />
                </div>
              )
            })}
            <small>
              Skill details use the latest 3,000 attempts. Time counts up to five active minutes per
              question from version 2 onward.
            </small>
          </article>
          <div className="stack">
            <article className="panel stack">
              <h2>Last seven days</h2>
              <div className="week">
                {week.map((d) => {
                  const number = totals[day(d)]?.attempts || 0
                  return (
                    <div key={day(d)} className="flex flex-col justify-end">
                      <small>{number}</small>
                      <div
                        className={'daybar' + (number ? ' filled' : '')}
                        style={{ height: Math.max(3, (90 * number) / max) }}
                      />
                      <small>{d.toLocaleDateString('en-US', { weekday: 'short' })}</small>
                    </div>
                  )
                })}
              </div>
            </article>
            <article className="panel stack">
              <div className="split">
                <h2>HSK 1</h2>
                <a href="#courses/level" className="text">
                  Word list <Icon name="ArrowRight" size={16} />
                </a>
              </div>
              <p>
                {studied} of 300 words studied · {mastered} mastered
              </p>
              <progress className="track" aria-label="HSK 1 words studied" value={studied} max={300} />
              <small>
                {due} due now ·{' '}
                {new Set(log.filter((a) => a.kind === 'Writing' && a.right).map((a) => a.id)).size}{' '}
                distinct characters written correctly in recent practice
              </small>
              <button className="secondary" data-action="mistakes">
                <Icon name="History" size={18} />
                Mistake Notebook · {missed.length}
              </button>
              {weakest && (
                <button data-action="tones" className="text">
                  {weakest[0]} · {weakest[1]}× <Icon name="ArrowRight" size={16} />
                </button>
              )}
            </article>
          </div>
        </div>
        {difficult.length > 0 && (
          <article className="panel stack">
            <h2>Topics to revisit</h2>
            <small>
              Flashcard and dictation misses in the selected period. Choose a topic to review its
              vocabulary.
            </small>
            <div className="topics">
              {difficult.map(({ topic, misses, total }) => (
                <a key={topic} className="topic" href={topicLink(topic)}>
                  <span className="grow">
                    <strong>{topic}</strong>
                    <small>
                      {misses} missed in {total} attempts
                    </small>
                  </span>
                  <Icon name="ChevronRight" size={16} />
                </a>
              ))}
            </div>
          </article>
        )}
        <article className="panel stack">
          <div className="split">
            <h2>Study calendar</h2>
            <small>Last 365 days</small>
          </div>
          <div
            className="calendar"
            ref={(el) => {
              if (el) el.scrollLeft = el.scrollWidth
            }}
          >
            <div className="heatmap">
              {dates.map((d, i) => {
                const row = totals[day(d)]
                const label =
                  day(d) + ' · ' + (row?.attempts || 0) + ' attempts · ' + duration(row?.seconds || 0)
                return (
                  <button
                    key={day(d)}
                    style={i === 0 ? { gridRow: ((d.getDay() + 6) % 7) + 1 } : undefined}
                    data-heat={!row ? 0 : row.attempts < 5 ? 1 : row.attempts < 15 ? 2 : 3}
                    aria-label={label}
                    title={label}
                    onClick={() => toast(label)}
                  />
                )
              })}
            </div>
          </div>
          <div className="legend">
            <small>Fewer attempts</small>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} data-heat={i} />
            ))}
            <small>More</small>
          </div>
        </article>
      </div>
    </>
  )
}

type Reading = {
  id: string
  title: string
  topic: string
  question: string
  answer: string
  other: string
  evidence: number
  lines: { tokens: string[]; en: string; py: string }[]
}
function vocabulary(page: Reading) {
  const tokens = [...new Set(page.lines.flatMap((row) => row.tokens))]
  return levelOne.filter((w) => tokens.includes(w.hanzi))
}
function ReadingList() {
  return (
    <section className="group course-list">
      <h2>Guided reading</h2>
      <div className="grid list">
        {(readings as Reading[]).map((r) => {
          const list = vocabulary(r)
          return (
            <a key={r.id} className="row" href={'#courses/read/' + r.id}>
              <Glyph name="BookOpenText" color="gold" />
              <span className="grow">
                <strong>{r.title}</strong>
                <small>
                  {r.topic} · {list.filter(known).length} / {list.length} words studied
                </small>
              </span>
              <Icon
                name={state.reviews['Reading|' + r.id]?.level ? 'CircleCheck' : 'ChevronRight'}
                size={17}
              />
            </a>
          )
        })}
      </div>
    </section>
  )
}
function Reader({ id }: { id: string }) {
  const [py, setPy] = useState(true),
    [en, setEn] = useState(false)
  const r = (readings as Reading[]).find((page) => page.id === id) || (readings[0] as Reading)
  const list = vocabulary(r)
  const fresh = list.filter((w) => !known(w))
  return (
    <>
      <Back />
      <Heading
        label={'Guided reading · ' + r.topic}
        title={r.title}
        text="Tap a word to hear it, see its meaning or save it."
      >
        <button className="secondary" onClick={() => cards(fresh.length ? fresh : list)}>
          {fresh.length ? 'Study ' + fresh.length + ' new words' : 'Review words'}
        </button>
      </Heading>
      <article className="panel reader">
        <div className="split wrap-tools">
          <span className="small">
            {list.length - fresh.length} of {list.length} words studied
          </span>
          <div className="flex switches">
            <label>
              <input type="checkbox" checked={py} onChange={() => setPy(!py)} /> Pinyin
            </label>
            <label>
              <input type="checkbox" checked={en} onChange={() => setEn(!en)} /> Translation
            </label>
          </div>
        </div>
        {r.lines.map(({ tokens, py: reading, en: translation }, i) => (
          <div className="reader-line" key={i}>
            <div className="zh" lang="zh-Hans">
              {tokens.map((t, j) =>
                list.some((w) => w.hanzi === t) ? (
                  <button
                    key={j}
                    data-action={'details:' + encodeURIComponent(t)}
                    className={fresh.some((w) => w.hanzi === t) ? 'fresh' : ''}
                  >
                    {t}
                  </button>
                ) : (
                  t
                ),
              )}
            </div>
            {py && <p className="py">{reading}</p>}
            {en && <p>{translation}</p>}
          </div>
        ))}
        <div className="split wrap-tools">
          <small>Dotted words are new.</small>
          <button className="primary" onClick={() => start([['Reading', r.id]], 'Reading check')}>
            Check understanding <Icon name="ArrowRight" size={16} />
          </button>
        </div>
      </article>
    </>
  )
}
