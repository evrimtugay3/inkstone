import React, { useState, useRef, useEffect } from 'react'
import { Icon } from './components'
import { strokes } from '../public/strokes.js'
import { appendStroke, pathsOf, validInk } from '../public/exam-ink.js'
import { type Question, type Answer } from '../public/exams.js'

function Guidelines() {
  return (
    <path
      d="M0 128H256M128 0V256M0 0L256 256M256 0L0 256"
      stroke="currentColor"
      strokeWidth="1"
      opacity=".2"
      strokeDasharray="4 5"
    />
  )
}
function Print({
  character,
  hidden = [],
  reveal = false,
}: {
  character: string
  hidden?: number[]
  reveal?: boolean
}) {
  const model = (strokes as Record<string, { strokes: string[] }>)[character]
  return (
    <svg
      className="ink-cell"
      viewBox="0 0 256 256"
      role="img"
      aria-label={hidden.length && !reveal ? 'Incomplete character' : character}
    >
      <Guidelines />
      <g transform="translate(16 212) scale(.21875 -.21875)">
        {model?.strokes.map((d, i) =>
          hidden.includes(i) && !reveal ? null : (
            <path key={i} d={d} fill={hidden.includes(i) ? 'var(--rust)' : 'currentColor'} />
          ),
        )}
      </g>
      {!model && (
        <text x="128" y="195" fill="currentColor" fontSize="188" textAnchor="middle">
          {character}
        </text>
      )}
    </svg>
  )
}
export function ComponentPrompt({
  q,
  pinyin,
  review,
}: {
  q: Question
  pinyin: boolean
  review: boolean
}) {
  return (
    <div className="component-prompt">
      {pinyin && <div className="py">{q.py}</div>}
      <div lang="zh-Hans" className="component-word">
        {[...q.prompt].map((h, i) => (
          <span key={i} className={i === q.targetIndex ? 'missing-piece' : ''}>
            <Print character={h} hidden={i === q.targetIndex ? q.missingStrokes : []} reveal={review} />
          </span>
        ))}
      </div>
    </div>
  )
}
type Props = {
  q: Question
  selected: Answer
  choose?: (v: Answer) => void
  pinyin: boolean
  review: boolean
}
type Point = [number, number]
const toPoints = (line: number[][]) => line.map((p) => p.join(',')).join(' ')
function Lines({ value }: { value: Answer }) {
  return (
    <>
      <Guidelines />
      {pathsOf(value).map((line, i) => (
        <polyline key={i} points={toPoints(line)} />
      ))}
    </>
  )
}
function Pad({ value, onChange }: { value: Answer; onChange: (a: Answer) => void }) {
  const path = useRef<Point[]>([])
  const active = useRef<number | null>(null)
  const preview = useRef<SVGPolylineElement>(null)
  const position = (e: React.PointerEvent<SVGSVGElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect()
    const at = (v: number) => Math.min(255, Math.max(0, Math.round((v * 255) / r.width)))
    return [at(e.clientX - r.left), at(e.clientY - r.top)]
  }
  const cancel = () => {
    active.current = null
    path.current = []
    preview.current?.setAttribute('points', '')
  }
  function move(e: React.PointerEvent<SVGSVGElement>) {
    if (e.pointerId !== active.current) return
    const point = position(e),
      prior = path.current.at(-1)!
    if (Math.hypot(prior[0] - point[0], prior[1] - point[1]) >= 1.5) path.current.push(point)
    preview.current?.setAttribute('points', toPoints(path.current))
  }
  const count = pathsOf(value).length
  return (
    <div className="writing-pad">
      <svg
        role="img"
        aria-label="Draw one character"
        className="ink-cell ink-sheet"
        viewBox="0 0 256 256"
        onPointerDown={(e) => {
          if (active.current !== null || e.button !== 0 || count >= 24) return
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
          active.current = e.pointerId
          path.current = [position(e)]
        }}
        onPointerMove={move}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onPointerUp={(e) => {
          if (active.current !== e.pointerId) return
          move(e)
          if (path.current.length > 1) onChange(appendStroke(value, path.current))
          cancel()
        }}
      >
        <Lines value={value} />
        <polyline ref={preview} />
      </svg>
      <div className="split">
        <small aria-live="polite">
          {count} {count === 1 ? 'stroke' : 'strokes'}
        </small>
        <button
          className="text"
          disabled={!count}
          onClick={() => onChange(count > 1 ? String(value).slice(0, -48) : null)}
        >
          <Icon name="RotateCcw" size={14} />
          Undo
        </button>
      </div>
    </div>
  )
}
function TypeAnswer({ value, onChange }: { value: Answer; onChange: (a: Answer) => void }) {
  const [raw, setRaw] = useState(String(value ?? ''))
  const composing = useRef(false)
  const [invalid, setInvalid] = useState(false)
  useEffect(() => {
    if (!composing.current) {
      setRaw(String(value ?? ''))
      setInvalid(false)
    }
  }, [value])
  function commit(input: string) {
    const clean = input.trim()
    if (!clean || /^\p{Script=Han}$/u.test(clean)) {
      setInvalid(false)
      setRaw(clean)
      onChange(clean || null)
    } else {
      setInvalid(true)
      setRaw(String(value ?? ''))
    }
  }
  return (
    <label className="hanzi-answer">
      <input
        aria-label="Type one Chinese character"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        lang="zh-Hans"
        className="zh"
        value={raw}
        placeholder="字"
        onCompositionStart={() => {
          composing.current = true
        }}
        onCompositionEnd={(e) => {
          composing.current = false
          commit(e.currentTarget.value)
        }}
        onChange={(e) => {
          setRaw(e.target.value)
          if (!composing.current) commit(e.target.value)
        }}
      />
      <small aria-live="polite">
        {invalid
          ? 'Use a Chinese keyboard to enter one character.'
          : 'Enter one simplified Chinese character.'}
      </small>
    </label>
  )
}
export function CharacterTask({ q, selected, choose, pinyin, review }: Props) {
  const ink = validInk(selected)
  const typed = !!selected && !ink
  const [drawing, setDrawing] = useState(!typed)
  const answer = q.choices[0].text
  const [before, after] = q.prompt.split('＿')
  return (
    <div className="write-exam">
      <div className="test-stem">
        {pinyin && <div className="py">{q.py}</div>}
        <div className="zh" lang="zh-Hans">
          {before}
          <span className={review ? 'cloze-gap completed' : 'cloze-gap'}>
            {review ? answer : q.clue}
          </span>
          {after}
        </div>
      </div>
      {review ? (
        <div className="ink-comparison">
          <div>
            <small>Your answer</small>
            {ink ? (
              <svg className="ink-cell ink-sheet" viewBox="0 0 256 256">
                <Lines value={selected} />
              </svg>
            ) : (
              <div className={typed ? 'ink-cell zh' : 'ink-cell'}>{selected ?? 'Skipped'}</div>
            )}
          </div>
          <div>
            <small>Model</small>
            <Print character={answer} />
          </div>
        </div>
      ) : (
        <>
          <div className="tabs" aria-label="Answer method">
            {['Draw', 'Type'].map((name, i) => (
              <button
                key={name}
                aria-pressed={drawing === !i}
                className={drawing === !i ? 'active' : ''}
                onClick={() => setDrawing(i === 0)}
              >
                {name}
              </button>
            ))}
          </div>
          {drawing ? (
            <Pad value={ink ? selected : null} onChange={(v) => choose?.(v)} />
          ) : (
            <TypeAnswer value={typed ? selected : null} onChange={(v) => choose?.(v)} />
          )}
          <p className="ink-tip">
            {drawing && typed
              ? 'Your typed answer stays saved until you draw.'
              : !drawing && ink
                ? 'Your drawing stays saved until you enter a character.'
                : drawing
                  ? 'Use stroke order. Each stroke saves as you draw.'
                  : ''}
          </p>
        </>
      )}
    </div>
  )
}
