import { wordKey } from '../public/levels.js'
import React, { useEffect, useRef, useState } from 'react'
import { Icon, Heading, Glyph } from './components'
import { choiceText, Item } from './exam-question'
import {
  available,
  indices,
  minutes,
  inListening,
  papers,
  parts,
  scopeTitle,
  score,
  skill,
  type Run,
} from '../public/exams.js'
import { testBook, beginTest, updateTest } from '../public/test-book.js'
import { stopAudio } from '../public/audio.js'
import { dialog } from '../public/ui.js'
import { deck } from '../public/study.js'
import { createDeck } from '../public/flash.js'
import { start } from '../public/sessions.js'

const hub = '#practice/tests'
const taking = hub + '/run'
const resultUrl = (id: string) => hub + '/results/' + id
const refresh = () => document.dispatchEvent(new Event('refresh'))
const number = (i: number) => String(i + 1).padStart(2, '0')
const paperName = (id: number) => 'Test ' + number(id)
const dateLabel = (at: number) =>
  new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(s / 60), s % 60].map((v) => String(v).padStart(2, '0')).join(':')
}
function answered(run: Run, list = indices(run.scope)) {
  return list.filter((i) => run.answers[i] !== null).length
}
function PaperPrint() {
  return (
    <svg className="paper-print" viewBox="0 0 210 132" aria-hidden="true" fill="none">
      <ellipse cx="102" cy="111" rx="85" ry="10" fill="#10261e" opacity=".16" />
      <path d="M23 72Q8 43 30 24Q36 52 23 72M25 87Q37 52 55 55Q51 76 25 87" fill="#7d9e83" />
      <path d="M29 110Q17 60 28 33M26 85L46 61" stroke="#56745f" strokeWidth="2" />
      <g transform="rotate(-13 91 60)">
        <rect x="53" y="13" width="83" height="105" rx="5" fill="#bc8152" />
        <rect x="54" y="10" width="83" height="104" rx="5" fill="#dfad6c" />
      </g>
      <g transform="rotate(8 106 67)">
        <rect x="67" y="10" width="87" height="110" rx="5" fill="#bdb5a0" />
        <rect x="67" y="7" width="87" height="110" rx="5" fill="#fff4d9" />
        <path d="M78 24H110M78 31H102" stroke="#486f61" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="135" cy="25" r="10" fill="#d47754" />
        <path
          d="m130 25 4 4 6-8"
          stroke="#fff4d9"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={'translate(0 ' + i * 16 + ')'}>
            <path d="M78 48H101" stroke="#afa993" strokeWidth="3" strokeLinecap="round" />
            {[0, 1, 2].map((j) => (
              <circle
                key={j}
                cx={114 + 12 * j}
                cy="48"
                r="3.4"
                fill={j === [1, 0, 2, 0][i] ? '#447866' : 'none'}
                stroke="#447866"
                strokeWidth="1.1"
              />
            ))}
          </g>
        ))}
      </g>
      <g transform="rotate(24 169 72)">
        <rect x="161" y="23" width="10" height="79" rx="2" fill="#d9744b" />
        <path d="M161 100L166 115L171 100" fill="#eac688" />
        <path d="M164 109L166 115L168 109" fill="#283b37" />
        <path d="M163 34V98" stroke="#e29163" strokeWidth="2" />
        <path d="M161 31h10" stroke="#f1d5a7" strokeWidth="5" />
      </g>
    </svg>
  )
}
export function TestLink({ featured = false }: { featured?: boolean }) {
  const { current, history } = testBook()
  const text = current
    ? paperName(current.paper) +
      ' · ' +
      answered(current) +
      ' of ' +
      indices(current.scope).length +
      ' answered'
    : history.length
      ? 'Latest result · ' + score(history[0]).percent + '%'
      : '3 original HSK 1 tests · Listening & reading'
  if (!featured)
    return (
      <a href={hub} className="row library-link">
        <Glyph name="ScrollText" color="clay" />
        <span className="grow">
          <strong>Practice tests</strong>
          <small>{text}</small>
        </span>
        <Icon name="ArrowRight" />
      </a>
    )
  return (
    <a className="test-link" href={hub}>
      <div className="grow">
        <div className="eyebrow">HSK 1 · Exam prep</div>
        <h2>Practice tests</h2>
        <p>{text}</p>
      </div>
      <PaperPrint />
      <span className="test-link-cta">
        {current ? 'Resume test' : 'Explore tests'} <Icon name="ArrowRight" size={17} />
      </span>
    </a>
  )
}
export function TestStats() {
  const { history } = testBook()
  if (!history.length) return null
  const full = history.filter((r) => r.scope === 'full')
  const run = full[0] || history[0]
  const marks = score(run)
  return (
    <a href={resultUrl(run.id)} className="row exam-progress">
      <Glyph name="ScrollText" color="clay" />
      <span className="grow">
        <strong>
          {full.length ? 'Latest full test' : 'Latest practice test'} · {marks.percent}%
        </strong>
        <small>
          {paperName(run.paper)} · {scopeTitle(run.scope)} · {dateLabel(run.ended)}
          {full.length > 1 ? ' · Best ' + Math.max(...full.map((r) => score(r).percent)) + '%' : ''}
        </small>
      </span>
      <Icon name="ChevronRight" />
    </a>
  )
}
function Back({ to = hub, text = 'Practice tests' }: { to?: string; text?: string }) {
  return (
    <a className="back test-back" href={to}>
      <Icon name="ChevronLeft" size={17} />
      {text}
    </a>
  )
}
export function PracticeTests() {
  const [, , route, routeId] = location.hash.split('/')
  const { current, history } = testBook()
  const result = history.find((r) => r.id === routeId)
  if (route === 'results' && result) return <Results run={result} />
  if (route === 'run' && current) return <Runner run={current} key={current.id} />
  return <Lobby />
}
function Lobby() {
  const { current, history } = testBook()
  const [paper, setPaper] = useState(
    () => [0, 1, 2].find((p) => !history.some((r) => r.scope === 'full' && r.paper === p)) ?? 0,
  )
  const [scope, setScope] = useState('full')
  const [timed, setTimed] = useState(true)
  const [discard, setDiscard] = useState(false)
  const [all, setAll] = useState(false)
  const timedFull = timed && scope === 'full'
  const size = indices(scope).length
  const expired =
    current?.timed && Date.now() >= current.deadline + (inListening(current) ? 1200000 : 0)
  const finished = history.filter((r) => r.scope === 'full')
  const launch = () => {
    beginTest(paper, scope, timed)
    location.hash = taking
  }
  return (
    <div className="exam-lobby">
      <Back to="#practice" text="Practice" />
      <Heading
        label="HSK 1 · 3.0 format"
        title="Practice tests"
        text="Take a full paper or focus on one skill. Review every answer when you finish."
      />
      {current ? (
        <section className="test-link resume-test">
          <div className="grow">
            <div className="eyebrow">In progress</div>
            <h2>
              {paperName(current.paper)} · {scopeTitle(current.scope)}
            </h2>
            <p>
              {answered(current)} of {indices(current.scope).length} answered ·{' '}
              {expired
                ? 'Time is up. Open your result to review your answers.'
                : current.timed
                  ? 'The timer continues while you’re away.'
                  : 'Self-paced'}
            </p>
            <div className="flex flex-wrap mt-4">
              {!discard ? (
                <>
                  <a href={taking} className="primary">
                    {expired ? 'View results' : 'Resume test'}
                    <Icon name="ArrowRight" size={16} />
                  </a>
                  {!expired && (
                    <button className="text" onClick={() => setDiscard(true)}>
                      Discard attempt
                    </button>
                  )}
                </>
              ) : (
                <>
                  <span>Discard all answers in this attempt?</span>
                  <button className="secondary" onClick={() => setDiscard(false)}>
                    Keep test
                  </button>
                  <button
                    className="text"
                    onClick={() => {
                      updateTest(current, 'discard', null)
                      setDiscard(false)
                      refresh()
                    }}
                  >
                    Discard answers
                  </button>
                </>
              )}
            </div>
          </div>
          <PaperPrint />
        </section>
      ) : (
        <section className="test-layout">
          <div className="setup-left">
            <h2>Choose a paper</h2>
            <div className="paper-options">
              {papers.map((_, i) => {
                const attempts = finished.filter((r) => r.paper === i)
                return (
                  <button
                    key={i}
                    aria-pressed={paper === i}
                    className="paper-choice"
                    onClick={() => setPaper(i)}
                  >
                    <span className="split">
                      <Icon name="ScrollText" size={23} />
                      <span className="test-radio">
                        {paper === i && <Icon name="Check" size={15} />}
                      </span>
                    </span>
                    <strong>{paperName(i)}</strong>
                    <small>
                      {attempts.length
                        ? 'Best · ' + Math.max(...attempts.map((r) => score(r).percent)) + '%'
                        : '40 questions'}
                    </small>
                  </button>
                )
              })}
            </div>
            <h2>What would you like to practice?</h2>
            <div className="test-scopes">
              {['full', 'listening', 'reading', 'part'].map((s, i) => {
                const chosen = scope.startsWith(s)
                return (
                  <button
                    key={s}
                    aria-pressed={chosen}
                    onClick={() => setScope(s === 'part' ? 'part0' : s)}
                  >
                    <Icon name={['Layers', 'Headphones', 'BookOpen', 'Clock3'][i]} size={19} />
                    <span className="grow">
                      <strong>{['Full test', 'Listening', 'Reading', 'One part'][i]}</strong>
                      <small>{[40, 20, 20, 5][i]} questions</small>
                    </span>
                  </button>
                )
              })}
            </div>
            {scope.startsWith('part') && (
              <label className="entry test-select">
                Choose a part
                <select value={scope} onChange={(e) => setScope(e.currentTarget.value)}>
                  {parts.map(([name], i) => (
                    <option key={i} value={'part' + i}>
                      {i < 4 ? 'Listening' : 'Reading'} {(i % 4) + 1} · {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <h2>Set your pace</h2>
            <div className="test-scopes pace">
              {[true, false].map((v) => (
                <button key={String(v)} aria-pressed={timed === v} onClick={() => setTimed(v)}>
                  <Icon name={v ? 'Clock3' : 'Feather'} />
                  <span className="grow">
                    <strong>{v ? 'Timed' : 'Self-paced'}</strong>
                    <small>{v ? minutes(scope) + ' min' : 'No time limit'}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <aside className="test-overview">
            <div className="paper-scene">
              <PaperPrint />
            </div>
            <div className="overview-copy">
              <div className="eyebrow">
                {paperName(paper)} · {size} questions
              </div>
              <h2>{scopeTitle(scope)}</h2>
              {['Listening', 'Reading'].map((label, k) => {
                const count = indices(scope).filter((i) => Math.floor(i / 20) === k).length
                return (
                  count > 0 && (
                    <div className="split test-line" key={label}>
                      <span>{label}</span>
                      <strong>
                        {count} questions{timed ? ' · ' + count * (k ? 1 : 0.6) + ' min' : ''}
                      </strong>
                    </div>
                  )
                )
              })}
              <p>
                {timedFull
                  ? 'Each section has its own timer. Once you start reading, listening answers are locked. '
                  : ''}
                {timed
                  ? 'The timer keeps running if you leave.'
                  : 'Save your place and return at any time.'}{' '}
                {indices(scope)[0] < 20 &&
                  (timed ? 'Two plays per question.' : 'Replay as often as you like.')}
              </p>
              <button className="primary" onClick={launch}>
                Start test <Icon name="ArrowRight" size={18} />
              </button>
            </div>
          </aside>
        </section>
      )}
      <div className="test-disclaimer">
        <Icon name="Lightbulb" size={17} />
        <span>
          Original practice material based on the{' '}
          <a href="https://www.chinesetest.cn/hsk" target="_blank" rel="noreferrer">
            HSK 3.0 sample format
          </a>
          . Timings cover answering time. Listening uses individual word recordings. Scores are for
          practice only.
        </span>
      </div>
      <section className="test-history">
        <div className="split">
          <h2>Test history</h2>
          {history.length > 5 && (
            <button className="text" onClick={() => setAll(!all)}>
              {all ? 'Show fewer' : 'Show all'}
            </button>
          )}
        </div>
        {history.length ? (
          history.slice(0, all ? 30 : 5).map((r) => {
            const marks = score(r)
            return (
              <a href={resultUrl(r.id)} key={r.id} className="test-history-row">
                <span className="score-small">{marks.percent}%</span>
                <span className="grow">
                  <strong>
                    {paperName(r.paper)} · {scopeTitle(r.scope)}
                  </strong>
                  <small>
                    {dateLabel(r.ended)} · {r.timed ? 'Timed' : 'Self-paced'}
                  </small>
                </span>
                <strong>
                  {marks.correct} / {marks.total}
                </strong>
                <Icon name="ChevronRight" size={17} />
              </a>
            )
          })
        ) : (
          <p>Completed tests and answer explanations will appear here.</p>
        )}
        {history.length > 0 && <small>Your last 30 results are available here.</small>}
      </section>
    </div>
  )
}
function Runner({ run }: { run: Run }) {
  const [now, setNow] = useState(Date.now)
  const [pin, setPin] = useState(true)
  const [confirm, setConfirm] = useState(false)
  const [map, setMap] = useState(false)
  const [notice, setNotice] = useState('')
  const index = run.index
  const list = available(run)
  const position = list.indexOf(index)
  const first = position === 0
  const last = position === list.length - 1
  const section = inListening(run)
  const title = section ? 'Finish listening' : 'Finish test'
  const question = papers[run.paper][index]
  const remaining = run.deadline - now
  const count = answered(run, list)
  const blanks = list.length - count
  const flags = list.filter((i) => run.flagged.includes(i)).length
  const mark = useRef(document.hidden ? 0 : Date.now())
  const saveAction = (action: string, value: number | null = null) => {
    const current = testBook().current
    if (!current || current.id !== run.id || current.index !== index) return
    const at = Date.now()
    const elapsed = mark.current ? Math.max(0, at - mark.current) : 0
    mark.current = document.hidden ? 0 : at
    const next = updateTest(current, action, value, elapsed, at)
    if (next?.ended) {
      stopAudio()
      location.replace(resultUrl(next.id))
      return
    }
    if (next && next.deadline !== run.deadline) {
      setConfirm(false)
      setMap(false)
    }
    if (next && index !== next.index) {
      setMap(false)
      setNotice(
        next.deadline === run.deadline
          ? ''
          : at >= run.deadline
            ? 'Listening time is up. Reading has started.'
            : 'Listening answers saved. Reading has started.',
      )
      window.scrollTo(0, 0)
    }
    setNow(at)
    refresh()
  }
  const actionRef = useRef(saveAction)
  actionRef.current = saveAction
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) actionRef.current('save')
      else {
        mark.current = Date.now()
        setNow(Date.now())
      }
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      stopAudio()
    }
  }, [])
  useEffect(() => {
    if (!run.timed) return
    const tick = () => {
      const value = Date.now()
      if (value >= run.deadline) actionRef.current('time')
      else setNow(value)
    }
    tick()
    const handle = setInterval(tick, 500)
    return () => clearInterval(handle)
  }, [run.timed, run.deadline])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        dialog.open ||
        confirm ||
        map ||
        e.defaultPrevented ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.repeat
      )
        return
      const key = e.key.toLowerCase()
      const v = /^[a-f]$/.test(key)
        ? key.charCodeAt(0) - 97
        : /^[1-6]$/.test(key)
          ? Number(key) - 1
          : -1
      if (v >= 0 && v < question.choices.length) actionRef.current('answer', v)
      else if (key === 'arrowleft' && !first) actionRef.current('jump', index - 1)
      else if (key === 'arrowright' && !last) actionRef.current('jump', index + 1)
      else return
      e.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [index, confirm, map, first, last, question])
  function finish() {
    stopAudio()
    setMap(false)
    setConfirm(true)
    window.scrollTo(0, 0)
  }
  return (
    <div className="test-runner">
      <div className="test-status">
        <div className="split test-top">
          <button
            className="text"
            onClick={() => {
              saveAction('save')
              if (testBook().current) location.hash = hub
            }}
          >
            <Icon name="ChevronLeft" size={16} />
            Save &amp; exit
          </button>
          <strong>{paperName(run.paper)}</strong>
          {run.timed ? (
            <time className={remaining < 60000 ? 'low' : ''} aria-label="Time remaining">
              <Icon name="Clock3" size={17} />
              {clock(remaining)}
            </time>
          ) : (
            <small>Self-paced</small>
          )}
        </div>
        <div className="test-track">
          <progress className="track" max={list.length} value={count} aria-label="Questions answered" />
        </div>
      </div>
      {notice && (
        <p className="help" role="status">
          {notice}
        </p>
      )}
      <div className="exam-work">
        <section className="exam-page">
          {confirm ? (
            <div className="test-confirm">
              <Glyph name="CircleCheck" />
              <h2>{title}?</h2>
              <p>
                {count} of {list.length} answered · {flags} flagged.{' '}
                {blanks > 0
                  ? blanks +
                    ' unanswered ' +
                    (blanks === 1 ? 'question counts' : 'questions count') +
                    ' as incorrect.'
                  : 'All answers selected.'}
              </p>
              <p>
                {section
                  ? 'You will have 20 minutes for reading. Listening answers will be locked.'
                  : 'Your score will be saved to your test history.'}
              </p>
              <div className="flex flex-wrap">
                <button className="secondary" onClick={() => setConfirm(false)}>
                  Go back
                </button>
                <button className="primary" onClick={() => saveAction('submit')}>
                  {section ? 'Start reading' : 'Submit test'}
                  <Icon name="ArrowRight" size={17} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="split test-label">
                <div>
                  <div className="eyebrow">
                    {index < 20 ? 'Listening' : 'Reading'} · Part {(question.part % 4) + 1}
                  </div>
                  <div className="test-number" aria-live="polite">
                    Question {index + 1} · {parts[question.part][0]}
                  </div>
                </div>
                <button
                  className="test-flag"
                  aria-label="Flag question"
                  aria-pressed={run.flagged.includes(index)}
                  onClick={() => saveAction('flag')}
                >
                  <Icon name="Bookmark" size={18} />
                  {run.flagged.includes(index) ? 'Flagged' : 'Flag'}
                </button>
              </div>
              <Item
                key={question.id}
                question={question}
                selected={run.answers[index]}
                choose={(v) => saveAction('answer', v)}
                pinyin={pin}
                plays={run.timed ? run.plays[index] : undefined}
                onPlayed={() => saveAction('played')}
              />
              <div className="test-inline">
                <button
                  className="text"
                  disabled={run.answers[index] === null}
                  onClick={() => saveAction('answer')}
                >
                  Clear answer
                </button>
                {(!question.audio || !question.pictures) && (
                  <label>
                    <input type="checkbox" checked={pin} onChange={() => setPin(!pin)} /> Show pinyin
                  </label>
                )}
              </div>
              <div className="split exam-controls">
                <button
                  className="secondary"
                  disabled={first}
                  onClick={() => saveAction('jump', index - 1)}
                >
                  <Icon name="ChevronLeft" size={16} />
                  Previous
                </button>
                <button
                  className="primary"
                  onClick={() => (last ? finish() : saveAction('jump', index + 1))}
                >
                  {last ? title : 'Next'}
                  <Icon name="ArrowRight" size={17} />
                </button>
              </div>
            </>
          )}
        </section>
        <aside className={'answer-panel' + (map ? ' expanded' : '')}>
          <button
            className="split answer-toggle"
            aria-expanded={map}
            onClick={(e) => {
              if (!map) {
                const el = e.currentTarget
                requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }))
              }
              setMap(!map)
            }}
          >
            <span className="flex">
              <Icon name="Rows3" size={17} />
              Answer sheet
            </span>
            <span>
              {count} / {list.length} <Icon name="ChevronRight" size={16} />
            </span>
          </button>
          <div className="answer-body">
            <div className="split">
              <h2>Answer sheet</h2>
              <small>
                {count} / {list.length}
              </small>
            </div>
            {['Listening', 'Reading'].map((label, n) => {
              const set = list.filter((i) => Math.floor(i / 20) === n)
              return (
                set.length > 0 && (
                  <div key={n}>
                    <strong>{label}</strong>
                    <div className="answer-map">
                      {set.map((i) => {
                        const flag = run.flagged.includes(i)
                        const given = run.answers[i] !== null
                        return (
                          <button
                            key={i}
                            aria-label={
                              'Question ' +
                              (i + 1) +
                              (given ? ', answered' : ', unanswered') +
                              (flag ? ', flagged' : '')
                            }
                            className={(given ? 'given' : '') + (flag ? ' flagged' : '')}
                            aria-current={index === i ? 'step' : undefined}
                            onClick={() => {
                              setConfirm(false)
                              saveAction('jump', i)
                              setMap(false)
                              window.scrollTo(0, 0)
                            }}
                          >
                            {i + 1}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              )
            })}
            <div className="test-legend">
              <span>{blanks} unanswered</span>
              <span>{flags} flagged</span>
            </div>
            {!confirm && (
              <button className="secondary" onClick={finish}>
                {title}
              </button>
            )}
          </div>
        </aside>
      </div>
      <p className="test-guidance">
        {run.timed
          ? 'The clock continues if you leave this page.'
          : 'Your answers are saved as you go.'}{' '}
        <span>Use A–F to answer and ← → to move.</span>
      </p>
    </div>
  )
}
function Results({ run }: { run: Run }) {
  const { rows, correct, total, percent, groups, skipped } = score(run)
  const missed = rows.filter((row) => !row.right)
  const wrongWords = deck().filter((w) => missed.some((r) => r.question.focus === wordKey(w)))
  const [filter, setFilter] = useState(missed.length ? 'Missed' : 'All')
  const [opened, setOpened] = useState(-1)
  const prior = testBook().history.find(
    (t) => t.ended < run.ended && run.scope === t.scope && run.timed === t.timed,
  )
  const delta = prior ? percent - score(prior).percent : 0
  const items = rows.filter(
    (row) =>
      filter === 'All' || (filter === 'Missed' && !row.right) || (filter === 'Flagged' && row.flagged),
  )
  const playAgain = (ids: string[]) =>
    start(
      ids.map((id) => [skill, id]),
      'Practice tests',
    )
  const time = run.activeMs.reduce((sum, v) => sum + v, 0)
  const weakest = [...groups].sort((a, b) => a.correct - b.correct)[0]
  return (
    <div className="test-report">
      <Back />
      <Heading
        label={paperName(run.paper) + ' · ' + scopeTitle(run.scope)}
        title="Test results"
        text={
          dateLabel(run.ended) +
          ' · ' +
          (run.timed ? 'Timed' : 'Self-paced') +
          ' · ' +
          clock(time) +
          ' active'
        }
      />
      <section className="report-top">
        <div className="report-summary">
          <div className="ring-score">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="44" />
              <circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray={percent + ' 100'} />
            </svg>
            <strong>{percent}%</strong>
          </div>
          <div>
            <h2>
              {correct} of {total} correct
            </h2>
            <p>
              {total - correct - skipped} incorrect · {skipped} unanswered
            </p>
            {prior && (
              <small>
                {delta === 0
                  ? 'Same score as last time'
                  : (delta > 0 ? '+' : '') +
                    delta +
                    ' percentage points vs. previous ' +
                    scopeTitle(run.scope).toLowerCase()}
              </small>
            )}
          </div>
        </div>
        <div className="report-bars">
          {['Listening', 'Reading'].map((section, i) => {
            const set = groups.filter((g) => Math.floor(g.part / 4) === i)
            if (!set.length) return null
            const right = set.reduce((n, g) => n + g.correct, 0)
            const count = set.length * 5
            return (
              <div key={section}>
                <div className="split">
                  <strong>{section}</strong>
                  <span>
                    {right} / {count}
                  </span>
                </div>
                <progress className="track" value={right} max={count} aria-label={section} />
              </div>
            )
          })}
        </div>
      </section>
      <div className="report-actions">
        <div className="grow">
          <strong>
            {missed.length ? 'Focus on ' + weakest.title.toLowerCase() : 'All answers correct'}
          </strong>
          <p>
            {missed.length
              ? 'Missed questions go to your Mistake Notebook. A correct retry clears the item without changing this result.'
              : 'Try another paper or review your flagged questions.'}
          </p>
        </div>
        {missed.length ? (
          <div className="flex flex-wrap">
            <button className="secondary" onClick={() => createDeck(wrongWords)}>
              <Icon name="Plus" size={17} />
              Deck · {wrongWords.length}
            </button>
            <button className="primary" onClick={() => playAgain(missed.map((row) => row.question.id))}>
              Retry missed · {missed.length}
              <Icon name="RotateCcw" size={16} />
            </button>
          </div>
        ) : (
          <a className="primary" href={hub}>
            More tests
            <Icon name="ArrowRight" size={16} />
          </a>
        )}
      </div>
      {groups.length > 1 && (
        <details className="report-breakdown">
          <summary>Score by part</summary>
          <div>
            {groups.map((g) => (
              <div className="split" key={g.part}>
                <span>
                  {g.part < 4 ? 'Listening' : 'Reading'} {(g.part % 4) + 1} · {g.title}
                </span>
                <strong>
                  {g.correct} / {g.total}
                </strong>
              </div>
            ))}
          </div>
        </details>
      )}
      <section className="answer-review">
        <div className="split flex-wrap">
          <h2>Answer review</h2>
          <div className="tabs">
            {['All', 'Missed', 'Flagged'].map((label, i) => (
              <button
                key={label}
                className={filter === label ? 'active' : ''}
                aria-pressed={filter === label}
                onClick={() => {
                  setFilter(label)
                  setOpened(-1)
                  stopAudio()
                }}
              >
                {label} · {[total, missed.length, run.flagged.length][i]}
              </button>
            ))}
          </div>
        </div>
        {items.map(({ question: q, right, answer, flagged }) => {
          const open = q.index === opened
          return (
            <article className="review-row" key={q.id}>
              <button
                className="review-summary"
                aria-expanded={open}
                onClick={() => {
                  stopAudio()
                  setOpened(open ? -1 : q.index)
                }}
              >
                <span className={'mark-result ' + (right ? 'positive' : '')}>
                  <Icon name={right ? 'Check' : answer === null ? 'Clock3' : 'X'} size={17} />
                </span>
                <span className="grow">
                  <small>
                    Question {q.index + 1} · {parts[q.part][0]} {flagged ? ' · Flagged' : ''}
                  </small>
                  <strong>{q.prompt.replaceAll('\n', ' ')}</strong>
                  {!right && <small>Your answer · {choiceText(q, answer)}</small>}
                </span>
                <Icon name="ChevronRight" size={17} />
              </button>
              {open && (
                <div className="review-expanded">
                  <Item question={q} selected={answer} review />
                  <div className="split flex-wrap">
                    <button
                      className="secondary"
                      data-action={'details:' + encodeURIComponent(q.focus)}
                    >
                      <Icon name="BookOpen" size={17} />
                      Study {q.focus}
                    </button>
                    <button className="text" onClick={() => playAgain([q.id])}>
                      Try again
                      <Icon name="RotateCcw" size={16} />
                    </button>
                  </div>
                </div>
              )}
            </article>
          )
        })}
        {!items.length && (
          <p>{filter === 'Flagged' ? 'No questions were flagged.' : 'No missed questions.'}</p>
        )}
      </section>
    </div>
  )
}
