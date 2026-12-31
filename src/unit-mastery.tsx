import React, { useState } from 'react'
import { Icon } from './components'
import { Back } from './class-core'
import { day, state } from '../public/study.js'
import { get107, practice107 } from './standard-core'
import { priority } from '../public/sin-study.js'
import { seedForRound } from './sin-core'
import { path107, material107 } from '../public/sin107.js'
import { masteryRows, dashboard, masteryPath } from '../public/study-dashboard.js'

type Row = ReturnType<typeof masteryRows>[number]
const groups = ['SIN 123', 'HSK 1', 'HSK 2']
const pct = (n: number | null) => (n === null ? '—' : n + '%')
function RowDetail({ u }: { u: Row }) {
  return (
    <details className="um-row">
      <summary>
        <span className="um-no">{String(((u.key - 1) % 15) + 1).padStart(2, '0')}</span>
        <span className="grow">
          <strong>{u.title}</strong>
          <small>
            {u.seen ? u.seen + ' / ' + u.total + ' practiced' : 'Not started'}
            {u.due > 0 && ' · ' + u.due + ' due'}
            {u.missed > 0 && ' · ' + u.missed + ' missed'}
          </small>
        </span>
        <span className="um-score">
          <progress max={u.total * 2} value={u.points} aria-label={u.label + ' mastery'} />
          <b>{pct(u.percent)}</b>
        </span>
        <span className="um-accuracy">
          <b>{pct(u.accuracy)}</b>
          <small>Accuracy</small>
        </span>
        <Icon name="ChevronRight" size={16} />
      </summary>
      <div className="um-inner">
        <div className="sd-between">
          <a href={u.href}>
            <span lang="zh-Hans">{u.zh}</span>
            <Icon name="ArrowUpRight" size={15} />
          </a>
          <small>
            {u.hits} correct in {u.attempts} attempts
          </small>
        </div>
        {u.parts.map((p, i) => (
          <a
            className="um-detail"
            key={p.name}
            href={p.href}
            onClick={(e) => {
              if (!u.level || i > 1 || e.metaKey || e.shiftKey || e.ctrlKey || e.altKey) return
              e.preventDefault()
              practice107(
                'workbook',
                [u.key],
                priority(
                  material107([u.key], i === 0 ? 'words' : 'sentences'),
                  get107(),
                  day(),
                  seedForRound(),
                ),
              )
            }}
          >
            <span className="grow">
              <strong>{p.name}</strong>
              <small>
                {p.ready}/{p.total} mastered{p.missed ? ' · ' + p.missed + ' to retry' : ''}
              </small>
            </span>
            <span>{pct(p.percent)}</span>
            <Icon name="ArrowRight" size={15} />
          </a>
        ))}
        <div className="um-actions">
          <a href={u.href}>Lesson plan</a>
          {u.level > 0 && <a href={path107 + '/grammar/' + u.key}>Grammar explorer</a>}
        </div>
      </div>
    </details>
  )
}
export function UnitMastery({ initial }: { initial?: string }) {
  const [level, select] = useState(initial === '0' ? 0 : initial === '2' ? 2 : 1)
  const [mode, filter] = useState('all')
  const all = masteryRows(state.courseBooks || {}, day())
  const group = all.filter((u) => u.level === level)
  const shown = group.filter(
    (u) => mode === 'all' || (mode === 'new' ? !u.seen : !!(u.due || u.missed)),
  )
  const total = group.reduce((n, u) => n + u.total, 0)
  const sum = (key: 'hits' | 'points' | 'attempts' | 'seen' | 'ready') =>
    group.reduce((n, u) => n + u[key], 0)
  const percent =
    sum('ready') === total ? 100 : Math.min(99, Math.round((50 * sum('points')) / total))
  const attempts = sum('attempts')
  function choose(n: number) {
    select(n)
    filter('all')
    history.replaceState(history.state, '', masteryPath + '/' + n)
  }
  return (
    <div className="cl-page sd-page um-page">
      <Back to={dashboard} label="Study dashboard" />
      <div className="sd-between sd-title">
        <h1>Unit mastery</h1>
        <div className="um-groups">
          {[1, 2, 0].map((n) => (
            <button key={n} onClick={() => choose(n)} aria-pressed={level === n}>
              {groups[n]}
            </button>
          ))}
        </div>
      </div>
      <section className="sd-panel um-overview">
        <div className="um-metrics">
          {[
            [pct(percent), 'Mastery'],
            [sum('ready') + ' / ' + total, 'Mastered items'],
            [pct(attempts ? Math.round((sum('hits') * 100) / attempts) : null), 'Answer accuracy'],
          ].map(([n, label]) => (
            <div key={label}>
              <strong>{n}</strong>
              <small>{label}</small>
            </div>
          ))}
        </div>
        <details>
          <summary>How scores work</summary>
          <p>
            One correct recall earns half a mark. Two correct answers in a row earn a full mark. A
            miss resets that item. Unseen items count toward the total. Accuracy uses only scored
            answers.
          </p>
          <p>
            {level
              ? 'SIN 107 combines vocabulary, sentence gaps, building and translation. Assisted and excluded translations do not change your score.'
              : 'SIN 123 measures workbook and exam recall. Handwriting is tracked separately.'}{' '}
            Reading and task checkmarks never affect mastery.
          </p>
        </details>
      </section>
      <section className="sd-panel um-table">
        <div className="sd-between">
          <h2>{level ? 'SIN 107 · HSK ' + level : 'SIN 123 · Writing'}</h2>
          <select aria-label="Filter lessons" value={mode} onChange={(e) => filter(e.target.value)}>
            <option value="all">All lessons</option>
            <option value="weak">Due or missed</option>
            <option value="new">Not started</option>
          </select>
        </div>
        {shown.map((u) => (
          <RowDetail key={u.course + u.key} u={u} />
        ))}
        {!shown.length && (
          <p>
            No lessons match this filter.{' '}
            <button className="text" onClick={() => filter('all')}>
              Show all lessons
            </button>
          </p>
        )}
      </section>
    </div>
  )
}
