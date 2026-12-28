import { TestStats } from './exams'
import { questions, skill as testSkill, partFor, paperNumber, formatFor } from '../public/exams.js'
import { Reader, LibraryLink } from './library'
import { voiceQuestions } from '../public/voices.js'
import { practiceSentence } from '../public/collection.js'
import React, { useEffect, useState } from 'react'
import { Icon, Glyph, Heading, Save, Sound, type Word } from './components'
import { wordKey, levels, legacy } from '../public/levels.js'
import { words, patterns } from '../public/lessons.js'
import { play, stopAudio, hasRecording } from '../public/audio.js'
import {
  state,
  preferences,
  day,
  activityTotals,
  deck,
  learningStatus,
  search,
  shuffle,
  skills,
  directionLabels,
  mistakeInfo,
  reviewedCards,
  retrievability,
} from '../public/study.js'
import { cardAccuracy, focusReview, reviewForecast } from '../public/insights.js'
import { readings } from '../public/readings.js'
import { strokes } from '../public/strokes.js'
import { grammar, pairs, tonePairs } from '../public/material.js'
import { usagePairs, usageItem } from '../public/usage.js'
import { reviewSet, start } from '../public/sessions.js'
import { createDeck } from '../public/flash.js'
import { cards } from '../public/app.js'
import { toast } from '../public/ui.js'

const tags: Record<string, number> = levels
const levelOne = words.filter((w) => tags[wordKey(w)] === 1)
const levelTwo = words.filter((w) => tags[wordKey(w)] === 2)
const curriculum = (n: number) => (n === 2 ? levelTwo : levelOne)
const links = [
  ['level', 'HSK 1', '300 words · Current syllabus', 'GraduationCap', ''],
  ['level2', 'HSK 2', '200 words · 125 new characters', 'Layers', 'gold'],
  ['legacy', 'HSK 1 · Legacy', '150 words · Previous syllabus', 'BookOpen', 'blue'],
  ['grammar', 'Grammar', grammar.length + ' lessons with practice', 'BookOpenText', 'clay'],
]
const guides = [
  ['121', 'Chinese phonetics', 'Headphones', 'clay'],
  ['123', 'Chinese writing', 'Brush', 'blue'],
  ['107', 'Chinese syntax', 'Rows3', 'gold'],
  ['113', 'Sentence patterns', 'Languages', ''],
  ['115', 'Introduction to Sinology', 'ScrollText', 'clay'],
]
const known = (w: Word) => state.reviews['Words|' + wordKey(w)]
const topics = (n: number) => [...new Set(curriculum(n).map((w) => w.topic))]
const topicLink = (name: string, level: number) =>
  (level === 2 ? '#courses/topic2/' : '#courses/topic/') + encodeURIComponent(name)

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
  const level = preferences().level
  const pool = curriculum(level)
  const count = pool.filter(known).length
  const next = pool.find((w) => !known(w))
  const due = pool.filter((w) => known(w)?.due <= Date.now()).length
  return (
    <div className="panel path">
      <div className="grow stack">
        <div className="split">
          <strong>
            HSK {level}{' '}
            <span className="small">
              {' '}
              · {count} of {pool.length} studied
            </span>
          </strong>
          <span className="py">{Math.round((100 * count) / pool.length)}%</span>
        </div>
        <progress
          aria-label={'HSK ' + level + ' vocabulary studied'}
          className="track"
          max={pool.length}
          value={count}
        />
        <small>
          {next ? 'Next topic · ' + next.topic : 'All topics visited'} · {due} due for review
        </small>
      </div>
      <a
        className="secondary"
        href={next ? topicLink(next.topic, level) : level === 2 ? '#courses/level2' : '#courses/level'}
      >
        {next ? 'Explore topic' : 'Browse words'} <Icon name="ArrowRight" size={16} />
      </a>
    </div>
  )
}

export function Learn() {
  const [, section, topic] = location.hash.split('/')
  if (section === 'read') return <Reader id={topic} />
  if (section === 'grammar' || section === 'grammar2')
    return <Grammar level={section === 'grammar2' ? 2 : 1} />
  if (section === 'level') return <Vocabulary title="HSK 1" sub="HSK 3.0" list={levelOne} />
  if (section === 'legacy')
    return (
      <Vocabulary
        title="HSK 1"
        sub="HSK 2.0 · Legacy"
        list={legacy.map((h) => words.find((w) => w.hanzi === h)!).filter(Boolean)}
      />
    )
  if (section === 'level2') return <Vocabulary title="HSK 2" sub="HSK 3.0" list={levelTwo} />
  const level =
    section === 'topic2' || section === 'topics2'
      ? 2
      : section === 'topic' || section === 'topics'
        ? 1
        : preferences().level
  const topicList = topics(level)
  const name = topicList.find((t) => encodeURIComponent(t) === topic)
  if ((section === 'topic' || section === 'topic2') && name)
    return (
      <Vocabulary
        title={name}
        sub={'HSK ' + level + ' · Vocabulary by topic'}
        list={curriculum(level).filter((w) => w.topic === name)}
      />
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
          <a
            key={key}
            className="row"
            href={'#courses/' + (key === 'grammar' && level === 2 ? 'grammar2' : key)}
          >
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
        <Filter
          tabs={['HSK 1', 'HSK 2']}
          value={'HSK ' + level}
          onChange={(v) => {
            location.hash = v === 'HSK 2' ? 'courses/topics2' : 'courses/topics'
          }}
        />
        <div className="topics">
          {topicList.map((t) => {
            const list = curriculum(level).filter((w) => w.topic === t)
            const n = list.filter(known).length
            return (
              <a className="topic" key={t} href={topicLink(t, level)}>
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
      <LibraryLink />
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
  const pool = list.map((w) => entries.find((item) => wordKey(item) === wordKey(w)) || w)
  const results: Word[] = search(
    pool.filter((w) => status === 'All' || learningStatus(wordKey(w)) === status),
    q,
  )
  if (sort !== 'Default')
    results.sort((a, b) =>
      sort === 'Pinyin'
        ? a.pinyin.localeCompare(b.pinyin, 'en')
        : a.english.localeCompare(b.english, 'en'),
    )
  const batch = picks.length ? pool.filter((w) => picks.includes(wordKey(w))) : results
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
    const items = batch.filter((w) => hasRecording(wordKey(w)))
    if (items.length !== batch.length) toast('Playing available recordings only.')
    for (const w of items) {
      if (token !== track.id) return
      setPlaying(wordKey(w))
      if (!(await play(wordKey(w)))) break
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
      {list === levelTwo && (
        <div role="group" className="level-tools" aria-label="HSK 2 practice">
          <a href="#courses/grammar2">
            <Icon name="BookOpenText" />
            <span>
              Grammar<small>{grammar.filter((row) => row[0].startsWith('l2-')).length} lessons</small>
            </span>
          </a>
          <a href="#library/hsk2">
            <Icon name="Library" />
            <span>
              Reading<small>{readings.filter((r) => r.level === 'HSK 2').length} dialogues</small>
            </span>
          </a>
          <button data-action="sentence:2">
            <Icon name="Rows3" />
            <span>
              Sentences<small>{patterns.filter((p) => p.course === 'HSK 2').length} exercises</small>
            </span>
          </button>
          <button data-action="write2">
            <Icon name="Brush" />
            <span>
              Hanzi<small>125 characters</small>
            </span>
          </button>
          <a href="#practice/tests/hsk2">
            <Icon name="ScrollText" />
            <span>
              Practice tests<small>5 papers</small>
            </span>
          </a>
        </div>
      )}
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
        {readings
          .filter((r) => r.topic === title)
          .map((r) => (
            <a className="row" href={'#library/' + r.id} key={r.id}>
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
            <div className={'vocab-row' + (playing === wordKey(w) ? ' speaking' : '')} key={wordKey(w)}>
              <input
                type="checkbox"
                aria-label={'Select ' + w.hanzi + ' · ' + w.english}
                checked={picks.includes(wordKey(w))}
                onChange={() => toggle(wordKey(w))}
              />
              <button
                className="vocab-cell"
                onClick={stop}
                data-action={'details:' + encodeURIComponent(wordKey(w))}
              >
                <span className="zh" lang="zh-Hans">
                  {w.hanzi}
                </span>
                {pinyin && <span className="py">{w.pinyin}</span>}
                {english && <span>{w.english}</span>}
              </button>
              <small className={'stage ' + learningStatus(wordKey(w))}>
                {learningStatus(wordKey(w))}
              </small>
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

function Grammar({ level }: { level: number }) {
  const [q, setQ] = useState('')
  const list = grammar.filter(
    (g) =>
      g[0].startsWith('l2-') === (level === 2) &&
      g.join(' ').toLowerCase().includes(q.toLowerCase().trim()),
  )
  return (
    <>
      <Back />
      <Heading
        label={'HSK ' + level}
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
        <Filter
          tabs={['HSK 1', 'HSK 2']}
          value={'HSK ' + level}
          onChange={(v) => {
            location.hash = v === 'HSK 2' ? 'courses/grammar2' : 'courses/grammar'
          }}
        />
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
  if (mode === 'Listening') return voiceQuestions.get(String(id))?.ask
  if (mode === testSkill) {
    const q = questions.get(String(id))
    return q
      ? 'HSK ' +
          formatFor(q.paper).level +
          ' · Test ' +
          paperNumber(q.paper) +
          ' · Q' +
          (q.index + 1) +
          ' · ' +
          partFor(q).title
      : 'Practice test'
  }
  if (mode === 'Sentences') return practiceSentence(id)?.en
  if (mode === 'Tones') return String(id).slice(0, -1) + ' · Tone ' + String(id).slice(-1)
  if (mode === 'Tone pairs')
    return id + ' · ' + (tonePairs as Record<string, string>)[id]?.split('').join(' + ')
  if (mode === 'Reading') return readings.find((r) => r.id === String(id).split('~')[0])?.title
  if (mode === 'Grammar') return grammar.find((g) => g[0] === id)?.[1]
  if (mode === 'Confusing words' && String(id).startsWith('usage-')) {
    const item = usageItem(id)
    return item ? item.word + ' / ' + item.other + ' · ' + item.gap : 'Word usage'
  }
  if (mode === 'Confusing words')
    return pairs
      .find((p) => p[0] === id || p[3] === id)
      ?.filter((_, i) => i === 0 || i === 3)
      .join(' / ')
  const w = deck().find((v) => wordKey(v) === id)
  return w ? w.hanzi + ' · ' + w.english : id
}
function directionName(direction = 'read') {
  return (directionLabels as Record<string, string>)[direction]
}
function isListeningMistake([kind, id, direction]: [string, string | number, string?]) {
  return (
    kind === 'Listening' ||
    (kind === 'Words' && direction === 'listen') ||
    (kind === testSkill && !!questions.get(String(id))?.audio)
  )
}
function Mistakes() {
  const items = reviewSet()
  const audio = 'Listening mistakes'
  const [filter, setFilter] = useState(location.hash.endsWith('/listening') ? audio : 'All')
  const categories = [
    'All',
    ...(items.some(isListeningMistake) ? [audio] : []),
    ...new Set(items.map(([k]) => k)),
  ]
  const active = categories.includes(filter) ? filter : 'All'
  const results = items.filter(
    (item) =>
      active === 'All' || active === item[0] || (active === audio && isListeningMistake(item)),
  )
  return (
    <>
      <Back practice />
      <Heading
        label="Targeted review"
        title="Mistake Notebook"
        text="Answer correctly on the first try to clear a mistake. Each card direction counts separately. Handwriting stays in Progress."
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
            {results.map((item) => {
              const [kind, id, direction] = item
              const last = mistakeInfo(kind, id, direction)
              const count = last?.count ?? 1
              const wrong =
                kind === 'Tones' && last?.answer
                  ? 'Tone ' + last.answer
                  : kind === 'Confusing words' ||
                      kind === 'Grammar' ||
                      kind === 'Reading' ||
                      kind === 'Tone pairs' ||
                      kind === 'Listening' ||
                      kind === testSkill
                    ? last?.answer
                    : ''
              return (
                <button
                  key={JSON.stringify(item)}
                  className="row"
                  onClick={() => start([item], 'Review mistake')}
                >
                  <span className="grow">
                    <small>
                      {kind === 'Words' ? directionName(direction) : kind}
                      {last?.date && ' · ' + last.date}
                    </small>
                    <strong>{reviewTitle(kind, id)}</strong>
                    <small>
                      {count} {count === 1 ? 'miss' : 'misses'}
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
  const [tab, setTab] = useState('Characters')
  if (location.hash !== '#practice/pairs') return <Mistakes />
  const usage = tab === 'Word usage'
  const exercises = () =>
    usage ? usagePairs.map(({ items }) => shuffle(items)[0].id) : pairs.flatMap((p) => [p[0], p[3]])
  const trouble = (p: string[]) =>
    state.log.filter(
      (r) => r.kind === 'Confusing words' && !r.right && (r.id === p[0] || r.id === p[3]),
    ).length
  return (
    <>
      <Back practice />
      <Heading
        label={usage ? 'Word choice' : 'Character contrasts'}
        title="Confusing words"
        text={
          usage
            ? 'Compare the examples, then choose the word that fits a new sentence.'
            : 'Compare the highlighted strokes. Tap a character to see how it’s written.'
        }
      >
        <button
          className="primary"
          onClick={() =>
            start(
              shuffle(exercises())
                .slice(0, 10)
                .map((h: string) => ['Confusing words', h]),
              usage ? 'Word usage' : 'Confusing words',
            )
          }
        >
          Practice 10 <Icon name="ArrowRight" size={17} />
        </button>
      </Heading>
      <Filter tabs={['Characters', 'Word usage']} value={tab} onChange={setTab} />
      <div className="grid list mt-4">
        {usage
          ? usagePairs.map(({ key, items, note }) => (
              <article key={key} className="panel stack comparison">
                <div className="duo">
                  {items.map((item) => (
                    <div key={item.id}>
                      <span className="zh" lang="zh-Hans">
                        {item.word}
                      </span>
                      <div className="center">
                        <span className="py">{item.pinyin}</span>
                        {hasRecording(item.word) && (
                          <button
                            data-action={'hear:' + encodeURIComponent(item.word)}
                            className="say"
                            aria-label={'Play ' + item.word}
                          >
                            <Icon name="Volume2" size={16} />
                          </button>
                        )}
                      </div>
                      <small>{item.meaning}</small>
                    </div>
                  ))}
                </div>
                <div className="stack">
                  <p>{note}</p>
                  {items.map((item) => (
                    <div key={item.id}>
                      <div className="zh" lang="zh-Hans">
                        {item.example}
                      </div>
                      <small>{item.translation}</small>
                    </div>
                  ))}
                </div>
                <button
                  className="text"
                  onClick={() =>
                    start(shuffle(items.map((item) => ['Confusing words', item.id])), 'Word usage')
                  }
                >
                  Practice pair <Icon name="ArrowRight" size={16} />
                </button>
              </article>
            ))
          : [...pairs]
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

function ReviewForecast({ now }: { now: number }) {
  const vocabulary = new Map(deck().map((w) => [wordKey(w), w]))
  const cards = reviewedCards()
    .filter(
      ({ id, direction }) => vocabulary.has(id) && (direction !== 'listen' || hasRecording(id)),
    )
    .map(({ id, direction, review }) => ({
      id,
      direction,
      due: review.due,
      recall: retrievability(review, now),
    }))
  if (!cards.length)
    return (
      <div className="panel forecast-empty">
        <Glyph name="CalendarDays" />
        <div className="grow">
          <h2>Review forecast</h2>
          <p>Rate your first flashcards to see when to review them over the next seven days.</p>
        </div>
        <button className="secondary" data-action="cards">
          Start flashcards <Icon name="ArrowRight" size={16} />
        </button>
      </div>
    )
  const { days, due, atRisk, total } = reviewForecast(cards, now)
  const peak = Math.max(1, ...days.map((d) => d.count))
  const later = days[0].count - due.length
  const batch = due.slice(0, 12)
  return (
    <section className="panel review-forecast" aria-label="Review forecast">
      <div className="forecast-main">
        <div className="forecast-intro">
          <div className="eyebrow">Review forecast · Next 7 days</div>
          <h2>
            {due.length
              ? due.length + (due.length === 1 ? ' card' : ' cards') + ' due now'
              : 'All caught up'}
          </h2>
          <p>
            {total} {total === 1 ? 'review' : 'reviews'} scheduled
            {later ? ' · ' + later + ' later today' : ''}
          </p>
          {batch.length > 0 && (
            <button
              className="primary"
              onClick={() =>
                start(
                  batch.map(({ id, direction }) => ['Words', id, direction]),
                  'Due reviews',
                )
              }
            >
              Review {batch.length} <Icon name="ArrowRight" size={16} />
            </button>
          )}
        </div>
        <ol className="forecast-days" aria-label="Scheduled card reviews">
          {days.map(({ date, count }, i) => (
            <li key={day(date)}>
              <span className="sr-only">
                {date.toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}{' '}
                · {count} due
              </span>
              <strong aria-hidden="true">{count}</strong>
              <span
                className="forecast-bar"
                aria-hidden="true"
                style={{
                  height: Math.max(count ? 6 : 3, (72 * count) / peak),
                  opacity: count ? 1 : 0.15,
                }}
              />
              <small aria-hidden="true">
                {i ? date.toLocaleDateString('en-US', { weekday: 'short' }) : 'Today'}
              </small>
            </li>
          ))}
        </ol>
      </div>
      <details className="forecast-detail">
        <summary>
          {atRisk.length
            ? atRisk.length + (atRisk.length === 1 ? ' card at risk' : ' cards at risk')
            : 'How reviews are counted'}
        </summary>
        <p>
          Today includes overdue cards. Each direction has its own schedule. At-risk cards are due
          now with estimated recall below 90%. Estimates use your ratings and time since review.
        </p>
        {!!atRisk.length && (
          <div className="forecast-risk">
            {atRisk.slice(0, 3).map(({ id, direction, recall }) => (
              <button
                key={direction + '|' + id}
                onClick={() => start([['Words', id, direction]], 'At risk')}
              >
                <span className="grow">
                  <span lang="zh-Hans" className="zh">
                    {vocabulary.get(id)?.hanzi}
                  </span>
                  <small>{directionName(direction)}</small>
                </span>
                <span className="forecast-recall">{Math.floor((recall ?? 0) * 100)}%</span>
                <Icon name="ArrowRight" size={16} />
              </button>
            ))}
          </div>
        )}
        {atRisk.length > 3 && (
          <small>Showing the three lowest estimates. Due reviews start with at-risk cards.</small>
        )}
      </details>
    </section>
  )
}

export function Progress() {
  const [, tick] = useState(0)
  useEffect(() => {
    const interval = window.setInterval(() => tick((v) => v + 1), 60000)
    return () => window.clearInterval(interval)
  }, [])
  const now = Date.now()
  const log = state.log
  const totals: Record<string, { attempts: number; seconds: number; right: number }> =
    activityTotals()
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
  const week = dates.slice(-7)
  const max = Math.max(1, ...week.map((d) => totals[day(d)]?.attempts || 0))
  const missed = reviewSet()
  const focus = focusReview(recent, missed)
  const mixups = recent.filter((r) => !r.right && r.kind === 'Tones' && r.answer)
  const swaps = new Map<string, number>()
  for (const m of mixups) {
    const label = 'Tone ' + String(m.id).at(-1) + ' heard as ' + m.answer
    swaps.set(label, (swaps.get(label) || 0) + 1)
  }
  const difficult = [1, 2]
    .flatMap((level) => topics(level).map((topic) => ({ level, topic })))
    .map(({ level, topic }) => {
      const vocab = new Set(
        curriculum(level)
          .filter((w) => w.topic === topic)
          .map(wordKey),
      )
      const rows = recent.filter(
        (a) => ['Words', 'Dictation'].includes(a.kind) && vocab.has(String(a.id)),
      )
      return { level, topic, misses: rows.filter((a) => !a.right).length, total: rows.length }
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
        <ReviewForecast now={now} />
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
        {focus && (
          <article className="panel focus-review">
            <Glyph name="RotateCcw" color="clay" />
            <div className="grow">
              <div className="eyebrow">Focus for practice</div>
              <h3>{focus.kind === 'Words' ? directionName(focus.direction) : focus.kind}</h3>
              <p>
                {focus.right} of {focus.tries} correct on the first try. Lowest accuracy among
                skills with open mistakes and at least three tries in this period.
              </p>
            </div>
            <button
              className="secondary"
              onClick={() => start(focus.items.slice(0, 12), 'Focused review')}
            >
              Retry {Math.min(12, focus.items.length)} <Icon name="ArrowRight" size={16} />
            </button>
          </article>
        )}
        <TestStats />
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
                  {k === 'Words' && items.length > 0 && (
                    <details className="direction-stats">
                      <summary>Card directions</summary>
                      {cardAccuracy(items).map(({ direction, tries, right }) => (
                        <div key={direction || 'legacy'} className="split">
                          <span>{direction ? directionName(direction) : 'Direction unknown'}</span>
                          <small>
                            {right} / {tries} · {percent(right, tries)}
                          </small>
                        </div>
                      ))}
                    </details>
                  )}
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
              {[1, 2].map((n) => {
                const list = curriculum(n)
                const studied = list.filter(known).length
                const mastered = list.filter((w) => learningStatus(wordKey(w)) === 'Mastered').length
                const due = list.filter((w) => known(w)?.due <= Date.now()).length
                return (
                  <section key={n} className="stack">
                    <div className="split">
                      <h2>HSK {n}</h2>
                      <a className="text" href={n === 2 ? '#courses/level2' : '#courses/level'}>
                        Word list <Icon name="ArrowRight" size={16} />
                      </a>
                    </div>
                    <p>
                      {studied} of {list.length} words studied · {mastered} mastered · {due} due now
                    </p>
                    <progress
                      className="track"
                      aria-label={'HSK ' + n + ' words studied'}
                      value={studied}
                      max={list.length}
                    />
                  </section>
                )
              })}
              <small>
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
              {difficult.map(({ level, topic, misses, total }) => (
                <a key={level + topic} className="topic" href={topicLink(topic, level)}>
                  <span className="grow">
                    <strong>{topic}</strong>
                    <small>
                      HSK {level} · {misses} missed in {total} attempts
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
