import React, { useMemo, useState } from 'react'
import { Glyph, Icon } from './components'
import { prepRoute } from './exam-prep'
import { examGroups, examTrends } from '../public/exam-trends.js'
import { finalDeadline, formatFor, paperNumber } from '../public/exams.js'
import { testBook } from '../public/test-book.js'
import { preferences } from '../public/study.js'

type Trends = ReturnType<typeof examTrends>
type Values = Trends['overall']
const hub = '#practice/tests'
const report = (id: string) => hub + '/results/' + id
const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const moment = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const test = (v: Values[number]) => (v.random ? 'Random mock' : 'Test ' + paperNumber(v.paper))
const seconds = (n: number | null) => (n === null ? '—' : n < 0.1 ? '<0.1s' : +n.toFixed(1) + 's')

function Change({ values, time }: { values: Values; time: boolean }) {
  const key = time ? 'seconds' : 'percent'
  const last = values[0][key],
    prior = values[1]?.[key]
  if (prior == null || last == null) return <span>—</span>
  const delta = +(last - prior).toFixed(1)
  return (
    <span className={time || !delta ? '' : delta > 0 ? 'et-up' : 'et-down'}>
      {delta > 0 ? '+' : ''}
      {delta}
      {time ? 's' : ' pp'}
    </span>
  )
}

// Bars use a shared scale across skills and parts. The report list below
// each chart provides its dates, exact values and links without hovering.
function Bars({ values, time, max }: { values: Values; time: boolean; max: number }) {
  if (values.length === 1) {
    const n = time ? values[0].seconds : values[0].percent
    return (
      <span className="et-bars et-meter" aria-hidden="true">
        {n !== null && <progress className="track" max={max} value={n} />}
      </span>
    )
  }
  return (
    <span className="et-bars" aria-hidden="true">
      {values
        .slice()
        .reverse()
        .map((v) => {
          const n = time ? v.seconds : v.percent
          return (
            <span
              key={v.id}
              title={moment.format(v.ended) + ' · ' + (time ? seconds(n) : n + '%')}
              className={n === null ? 'et-gap' : ''}
              style={{ height: (n === null ? 0 : (100 * n) / max) + '%' }}
            />
          )
        })}
    </span>
  )
}

type RowProps = {
  values: Values
  time: boolean
  max: number
  title: string
  icon?: string
  practice?: string
}
function TrendRow({ values, time, max, title, icon, practice }: RowProps) {
  const [open, setOpen] = useState(false)
  const latest = values[0]
  return (
    <details
      className={'et-row' + (icon ? ' et-skill' : '')}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="et-grid">
        <span>
          {icon && <Icon name={icon} size={17} />}
          {title}
        </span>
        <Bars values={values} time={time} max={max} />
        <strong>{time ? seconds(latest.seconds) : latest.percent + '%'}</strong>
        <Change values={values} time={time} />
        <Icon name="ChevronRight" size={15} />
      </summary>
      {open && (
        <div className="et-detail">
          {practice && (
            <a className="text" href={practice}>
              Practice {title.toLowerCase()} <Icon name="ArrowRight" size={15} />
            </a>
          )}
          {values.map((v) => (
            <a key={v.id} className="et-report" href={report(v.id)}>
              <span>
                {test(v)}
                <small>{moment.format(v.ended)}</small>
              </span>
              <span>
                {v.correct}/{v.total} · {v.percent}%
                <small>
                  {v.skipped} skipped · {seconds(v.seconds)} / question
                </small>
              </span>
              <Icon name="ChevronRight" size={15} />
            </a>
          ))}
        </div>
      )}
    </details>
  )
}

function Breakdown({ trends, path }: { trends: Trends; path: string }) {
  const [time, setTime] = useState(false)
  const { overall, skills } = trends
  const types = skills.flatMap((s) => s.types)
  const max = time
    ? Math.max(0.1, ...types.flatMap((t) => t.values.map((v) => v.seconds ?? 0)))
    : 100
  const options = { time, max }
  const single = types.length === 1
  return (
    <section className={'panel et-breakdown' + (overall.length === 1 ? ' et-first' : '')}>
      <div className="split flex-wrap">
        <h3>{single ? skills[0].label + ' practice' : 'Skills & question types'}</h3>
        <div className="tabs" role="group" aria-label="Trend metric">
          {['Accuracy', 'Time per question'].map((label, i) => (
            <button
              key={label}
              className={time === !!i ? 'active' : ''}
              aria-pressed={time === !!i}
              onClick={() => setTime(!!i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p>
        Open a row for report details.{' '}
        {time
          ? 'Average time includes only questions with recorded activity. A dash means no data.'
          : 'Skipped questions count as misses.'}
      </p>
      <div className="et-grid et-labels">
        <span>
          {overall.length} {overall.length === 1 ? 'report' : 'reports'}
        </span>
        <span>{overall.length > 1 ? 'Oldest to latest' : time ? 'Active time' : 'Accuracy'}</span>
        <span>Latest</span>
        <span>Change</span>
      </div>
      {skills.length > 1 && (
        <TrendRow title="Overall" values={overall} icon="Layers" {...options} />
      )}
      {skills.map((s) => (
        <React.Fragment key={s.id}>
          {!single && (
            <TrendRow
              title={s.label}
              values={s.values}
              icon={s.id === 'writing' ? 'PenLine' : s.id === 'reading' ? 'BookOpen' : 'Headphones'}
              {...options}
            />
          )}
          {s.types.map((t) => (
            <TrendRow
              key={t.part}
              title={t.title}
              values={t.values}
              practice={path ? path + '/part' + t.part : undefined}
              {...options}
            />
          ))}
        </React.Fragment>
      ))}
      {overall.length > 1 && (
        <small>
          Bars run from oldest to latest. Change compares the latest two reports in{' '}
          {time ? 'seconds' : 'percentage points (pp)'}.
        </small>
      )}
    </section>
  )
}

function Errors({ trends, path }: { trends: Trends; path: string }) {
  const { overall, skills, repeated } = trends
  const types = skills
    .flatMap((s) => s.types)
    .filter((t) => t.errors >= 2)
    .sort((a, b) => b.errors - a.errors)
  const [all, setAll] = useState(false)
  return (
    <aside className="panel et-errors">
      <h3>Repeated errors</h3>
      {types.length ? (
        <>
          <p>Question types with wrong answers in two or more reports. Skips are excluded.</p>
          {types.map((t) => (
            <a
              key={t.part}
              href={path ? path + '/part' + t.part : undefined}
              className="split et-type"
            >
              <span>
                <strong>{t.title}</strong>
                <small>
                  {t.errors} of {overall.length} reports
                </small>
              </span>
              {path && (
                <span className="text">
                  Practice <Icon name="ArrowRight" size={14} />
                </span>
              )}
            </a>
          ))}
          {!!repeated.length && (
            <>
              <h4>Same question missed twice or more</h4>
              <p>Open the last report where you gave a wrong answer.</p>
              {repeated.slice(0, all ? undefined : 4).map((r) => (
                <a key={r.id} className="split et-type" href={report(r.report)}>
                  <span>
                    <strong>{r.title}</strong>
                    <small>
                      {test(overall.find((v) => v.id === r.report)!)} · Q{r.index + 1}
                    </small>
                    <small>
                      {r.count} wrong answers{r.corrected && ' · Since corrected'}
                    </small>
                  </span>
                  <Icon name="ChevronRight" size={16} />
                </a>
              ))}
              {repeated.length > 4 && (
                <button className="text" onClick={() => setAll(!all)} aria-expanded={all}>
                  {all ? 'Show fewer' : 'Show all ' + repeated.length + ' questions'}
                </button>
              )}
            </>
          )}
        </>
      ) : (
        <p>
          {overall.length === 1
            ? 'Finish another test with the same focus and pace to spot recurring mistakes.'
            : 'No question type has wrong answers in more than one of these reports. Skips are excluded.'}
        </p>
      )}
    </aside>
  )
}

export function ExamTrends() {
  const { history, current } = testBook()
  const [level, setLevel] = useState(() =>
    history.length
      ? formatFor(history[0].paper).level
      : current
        ? formatFor(current.paper).level
        : preferences().level,
  )
  const [choice, choose] = useState('')
  const groups = useMemo(() => examGroups(history, level), [history, level])
  const key = (g: (typeof groups)[number]) => g.scope + '-' + g.timed
  const group = groups.find((g) => key(g) === choice) ?? groups[0]
  const trends = useMemo(() => group && examTrends(group), [group])
  const first = trends?.overall[0]
  const path = hub + '/hsk' + level
  const practice = current ? '' : path
  const comparison = group && path + key(group)
  const next = !current
    ? 'Choose a test'
    : current.timed && Date.now() >= finalDeadline(current)
      ? 'View results'
      : 'Resume HSK ' + formatFor(current.paper).level + ' test'
  return (
    <div className="exam-trends">
      <div className="split flex-wrap">
        <h2>Exam analytics</h2>
        <div className="tabs" role="group" aria-label="Exam level and number of reports">
          {[1, 2].map((n) => (
            <button
              key={n}
              className={level === n ? 'active' : ''}
              aria-pressed={level === n}
              onClick={() => {
                setLevel(n)
                choose('')
              }}
            >
              HSK {n} · {history.filter((r) => formatFor(r.paper).level === n).length}
            </button>
          ))}
        </div>
      </div>
      {group && first ? (
        <>
          <section className="panel et-top">
            <div className="et-filter entry">
              <label>
                Compare saved reports
                <select value={key(group)} onChange={(e) => choose(e.currentTarget.value)}>
                  {groups.map((g) => (
                    <option key={key(g)} value={key(g)}>
                      {g.title} · {g.timed ? 'Timed' : 'Self-paced'} ({g.runs.length})
                    </option>
                  ))}
                </select>
              </label>
              <p>
                <strong className="et-current">
                  {group.title} · {group.timed ? 'Timed' : 'Self-paced'}
                </strong>
                {group.scope === 'full'
                  ? 'Full tests include numbered papers and random mocks.'
                  : 'Shorter practices are kept separate from full tests.'}
              </p>
            </div>
            <div className="et-latest" aria-live="polite">
              <div>
                <div className="eyebrow">Latest · {test(first)}</div>
                <div className="et-score">
                  <strong>{first.percent}%</strong>
                  {trends.overall.length > 1 && (
                    <span>
                      <Change values={trends.overall} time={false} /> vs. previous
                    </span>
                  )}
                </div>
                <p>
                  {first.correct} of {first.total} correct · {first.skipped} skipped
                </p>
                <a className="text" href={report(first.id)}>
                  View report · {date.format(first.ended)} <Icon name="ArrowRight" size={15} />
                </a>
              </div>
              {trends.overall.length > 1 ? (
                <div className="et-chart">
                  <div className="split">
                    <strong>Accuracy</strong>
                    <small>{trends.overall.length} reports</small>
                  </div>
                  <Bars values={trends.overall} time={false} max={100} />
                  <div className="split">
                    <small>{date.format(trends.overall.at(-1)!.ended)}</small>
                    <small>Latest</small>
                  </div>
                </div>
              ) : (
                <div className="et-single">
                  <Glyph name="ChartNoAxesColumn" />
                  <div>
                    <strong>First result for this comparison</strong>
                    <p>
                      Repeat this focus at the same pace to see how your accuracy and timing change.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
          <div className="et-columns" key={comparison}>
            <Breakdown trends={trends} path={practice} />
            <Errors trends={trends} path={practice} />
          </div>
        </>
      ) : (
        <section className="panel et-top et-empty">
          <Glyph name="ScrollText" />
          <div>
            <h3>No HSK {level} reports yet</h3>
            <p>
              Finish a full test, a section or a single part. Your first report shows accuracy and
              time per question. Repeat the same focus and pace to track changes.
            </p>
          </div>
        </section>
      )}
      <div className="et-actions">
        <a className="primary" href={current ? hub + '/run' : path}>
          {next} <Icon name="ArrowRight" size={16} />
        </a>
        <a className="text" href={prepRoute(level)}>
          HSK {level} exam readiness <Icon name="ChevronRight" size={16} />
        </a>
      </div>
    </div>
  )
}
