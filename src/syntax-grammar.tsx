import React, { useEffect, useRef, useState } from 'react'
import { Icon } from './components'
import { Back } from './class-core'
import { get107, resume107 } from './standard-core'
import {
  grammarTopics,
  patterns,
  findPatterns,
  exampleText,
  exampleParts,
  type Pattern,
  type Example,
} from '../public/syntax-grammar.js'
import { path107, page107, lessonLabel } from '../public/sin107.js'

function Line({ example, pinyin }: { example: Example; pinyin: boolean }) {
  const [line, py, en] = example
  const zh = exampleText(line)
  return (
    <div className="ge-line">
      <div className="ge-audio">
        <span lang="zh-Hans">
          {exampleParts(line).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}
        </span>
        <button
          className="icon"
          aria-label={'Listen to ' + zh}
          data-action={'hear:' + encodeURIComponent(zh)}
        >
          <Icon name="Volume2" size={17} />
        </button>
      </div>
      {pinyin && (
        <span className="ge-pinyin" lang="zh-Latn">
          {py}
        </span>
      )}
      <span>{en}</span>
    </div>
  )
}

function PatternCard({
  item,
  active,
  pinyin,
}: {
  item: Pattern
  active: boolean
  pinyin: boolean
}) {
  const { lesson, note } = item
  return (
    <article className="ge-card" data-level={lesson.level} data-selected={active}>
      <div className="ge-bar">
        <span className="eyebrow">{lessonLabel(lesson.key)}</span>
        <a
          className="text"
          href={page107(lesson.level, lesson.notes)}
          aria-label={'HSK ' + lesson.level + ' notes · PDF ' + lesson.notes}
        >
          PDF {lesson.notes}
          <Icon name="ArrowUpRight" size={14} />
        </a>
      </div>
      <h3>{note.title}</h3>
      <div className="ge-formula">{note.formula}</div>
      <p>{note.use}</p>
      <Line example={note.model} pinyin={pinyin} />
      <details>
        <summary>
          <Icon name="ChevronRight" size={15} />
          More examples &amp; tips
        </summary>
        <Line example={note.extra} pinyin={pinyin} />
        <p>{note.tip}</p>
      </details>
      <div className="ge-actions">
        <a className="text" href={path107 + '/workbook/' + lesson.key}>
          Workbook <Icon name="ArrowRight" size={15} />
        </a>
        <a
          href={path107 + '/builder/' + lesson.key}
          className="icon"
          aria-label={'Build sentences · ' + lessonLabel(lesson.key)}
          title="Sentence builder"
        >
          <Icon name="Rows3" size={17} />
        </a>
        <a
          href={path107 + '/translate/' + lesson.key}
          className="icon"
          aria-label={'Translate · ' + lessonLabel(lesson.key)}
          title="Translation practice"
        >
          <Icon name="Languages" size={17} />
        </a>
      </div>
    </article>
  )
}

export function GrammarExplorer({ initial }: { initial?: string }) {
  const [selected, choose] = useState(
    () => patterns[Number(initial) - 1] ?? patterns[resume107(get107().volume || 1).key - 1],
  )
  const [query, search] = useState('')
  const [topic, group] = useState('')
  const [level, filter] = useState(0)
  const [pinyin, setPinyin] = useState(true)
  const list = useRef<HTMLDivElement>(null)
  const hits = findPatterns(query, level, topic)
  const active = hits.includes(selected) ? selected : hits[0]
  const index = hits.indexOf(active)
  const key = active?.lesson.key
  function select(item: Pattern) {
    choose(item)
    history.replaceState(history.state, '', path107 + '/grammar/' + item.lesson.key)
  }
  useEffect(() => {
    const node = list.current
    const here = node?.querySelector<HTMLButtonElement>('[aria-current]')
    if (!node || !here) return
    const reveal = () => {
      if (
        here.offsetTop < node.scrollTop ||
        here.offsetTop + here.offsetHeight > node.scrollTop + node.clientHeight
      )
        node.scrollTop = here.offsetTop - 70
    }
    reveal()
    const resize = new ResizeObserver(reveal)
    resize.observe(node)
    return () => resize.disconnect()
  }, [key, query, level, topic])

  return (
    <div className="cl-page sn-page ge-page">
      <Back label="Workbook" to={path107 + '/workbook/' + (key ?? selected.lesson.key)} />
      <div className="ge-bar ge-heading">
        <div>
          <div className="eyebrow">SIN 107 · Chinese syntax</div>
          <h1>Grammar Explorer</h1>
        </div>
        <button className="ge-py" aria-pressed={pinyin} onClick={() => setPinyin((old) => !old)}>
          <span aria-hidden="true">{pinyin && <Icon name="Check" size={13} />}</span>Pinyin
        </button>
      </div>
      <div className="ge-filters">
        <label className="ge-search">
          <Icon name="Search" size={17} />
          <input
            type="search"
            aria-label="Search grammar"
            placeholder="Search patterns, pinyin or meanings"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="ge-level" role="group" aria-label="Filter by textbook">
          {['Both', 'HSK 1', 'HSK 2'].map((name, id) => (
            <button key={id} aria-pressed={level === id} onClick={() => filter(id)}>
              {name}
            </button>
          ))}
        </div>
        <select value={topic} aria-label="Filter by topic" onChange={(e) => group(e.target.value)}>
          <option value="">All topics</option>
          {grammarTopics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {!active ? (
        <div className="sn-panel ge-empty">
          <h2>No matching patterns</h2>
          <p>Try a shorter phrase or search across both books.</p>
          <button
            className="secondary"
            onClick={() => {
              group('')
              filter(0)
              search('')
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="ge-layout">
          <aside className="ge-index">
            <div className="ge-pick">
              <button
                className="icon"
                aria-label="Previous pattern"
                disabled={!index}
                onClick={() => select(hits[index - 1])}
              >
                <Icon name="ChevronLeft" size={17} />
              </button>
              <select
                aria-label="Choose a pattern"
                value={key}
                onChange={(e) => select(patterns[Number(e.target.value) - 1])}
              >
                {hits.map(({ lesson, note }) => (
                  <option key={lesson.key} value={lesson.key}>
                    {lessonLabel(lesson.key)} · {note.title}
                  </option>
                ))}
              </select>
              <button
                className="icon"
                aria-label="Next pattern"
                disabled={index + 1 === hits.length}
                onClick={() => select(hits[index + 1])}
              >
                <Icon name="ChevronRight" size={17} />
              </button>
            </div>
            <h3>
              Patterns{' '}
              <small>
                {hits.length} / {patterns.length}
              </small>
            </h3>
            <div className="ge-list" ref={list}>
              {hits.map((item) => (
                <button
                  key={item.lesson.key}
                  aria-current={item === active ? 'true' : undefined}
                  onClick={() => select(item)}
                >
                  <span className="grow">
                    <small>{lessonLabel(item.lesson.key)}</small>
                    {item.note.title}
                  </span>
                  <Icon name="ChevronRight" size={15} />
                </button>
              ))}
            </div>
          </aside>
          <section className="ge-compare" aria-label="Compare the two levels">
            <div className="ge-intro" aria-live="polite">
              <div className="eyebrow">{active.topic}</div>
              <h2>{active.title}</h2>
              <p>{active.contrast}</p>
            </div>
            <div className="ge-sides" key={key}>
              {[active, patterns[active.other.key - 1]].map((item) => (
                <PatternCard
                  item={item}
                  key={item.lesson.key}
                  active={item === active}
                  pinyin={pinyin}
                />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
