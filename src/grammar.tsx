import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Heading, Icon } from './components'
import { grammarBank, grammarById, grammarQuestions } from '../public/grammar-bank.js'
import { registerGrammar, start } from '../public/sessions.js'
import { state, shuffle } from '../public/study.js'

type Lesson = (typeof grammarBank)[number]
type Exercise = Lesson['items'][number]
const names: Record<string, string> = {
  match: 'Match the meaning',
  gap: 'Fill the gap',
  correct: 'Correct the sentence',
  usage: 'Choose what to say',
  order: 'Build the sentence',
}
const home = (level: number) => (level === 2 ? '#courses/grammar2' : '#courses/grammar')
const url = (g: Lesson) => home(g.level) + '/' + g.id
const review = (q: Exercise) => state.reviews['Grammar|' + q.id]
const right = (q: Exercise) => review(q)?.level > 0
const missed = (q: Exercise) => Boolean(review(q)) && !right(q)
const score = (g: Lesson) => g.items.filter(right).length
const done = (g: Lesson) => score(g) === g.items.length
const number = (i: number) => String(i + 1).padStart(2, '0')
const play = (items: Exercise[], title: string) =>
  start(
    items.map((q) => ['Grammar', q.id]),
    title,
  )
export function questionTitle(id: string) {
  const q = grammarQuestions.get(id)
  if (q) return grammarById.get(q.lesson)?.title + ' · ' + names[q.type]
}
function mixed(list: Lesson[]) {
  const pool: Exercise[] = shuffle(list).map((g: Lesson) => {
    const questions: Exercise[] = shuffle(g.items)
    return questions.find(missed) ?? questions.find((q) => !review(q)) ?? questions[0]
  })
  play(pool.sort((a, b) => Number(missed(b)) - Number(missed(a))).slice(0, 8), 'Mixed grammar')
}
function Dots({ g }: { g: Lesson }) {
  return (
    <span className="gr-dots" aria-label={score(g) + ' of ' + g.items.length + ' correct'}>
      {g.items.map((q) => (
        <i className={right(q) ? 'ok' : missed(q) ? 'miss' : ''} key={q.id} />
      ))}
      <small>
        {score(g)}/{g.items.length}
      </small>
    </span>
  )
}
export function Grammar({ level, topic }: { level: number; topic?: string }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All lessons')
  const list = grammarBank.filter((g) => g.level === level)
  const active = topic && grammarById.get(topic)
  if (active && active.level === level) return <LessonPage g={active} list={list} key={active.id} />
  const clean = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\p{M}\s]/gu, '')
      .toLowerCase()
  const term = clean(search)
  const filtered = list.filter((g) => {
    if (status === 'Completed' && !done(g)) return false
    if (status === 'To review' && !g.items.some(missed)) return false
    if (status === 'In progress' && (done(g) || !g.items.some(review))) return false
    return (
      !term ||
      [g.title, g.pattern, g.note, ...g.examples.flatMap((row) => [row.zh, row.en, row.py])].some(
        (v) => clean(v).includes(term),
      )
    )
  })
  const total = list.filter(done).length
  const focus =
    list.find((g) => g.items.some(missed)) ??
    list.find((g) => g.items.some(review) && !done(g)) ??
    list.find((g) => !done(g))
  const misses = list.flatMap((g) => g.items.filter(missed))
  return (
    <div className="grammar">
      <a href="#courses" className="back text">
        <Icon name="ArrowLeft" size={16} />
        Learn
      </a>
      <Heading
        label={'HSK ' + level + ' · ' + list.length + ' lessons'}
        title="Grammar"
        text="Explore a pattern, see it in context and try five short exercises."
      >
        <button className="secondary" disabled={!filtered.length} onClick={() => mixed(filtered)}>
          <Icon name="Repeat2" size={17} /> Mixed practice
        </button>
      </Heading>
      <div className="gr-nav">
        <div className="tabs" role="group" aria-label="Grammar level">
          {[1, 2].map((n) => (
            <button
              key={n}
              className={level === n ? 'active' : ''}
              aria-pressed={level === n}
              onClick={() => {
                setStatus('All lessons')
                setSearch('')
                location.hash = home(n)
              }}
            >
              HSK {n}
            </button>
          ))}
        </div>
        <div className="gr-completion">
          <small>
            {total} of {list.length} lessons complete
          </small>
          <progress
            aria-label="Lessons complete"
            className="track"
            max={list.length}
            value={total}
          />
        </div>
      </div>
      <section className="gr-focus">
        <span className="gr-seal" aria-hidden="true" lang="zh-Hans">
          {level === 1 ? '句' : '法'}
        </span>
        <div className="grow">
          <div className="eyebrow">
            {focus
              ? (focus.items.some(missed) ? 'Review' : 'Up next') +
                ' · Lesson ' +
                number(list.indexOf(focus))
              : 'Level complete'}
          </div>
          <h2>{focus ? focus.title : 'Every pattern practiced'}</h2>
          <p>{focus ? focus.pattern : 'Keep your skills sharp with mixed practice.'}</p>
        </div>
        {focus ? (
          <a href={url(focus)} className="primary">
            {focus.items.some(review) ? 'Continue lesson' : 'Start lesson'}{' '}
            <Icon name="ArrowRight" size={16} />
          </a>
        ) : (
          <button className="primary" onClick={() => mixed(list)}>
            Practice again
          </button>
        )}
      </section>
      <div className="gr-tools">
        <label className="lookup">
          <Icon name="Search" size={18} />
          <input
            type="search"
            aria-label="Find grammar"
            placeholder="Search patterns and examples"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <select
          aria-label="Lesson status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {['All lessons', 'In progress', 'To review', 'Completed'].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </div>
      <div className="gr-catalog">
        <div className="gr-count">
          <span className="eyebrow">
            {filtered.length} {filtered.length === 1 ? 'lesson' : 'lessons'}
          </span>
          {misses.length > 0 ? (
            <button className="text" onClick={() => play(misses.slice(0, 10), 'Grammar review')}>
              <Icon name="RotateCcw" size={15} /> Review missed ({Math.min(misses.length, 10)})
            </button>
          ) : (
            <small>Exercises correct</small>
          )}
        </div>
        {filtered.map((g) => (
          <a className="gr-row" href={url(g)} key={g.id}>
            <span className="gr-n">{number(list.indexOf(g))}</span>
            <span className="grow">
              <strong>{g.title}</strong>
              <small>{g.pattern}</small>
            </span>
            <Dots g={g} />
            <Icon name={done(g) ? 'CircleCheck' : 'ChevronRight'} size={17} />
          </a>
        ))}
        {!filtered.length && (
          <div className="gr-empty">
            No lessons match this filter.{' '}
            <button
              className="text"
              onClick={() => {
                setSearch('')
                setStatus('All lessons')
              }}
            >
              Show all lessons
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
function LessonPage({ g, list }: { g: Lesson; list: Lesson[] }) {
  const i = list.indexOf(g)
  const [py, setPy] = useState(true)
  const misses = g.items.filter(missed)
  return (
    <div className="grammar">
      <div className="gr-lesson-head">
        <a className="back text" href={home(g.level)}>
          <Icon name="ArrowLeft" size={16} />
          Grammar
        </a>
        <button type="button" className="gr-shortcut" onClick={() => play(g.items, g.title)}>
          <Icon name="CirclePlay" size={17} />
          {done(g) ? 'Retake quiz' : 'Start quiz'}
        </button>
      </div>
      <Heading
        label={'HSK ' + g.level + ' · Lesson ' + number(i) + ' of ' + list.length}
        title={g.title}
        text=""
      />
      <div className="gr-columns">
        <article>
          <div className="gr-rule">
            <div className="eyebrow">Pattern</div>
            <h2>{g.pattern}</h2>
            <p>{g.note}</p>
          </div>
          <div className="gr-examples">
            <div className="split">
              <h2>Examples</h2>
              <button className="text" aria-pressed={py} onClick={() => setPy(!py)}>
                <Icon name="Eye" size={16} />
                {py ? 'Hide' : 'Show'} pinyin
              </button>
            </div>
            {g.examples.map((row) => (
              <div className="gr-example" key={row.zh}>
                <div className="zh" lang="zh-Hans">
                  {row.zh}
                </div>
                {py && (
                  <div className="gr-py" lang="zh-Latn-pinyin">
                    {row.py}
                  </div>
                )}
                <p>{row.en}</p>
              </div>
            ))}
          </div>
          <div className="gr-tip">
            <Icon name="Lightbulb" />
            <div>
              <strong>Watch out</strong>
              <p>{g.tip}</p>
            </div>
          </div>
        </article>
        <aside className="gr-practice">
          <div className="split">
            <h2>Practice</h2>
            <Dots g={g} />
          </div>
          <p>Take the full quiz or choose one exercise.</p>
          <button className="primary" onClick={() => play(g.items, g.title)}>
            {done(g) ? 'Retake quiz' : 'Start quiz'} · {g.items.length} questions{' '}
            <Icon name="ArrowRight" size={16} />
          </button>
          {g.items.map((q, n) => (
            <button className="gr-task" key={q.id} onClick={() => play([q], g.title)}>
              <span
                className={'gr-n' + (missed(q) ? ' miss' : '')}
                aria-label={right(q) ? 'Correct' : missed(q) ? 'To review' : 'Exercise ' + (n + 1)}
              >
                {review(q) ? (
                  <Icon name={right(q) ? 'CircleCheck' : 'RotateCcw'} size={18} />
                ) : (
                  number(n)
                )}
              </span>
              <span className="grow">{names[q.type]}</span>
              <Icon name="ChevronRight" size={16} />
            </button>
          ))}
          {misses.length > 0 && (
            <button className="text" onClick={() => play(misses, g.title)}>
              Review missed ({misses.length})
            </button>
          )}
        </aside>
      </div>
      <div role="navigation" aria-label="Other lessons" className="gr-pages">
        {i > 0 && (
          <a href={url(list[i - 1])} className="text">
            <Icon name="ChevronLeft" size={16} />
            Previous lesson
          </a>
        )}
        <a href={list[i + 1] ? url(list[i + 1]) : home(g.level)} className="text">
          {list[i + 1] ? 'Next lesson' : 'All lessons'}
          <Icon name="ChevronRight" size={16} />
        </a>
      </div>
    </div>
  )
}

type Result = (ok: boolean, answer: string) => void
function Quiz({
  q,
  result,
  next,
  last,
}: {
  q: Exercise
  result: Result
  next: () => void
  last: boolean
}) {
  const ordering = q.type === 'order'
  const [options] = useState<string[]>(() => {
    const list: string[] = shuffle(ordering ? q.tiles : [q.answer, q.other])
    if (ordering && list.join('') === q.answer) list.unshift(list.pop()!)
    return list
  })
  const [picked, setPicked] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const answer = picked.map((i) => options[i]).join('')
  const complete = ordering ? picked.length === options.length : picked.length === 1
  const correct = answer === q.answer
  const proceed = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (checked) proceed.current?.focus()
  }, [checked])
  const check = () => {
    if (complete && !checked) {
      result(correct, answer)
      setChecked(true)
    }
  }
  return (
    <div className="gr-quiz">
      <div className="eyebrow">{names[q.type]}</div>
      <h2>{q.prompt}</h2>
      {q.zh && (
        <div className="gr-prompt zh" lang="zh-Hans">
          {q.zh}
        </div>
      )}
      {ordering ? (
        <div>
          <div className="gr-placed" aria-label="Your sentence">
            {picked.length === 0 && (
              <small>Select words in order. Tap a word here to remove it.</small>
            )}
            {picked.map((index, i) => (
              <button
                key={index}
                disabled={checked}
                lang="zh-Hans"
                onClick={() => setPicked(picked.filter((_, n) => n !== i))}
              >
                {options[index]}
              </button>
            ))}
          </div>
          <div className="gr-tiles">
            {options.map((option, i) => (
              <button
                key={i}
                disabled={checked || picked.includes(i)}
                lang="zh-Hans"
                onClick={() => setPicked([...picked, i])}
              >
                {option}
              </button>
            ))}
          </div>
          {!checked && (
            <div className="gr-edit">
              <button
                className="text"
                disabled={!picked.length}
                onClick={() => setPicked(picked.slice(0, -1))}
              >
                <Icon name="Undo2" size={16} />
                Undo
              </button>
              <button className="text" disabled={!picked.length} onClick={() => setPicked([])}>
                Reset
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="gr-choices">
          {options.map((v, i) => (
            <button
              key={i}
              disabled={checked}
              aria-pressed={picked[0] === i}
              onClick={() => setPicked([i])}
              className={checked ? (v === q.answer ? 'ok' : picked[0] === i ? 'miss' : '') : ''}
            >
              <small>{i === 0 ? 'A' : 'B'}</small>
              <span className="grow zh" lang="zh-Hans">
                {v}
              </span>
              {checked && v === q.answer ? (
                <Icon name="CircleCheck" />
              ) : (
                picked[0] === i && <Icon name={checked ? 'X' : 'Check'} />
              )}
            </button>
          ))}
        </div>
      )}
      {checked && (
        <div role="status" className={'gr-answer' + (correct ? '' : ' miss')}>
          <strong>{correct ? 'Correct' : 'Correct answer'}</strong>
          <div className="zh" lang="zh-Hans">
            {q.solution}
          </div>
          <p>{q.explanation}</p>
        </div>
      )}
      <div className="control">
        {checked ? (
          <button ref={proceed} className="primary" onClick={next}>
            {last ? 'Finish' : 'Next'}
            <Icon name="ArrowRight" size={16} />
          </button>
        ) : (
          <button disabled={!complete} className="primary" onClick={check}>
            Check answer
          </button>
        )}
      </div>
    </div>
  )
}
registerGrammar(
  (container: HTMLElement, q: Exercise, result: Result, next: () => void, last: boolean) => {
    const root = createRoot(container)
    root.render(<Quiz {...{ q, result, next, last }} />)
    return () => queueMicrotask(() => root.unmount())
  },
)
