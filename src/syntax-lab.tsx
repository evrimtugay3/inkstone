import React, { useRef, useState } from 'react'
import { Icon } from './components'
import { Back } from './class-core'
import { seedForRound } from './sin-core'
import { get107, change107, resume107 } from './standard-core'
import { day } from '../public/study.js'
import { lessons, lessonLabel, path107, page107, type Chapter } from '../public/sin107.js'
import {
  gradeLab,
  labId,
  labOrder,
  matchesSentence,
  normalizedSentence,
  scrambleChunks,
  sentenceFor,
} from '../public/syntax-lab.js'

// Keep ambiguous transcriptions of personal names out of the language test.
const people = [
  ['Xiao Lin', '小林'],
  ['Xiao Li', '小李'],
  ['Xiao Wang', '小王'],
  ['Lin An', '林安'],
  ['Mr. Wang', '王先生'],
  ['Teacher Wang', '王老师'],
]
const names = { builder: 'Sentence builder', translate: 'Translation practice' }
type Kind = keyof typeof names
type Score = 'correct' | 'miss' | 'guided'
const url = (kind: Kind, key: number) => path107 + '/' + kind + '/' + key

function Prompt({
  kind,
  unit,
  index,
  last,
  onNext,
}: {
  kind: Kind
  unit: Chapter
  index: number
  last: boolean
  onNext: (result: Score) => void
}) {
  const { answer, why, prompt, alternatives } = sentenceFor(unit.key, index)
  const [tiles] = useState(() => scrambleChunks(unit.key, index, seedForRound()))
  const [order, setOrder] = useState<number[]>([])
  const [typed, setTyped] = useState('')
  const [guided, hint] = useState(false)
  const [bank, switchBank] = useState(false)
  const peopleInPrompt = people.filter(([name]) => prompt.includes(name))
  const [result, grade] = useState<Score>()
  const submitted = useRef(false)
  const next = useRef<HTMLButtonElement>(null)
  const composing = useRef(false)
  const translate = kind === 'translate'
  const write = translate && !bank
  const response = write ? typed : order.map((id) => tiles[id]).join('')
  const ready = write ? !!normalizedSentence(typed) : order.length === tiles.length
  const matched = matchesSentence(unit.key, index, response)
  function check() {
    if (submitted.current || !ready || composing.current) return
    submitted.current = true
    if (!guided) {
      const key = labId(kind, unit.key, index)
      const lab = { ...get107().lab }
      const score = gradeLab(lab[key], matched, false, day())
      if (!score || !change107({ lab: { ...lab, [key]: score } })) {
        submitted.current = false
        return
      }
    }
    grade(guided ? 'guided' : matched ? 'correct' : 'miss')
    requestAnimationFrame(() => next.current?.focus())
  }
  const note = unit.notes
  return (
    <>
      <div className="sl-prompt">
        <small>
          {guided
            ? 'Guided practice · ungraded'
            : write
              ? 'Translate into simplified Chinese'
              : 'Put the words in order'}
        </small>
        <h2>{prompt}</h2>
        {write && !!peopleInPrompt.length && (
          <small>{peopleInPrompt.map(([name, zh]) => name + ' · ' + zh).join('   /   ')}</small>
        )}
      </div>
      {write ? (
        <>
          <textarea
            aria-label="Chinese translation"
            lang="zh-Hans"
            placeholder="Type your translation…"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={!!result}
            rows={2}
            spellCheck={false}
            maxLength={120}
            onCompositionStart={() => (composing.current = true)}
            onCompositionEnd={() => (composing.current = false)}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                !composing.current &&
                e.nativeEvent.keyCode !== 229
              ) {
                e.preventDefault()
                check()
              }
            }}
          />
          {!result && (
            <div className="sl-tools">
              <small>Spacing and punctuation are optional.</small>
              <button
                className="text"
                onClick={() => {
                  hint(true)
                  switchBank(true)
                }}
              >
                <Icon name="Lightbulb" size={16} />
                Use word bank · ungraded
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="sl-line" aria-label="Your sentence" role="group" lang="zh-Hans">
            {!order.length && <small lang="en">Select words below to build your sentence.</small>}
            {order.map((id, pos) => (
              <button
                key={id}
                disabled={!!result}
                aria-label={'Remove ' + tiles[id] + ' in position ' + (pos + 1)}
                onClick={() => setOrder(order.filter((x) => x !== id))}
              >
                {tiles[id]}
              </button>
            ))}
          </div>
          {!result && (
            <>
              <div className="sl-tools">
                <small>
                  {order.length} of {tiles.length} placed
                </small>
                {guided && (
                  <button className="text" onClick={() => switchBank(false)}>
                    Type instead
                  </button>
                )}
                <button
                  className="text"
                  disabled={!order.length}
                  onClick={() => setOrder(order.slice(0, -1))}
                >
                  <Icon name="Undo2" size={16} />
                  Undo
                </button>
                <button className="text" disabled={!order.length} onClick={() => setOrder([])}>
                  <Icon name="RotateCcw" size={16} />
                  Reset
                </button>
              </div>
              <div className="sl-bank" aria-label="Word bank" role="group" lang="zh-Hans">
                {tiles.map((chunk, id) => (
                  <button
                    key={id}
                    disabled={order.includes(id)}
                    onClick={() => setOrder([...order, id])}
                  >
                    {chunk}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {result && (
        <div className="sl-feedback" data-match={matched} role="status">
          <strong>
            <Icon name={matched ? 'CircleCheck' : 'Repeat2'} size={18} />
            {matched ? 'Accepted' : 'Compare with the model'}
            {guided ? ' · ungraded' : ''}
          </strong>
          <div lang="zh-Hans">{answer}</div>
          <p>{why}</p>
          {!matched && translate && (
            <p>Only listed answers match automatically. Other translations may also be valid.</p>
          )}
          {translate && !!alternatives.length && (
            <details>
              <summary>Other accepted forms · {alternatives.length}</summary>
              <ul lang="zh-Hans">
                {alternatives.map((value) => (
                  <li key={value}>{value}</li>
                ))}
              </ul>
            </details>
          )}
          <a href={page107(unit.level, note)} className="text">
            Lesson notes · PDF {note}
            <Icon name="ArrowUpRight" size={14} />
          </a>
        </div>
      )}
      <div className="sl-end">
        <small>
          {guided
            ? result
              ? 'Try again without the word bank to earn credit.'
              : 'This item is now ungraded.'
            : translate
              ? 'Answers are checked against local examples.'
              : 'Select a placed word to remove it.'}
        </small>
        {result ? (
          <button className="primary" ref={next} onClick={() => onNext(result)}>
            {last ? 'Finish' : 'Next'}
            <Icon name="ArrowRight" size={17} />
          </button>
        ) : (
          <button disabled={!ready} className="primary" onClick={check}>
            Check answer
            <Icon name="Check" size={16} />
          </button>
        )}
      </div>
    </>
  )
}
function Set107({ kind, unit }: { kind: Kind; unit: Chapter }) {
  const order = () => labOrder(get107().lab || {}, kind, unit.key)
  const [ids, setIds] = useState(order)
  const [scores, setScores] = useState<Score[]>([])
  const [round, newRound] = useState(0)
  const pane = useRef<HTMLElement>(null)
  const pos = scores.length
  const done = pos === ids.length
  const misses = ids.filter((_, i) => scores[i] === 'miss')
  const guides = ids.filter((_, i) => scores[i] === 'guided')
  const other = kind === 'translate' ? 'builder' : 'translate'
  function advance(next: Score[]) {
    setScores(next)
    pane.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
  function restart(next: number[]) {
    setIds(next)
    newRound(round + 1)
    advance([])
  }
  return (
    <div className="cl-page sn-page sn-room sl-lab">
      <div className="sn-topline">
        <Back to={path107 + '/workbook/' + unit.key} label="Workbook" />
        <a className="text" href={url(other, unit.key)}>
          <Icon name={kind === 'translate' ? 'Rows3' : 'Languages'} size={17} />
          {names[other]}
        </a>
      </div>
      <div className="sl-title">
        <div>
          <div className="eyebrow">SIN 107 · {lessonLabel(unit.key)}</div>
          <h1>{names[kind]}</h1>
        </div>
        <select
          aria-label="Practice lesson"
          value={unit.key}
          onChange={(e) => (location.hash = url(kind, +e.target.value))}
        >
          {[1, 2].map((level) => (
            <optgroup key={level} label={'HSK ' + level}>
              {lessons
                .filter((l) => l.level === level)
                .map((l) => (
                  <option key={l.key} value={l.key}>
                    {lessonLabel(l.key)} · {l.title}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>
      <section className="sn-panel" tabIndex={-1} ref={pane}>
        <div className="sn-topline">
          <span className="eyebrow">{unit.title}</span>
          <strong>
            {Math.min(pos + 1, ids.length)} / {ids.length}
          </strong>
        </div>
        <div className="sl-track" aria-label="Sentence progress" role="group">
          {ids.map((id, i) => (
            <i key={id} data-score={scores[i] || (i === pos ? 'here' : '')} />
          ))}
        </div>
        {!done ? (
          <Prompt
            key={round + '-' + pos}
            kind={kind}
            unit={unit}
            index={ids[pos]}
            last={pos + 1 === ids.length}
            onNext={(score) => advance([...scores, score])}
          />
        ) : (
          <div className="sl-result">
            <h2>
              {ids.length - misses.length - guides.length} of {ids.length} correct without hints
            </h2>
            <p>
              {misses.length ? misses.length + ' to revisit. ' : ''}
              {guides.length
                ? guides.length + ' used the word bank and were ungraded.'
                : !misses.length
                  ? 'All answers matched. Try the other practice mode.'
                  : ''}
            </p>
            <div className="sn-buttons">
              {!!(misses.length + guides.length) && (
                <button className="primary" onClick={() => restart([...misses, ...guides])}>
                  <Icon name="Repeat2" size={17} />
                  Retry · {misses.length + guides.length}
                </button>
              )}
              <a
                href={url(other, unit.key)}
                className={misses.length + guides.length ? 'secondary' : 'primary'}
              >
                {names[other]}
                <Icon name="ArrowRight" size={17} />
              </a>
              <button className="text" onClick={() => restart(order())}>
                Repeat lesson
              </button>
            </div>
            {ids.map((id, i) => {
              const { answer, prompt } = sentenceFor(unit.key, id)
              return (
                <div className="sl-review" key={id}>
                  <span className="grow">
                    <small>{prompt}</small>
                    <span lang="zh-Hans">{answer}</span>
                  </span>
                  <strong data-score={scores[i]}>
                    {scores[i] === 'correct'
                      ? 'Correct'
                      : scores[i] === 'guided'
                        ? 'Guided'
                        : 'Review'}
                  </strong>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export function SyntaxLab({ kind, initial }: { kind: Kind; initial?: string }) {
  const unit = lessons[Number(initial) - 1] || resume107(get107().volume || 1)
  return <Set107 key={kind + '-' + unit.key} kind={kind} unit={unit} />
}
