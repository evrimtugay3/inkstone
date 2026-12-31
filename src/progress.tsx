import React, { useState, useEffect } from 'react'
import { Icon, Glyph } from './components'
import { PathBanner } from './guided'
import { TestStats } from './exams'
import { ReadingPulse } from './reading-tools'
import { reviewTitle, directionName, curriculum, topics, topicLink } from './sections'
import { ExamTrends } from './exam-trends'
import { Mastery } from './mastery'
import { ReviewCalendar, scheduledCards, startDue } from './review-calendar'
import {
  day,
  state,
  deck,
  preferences,
  skills,
  activityTotals,
  directionLabels,
} from '../public/study.js'
import { wordKey } from '../public/levels.js'
import { courseDays, courseLabels } from '../public/course-activity.js'
import { path107 } from '../public/sin107.js'
import { workbookUrl } from '../public/sin-study.js'
import { reviewForecast, focusReview } from '../public/insights.js'
import { reviewSet, start } from '../public/sessions.js'
import {
  comparePeriods,
  span,
  skillTrends,
  skillSummary,
  targets,
  accuracyChange,
  bucketDays,
  minTries,
} from '../public/learning.js'

const tabs = [
  ['', 'Report'],
  ['skills', 'Skills'],
  ['calendar', 'Calendar'],
  ['words', 'Words'],
  ['exams', 'Exams'],
]
const windowNames: Record<number, string> = { 7: '7 days', 30: '30 days', 365: '1 year' }
type Periods = ReturnType<typeof comparePeriods>
type Range = Periods['current']
type PlotPoint = Range['days'][number]
type Trends = ReturnType<typeof skillTrends>
type Target = ReturnType<typeof targets>[number]
type Exercise = [string, string | number, string?]
const path = (tab: string, n = 7) => '#progress' + (tab ? '/' + tab : '') + (n === 7 ? '' : '/' + n)
const localDate = (code: string) => new Date(code + 'T12:00:00')
const stamp = (key: string, year = false) =>
  localDate(key).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
  })
const dates = (first: string, last: string) =>
  first === last
    ? stamp(last)
    : stamp(first, first.slice(0, 4) !== last.slice(0, 4)) + ' – ' + stamp(last, true)
const pct = (v: number | null) => (v === null ? '—' : v + '%')
const plus = (v: number) => (v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0')
const plural = (n: number, s: string) => n + ' ' + s + (n === 1 ? '' : 's')
const goDate = (key: string) => '#progress/calendar/' + key
const gradeDelta = (n: number) => plus(n) + ' pp'

function PeriodHeading({ n, tab, periods }: { n: number; tab: string; periods: Periods }) {
  const { current, previous } = periods
  return (
    <div className="lr-period">
      <div>
        <h2>
          {tab
            ? 'Skill trends'
            : n === 7
              ? 'Weekly report'
              : n === 30
                ? '30-day report'
                : 'Yearly report'}
        </h2>
        <p>
          {dates(current.start, current.end)}
          {previous.active ? (
            <>
              <span>vs</span>
              {dates(previous.start, previous.end)}
            </>
          ) : (
            ' · No previous activity'
          )}
        </p>
      </div>
      <div className="lr-window" role="group" aria-label="Reporting period">
        {Object.entries(windowNames).map(([key, title]) => (
          <a key={key} aria-current={+key === n ? 'page' : undefined} href={path(tab, +key)}>
            {title}
          </a>
        ))}
      </div>
    </div>
  )
}

function Metrics({ periods }: { periods: Periods }) {
  const { current: c, previous: p } = periods
  const diff = accuracyChange(c, p)
  const elapsed = c.seconds - p.seconds
  const measures = [
    [
      'CalendarDays',
      'Study days',
      c.active + '',
      plus(c.active - p.active) + (Math.abs(c.active - p.active) === 1 ? ' day' : ' days'),
    ],
    [
      'Clock3',
      'Study time',
      duration(c.seconds),
      (elapsed > 0 ? '+' : elapsed < 0 ? '−' : '') + duration(Math.abs(elapsed)),
    ],
    [
      'CircleCheck',
      'First try',
      pct(c.accuracy),
      diff === null ? 'Need 5 per period' : gradeDelta(diff),
    ],
    ['Layers', 'Attempts', c.attempts.toLocaleString('en-US'), plus(c.attempts - p.attempts)],
    ['BookOpen', 'Readings', String(c.reads), plus(c.reads - p.reads)],
  ]
  return (
    <div className="lr-metrics">
      {measures.map(([icon, label, value, change]) => (
        <div key={icon} className="lr-metric">
          <span>
            <Icon name={icon} size={16} />
            {label}
          </span>
          <strong>{value}</strong>
          {p.active > 0 && <small>{change.startsWith('0') ? 'No change' : change}</small>}
        </div>
      ))}
    </div>
  )
}

function ActivityPlot({ periods, n }: { periods: Periods; n: number }) {
  const [measure, setMeasure] = useState<'attempts' | 'seconds' | 'reads'>(
    !periods.current.attempts && periods.current.reads ? 'reads' : 'attempts',
  )
  const [selection, setSelection] = useState<number | null>(null)
  const count = n === 7 ? 7 : n === 30 ? 6 : 12
  const series = (r: Range) =>
    bucketDays(r.days, count).map((days: PlotPoint[]) => ({
      start: days[0].key,
      end: days.at(-1)!.key,
      value: days.reduce((v, d) => v + d[measure], 0),
    }))
  const points = series(periods.current),
    older = series(periods.previous)
  const peak = Math.max(1, ...points.concat(older).map((p) => p.value))
  const value = (x: number) =>
    measure === 'seconds' ? duration(x) : plural(x, measure === 'attempts' ? 'attempt' : 'reading')
  const label = (p: (typeof points)[number]) => dates(p.start, p.end) + ' · ' + value(p.value)
  const idx = selection ?? points.length - 1
  const current = points[idx],
    prev = older[idx]
  return (
    <article className="lr-plot">
      <div className="lr-subhead">
        <h3>Activity</h3>
        <select
          aria-label="Activity measure"
          value={measure}
          onChange={(e) => setMeasure(e.target.value as typeof measure)}
        >
          <option value="attempts">Attempts</option>
          <option value="seconds">Study time</option>
          <option value="reads">Readings</option>
        </select>
      </div>
      <div className="lr-key">
        <span>Current</span>
        <span>Previous</span>
        {n === 365 && <small>12 intervals</small>}
      </div>
      <div
        className="lr-pairs"
        style={{ gridTemplateColumns: 'repeat(' + count + ',minmax(0,1fr))' }}
      >
        {points.map((point, i) => {
          const axis =
            n === 7
              ? localDate(point.start).toLocaleDateString('en-US', { weekday: 'short' })
              : n === 30
                ? stamp(point.start)
                : String(i + 1)
          return (
            <button
              key={point.start}
              aria-label={label(point) + ' vs ' + label(older[i])}
              aria-pressed={idx === i}
              onFocus={() => setSelection(i)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setSelection(i)
              }}
              onClick={() => setSelection(i)}
            >
              <span className="lr-stems">
                {[point, older[i]].map(({ value: v }, j) => (
                  <i key={j} style={{ height: Math.max(v ? 4 : 0, (100 * v) / peak) + '%' }} />
                ))}
              </span>
              <small>{axis}</small>
            </button>
          )
        })}
      </div>
      <div aria-live="polite" className="lr-readout">
        {[current, prev].map((p) => (
          <a key={p.end} href={goDate(p.end)} title={'Open calendar for ' + stamp(p.end)}>
            <span>{dates(p.start, p.end)}</span>
            <b>{value(p.value)}</b>
            <Icon name="ArrowUpRight" size={14} />
          </a>
        ))}
      </div>
    </article>
  )
}

function SessionButton({ items, label }: { items: Exercise[]; label?: string }) {
  return (
    <button className="primary" onClick={() => start(items.slice(0, 12), 'Focused review')}>
      {label || 'Practice ' + Math.min(12, items.length)}
      <Icon name="ArrowRight" size={16} />
    </button>
  )
}

function Focus({ rows, period, missed }: { rows: Target[]; period: Range; missed: Exercise[] }) {
  const repeated = rows.filter((r) => r.count >= 2)
  const recent = state.log.filter((r) => r.date >= period.start && r.date <= period.end)
  const weak = focusReview(
    recent,
    rows.map((r) => r.item),
  )
  const batch = repeated.length
    ? repeated.map((r) => r.item)
    : weak?.items || rows.map((r) => r.item)
  const title = repeated.length
    ? 'Recurring mistakes'
    : weak
      ? weak.kind === 'Words'
        ? directionName(weak.direction)
        : weak.kind
      : batch.length
        ? 'Review mistakes'
        : missed.length
          ? 'Earlier mistakes'
          : period.active
            ? 'Keep practicing'
            : 'Your first session'
  const hint = repeated.length
    ? plural(repeated.length, 'item') +
      (repeated.length === 1 ? ' has' : ' have') +
      ' two or more misses in a row. Practice the most frequent first.'
    : weak
      ? weak.right +
        ' of ' +
        weak.tries +
        ' correct on your first try. Revisit the items you missed in this skill.'
      : batch.length
        ? 'Practice missed questions from this period. A correct first try clears an item.'
        : missed.length
          ? 'Your remaining mistakes are from earlier sessions. Open your notebook to review them.'
          : period.active
            ? 'Continue with today’s plan or choose another skill to practice.'
            : 'Answer a question or finish a reading to start your weekly report.'
  return (
    <aside className="lr-focus">
      <div className="lr-focus-label">
        <Icon name={batch.length ? 'RotateCcw' : 'Sun'} size={18} />
        Next practice
      </div>
      <h3>{title}</h3>
      <p>{hint}</p>
      {batch.length ? (
        <SessionButton
          items={batch}
          label={'Practice ' + plural(Math.min(12, batch.length), 'item')}
        />
      ) : (
        <a className="primary" href={missed.length ? '#practice/mistakes' : '#today'}>
          {missed.length ? 'Review mistakes' : 'Open Today'}
          <Icon name="ArrowRight" size={16} />
        </a>
      )}
      {batch.length > 0 && (
        <details>
          <summary>See this round</summary>
          <ol>
            {batch.slice(0, 12).map(([kind, id, dir], i) => (
              <li key={i}>
                <b>{kind === 'Words' ? directionName(dir) : kind}</b>
                <span>{reviewTitle(kind, id)}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </aside>
  )
}

function Overview({
  periods,
  n,
  now,
  rows,
  missed,
}: {
  periods: Periods
  n: number
  now: number
  rows: Target[]
  missed: Exercise[]
}) {
  const { current: c, previous: p } = periods
  const courses = courseDays(state.courseBooks)
  const activeCourses = Object.values(courseLabels)
    .map((name) => ({
      name,
      ...skillSummary(courses, c.days, name),
    }))
    .filter((row) => row.attempts)
  return (
    <div className="lr-stack">
      <section className="lr-sheet">
        <PeriodHeading periods={periods} tab="" n={n} />
        <Metrics periods={periods} />
        {activeCourses.length > 0 && (
          <div className="lr-courses" aria-label="Course activity" role="group">
            {activeCourses.map((row) => (
              <a
                href={path('skills', n)}
                key={row.name}
                aria-label={
                  row.name +
                  ' · ' +
                  row.right +
                  ' of ' +
                  row.attempts +
                  ' correct' +
                  (row.seconds > 0 ? ' · ' + duration(row.seconds) : '') +
                  ' · View skills'
                }
              >
                <strong>{row.name}</strong>
                <span>
                  {row.right} of {row.attempts} correct
                </span>
                {row.seconds > 0 && <small>{duration(row.seconds)}</small>}
                <Icon name="ChevronRight" size={16} />
              </a>
            ))}
          </div>
        )}
        <div className="lr-overview">
          <ActivityPlot key={n} periods={periods} n={n} />
          <Focus rows={rows} period={c} missed={missed} />
        </div>
        <details className="lr-notes">
          <summary>How your report is calculated</summary>
          <p>
            One attempt or completed reading counts as a study day. Study time includes active
            question time (up to five minutes per answer), timed finals and timed readings.
            Finishing the same title twice in a day counts once.
          </p>
          <p>
            SIN 107 and SIN 123 count graded answers, including submitted mock exams. Guided
            translations and blank answers on timed finals are excluded. Older course records
            include saved rounds and the last dated answer for each sentence builder or translation
            prompt.
          </p>
          <p>
            First try counts correct answers out of all attempts. Changes are in percentage points
            (pp) once each period has at least five attempts. The current period includes today.
          </p>
          <p>
            Current · {c.right} of {c.attempts} correct · {duration(c.readingSeconds)} timed reading
          </p>
          <p>
            Previous · {p.right} of {p.attempts} correct · {p.active} study days ·{' '}
            {duration(p.seconds)} total · {plural(p.reads, 'reading')}
          </p>
        </details>
      </section>
      <PathBanner compact />
      <ReviewForecast now={now} />
      <div className="lr-secondary">
        <a href={path('skills', n)} className="row">
          <Glyph name="ChartNoAxesColumn" />
          <span className="grow">
            <strong>Skill trends</strong>
            <small>Compare skills and card directions</small>
          </span>
          <Icon name="ChevronRight" />
        </a>
        <a href="#progress/words" className="row">
          <Glyph name="Layers" color="gold" />
          <span className="grow">
            <strong>Vocabulary mastery</strong>
            <small>Find forgotten and at-risk words</small>
          </span>
          <Icon name="ChevronRight" />
        </a>
      </div>
      <ReadingPulse />
      <TestStats />
    </div>
  )
}
function duration(seconds: number) {
  if (seconds < 60) return seconds + 's'
  const minutes = Math.floor(seconds / 60)
  return minutes < 60
    ? minutes + 'm ' + (seconds % 60) + 's'
    : Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm'
}

function ReviewForecast({ now }: { now: number }) {
  const vocabulary = new Map(deck().map((w) => [wordKey(w), w]))
  const cards = scheduledCards(now, vocabulary)
  if (!cards.length)
    return (
      <div className="panel forecast-empty">
        <Glyph name="CalendarDays" />
        <div className="grow">
          <h2>
            <a href="#progress/calendar">
              Review calendar <Icon name="ArrowUpRight" size={19} />
            </a>
          </h2>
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
          <a href="#progress/calendar" className="eyebrow">
            Review calendar · Next 7 days <Icon name="ArrowUpRight" size={14} />
          </a>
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
            <button className="primary" onClick={() => startDue(batch)}>
              Review {batch.length} <Icon name="ArrowRight" size={16} />
            </button>
          )}
        </div>
        <ol className="forecast-days" aria-label="Scheduled card reviews">
          {days.map(({ date, count }, i) => (
            <li key={day(date)}>
              <a href={goDate(day(date))}>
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
              </a>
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
            {atRisk.slice(0, 3).map(({ id, direction, recall }, i) => (
              <button key={direction + '|' + id} onClick={() => startDue([atRisk[i]])}>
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

function PracticeNotes({ range }: { range: Range }) {
  const recent = state.log.filter((row) => row.date >= range.start && row.date <= range.end)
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

  const characters = new Set(recent.filter((a) => a.kind === 'Writing' && a.right).map((a) => a.id))
    .size
  if (!characters && !weakest && !difficult.length) return null
  return (
    <article className="panel stack lr-practice-notes">
      <h2>Practice notes</h2>
      <small>
        Based on individual answers still available for this period, up to 3,000 across all skills.
      </small>
      {characters > 0 && <p>{plural(characters, 'character')} written correctly</p>}
      {weakest && (
        <button data-action="tones" className="text">
          {weakest[0]} · {weakest[1]}× <Icon name="ArrowRight" size={16} />
        </button>
      )}
      {difficult.length > 0 && (
        <div className="stack">
          <h3>Topics to revisit</h3>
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
        </div>
      )}
    </article>
  )
}
function SkillChart({
  kind,
  periods,
  trends,
  direction,
  setDirection,
}: {
  kind: string
  periods: Periods
  trends: Trends
  direction: string
  setDirection: (value: string) => void
}) {
  const n = periods.current.days.length
  const groups = bucketDays(periods.current.days, n === 365 ? 12 : n === 30 ? 6 : 7)
  const summarize = (days: PlotPoint[]) =>
    skillSummary(trends.history, days, kind, direction || undefined)
  const now = summarize(periods.current.days)
  const prior = summarize(periods.previous.days)
  const delta = trends.limited ? null : accuracyChange(now, prior)
  return (
    <div className="lr-skill-detail">
      <div>
        {kind === 'Words' && (
          <label>
            Card direction
            <select value={direction} onChange={(e) => setDirection(e.target.value)}>
              <option value="">All directions</option>
              {Object.entries(directionLabels).map(([dir, title]) => (
                <option value={dir} key={dir}>
                  {title}
                </option>
              ))}
              <option value="unknown">Earlier cards · Unknown</option>
            </select>
          </label>
        )}
        <div className="lr-compare">
          <b>Current</b>
          <span>
            {now.right} / {now.attempts} · {pct(now.accuracy)}
          </span>
          <small>{duration(now.seconds)}</small>
          <b>Previous</b>
          <span>
            {prior.right} / {prior.attempts} · {pct(prior.accuracy)}
          </span>
          <small>{duration(prior.seconds)}</small>
        </div>
        <p>
          {trends.limited
            ? 'Some earlier attempts have no skill details.'
            : delta === null
              ? 'Rate changes need five attempts in each period.'
              : !delta
                ? 'First-try accuracy stayed the same.'
                : Math.abs(delta) +
                  ' percentage points ' +
                  (delta > 0 ? 'higher' : 'lower') +
                  ' than the previous period.'}
        </p>
      </div>
      <div>
        <small>
          First-try accuracy · {n === 365 ? '12 intervals' : n === 30 ? '5-day intervals' : 'Daily'}
        </small>
        <div
          className="lr-mini"
          style={{ gridTemplateColumns: 'repeat(' + groups.length + ',minmax(32px,1fr))' }}
        >
          {groups.map((part: PlotPoint[], i) => {
            const rate = summarize(part)
            const a = part[0].key,
              b = part.at(-1)!.key
            const text =
              dates(a, b) + ' · ' + rate.right + ' of ' + rate.attempts + ' · ' + pct(rate.accuracy)
            return (
              <a key={a} href={goDate(b)} aria-label={text} title={text}>
                <small>{pct(rate.accuracy)}</small>
                <span>
                  <i style={{ height: (rate.accuracy ?? 0) + '%' }} />
                </span>
                <small>{n === 365 ? i + 1 : localDate(a).getDate()}</small>
              </a>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Skills({
  periods,
  n,
  rows,
  missed,
}: {
  periods: Periods
  n: number
  rows: Target[]
  missed: Exercise[]
}) {
  const [wordDirection, setDirection] = useState('')
  const trends = skillTrends(state, periods, [...skills, ...Object.values(courseLabels)])
  const ordered = trends.rows
    .filter(({ kind, now, prior }) => skills.includes(kind) || now.attempts || prior.attempts)
    .sort((a, b) => b.now.attempts - a.now.attempts)
  const current = periods.current
  return (
    <div className="lr-stack">
      <section className="lr-sheet">
        <PeriodHeading n={n} periods={periods} tab="skills" />
        <p className="lr-help">
          Open a skill to compare first tries and practice time. Changes are in percentage points
          (pp) after {minTries} attempts in each period.
        </p>
        {trends.limited && (
          <p className="lr-partial">
            Some older answers only have daily totals. Skill counts include the available details.
            Changes are hidden for this comparison.
          </p>
        )}
        <div className="lr-skill-list">
          {ordered.map(({ kind, now, change, prior }) => {
            const direction = kind === 'Words' ? wordDirection : ''
            const items = rows
              .filter(
                ({ item }) => item[0] === kind && (!direction || (item[2] || 'read') === direction),
              )
              .map((r) => r.item)
            return (
              <details key={kind} className="lr-skill">
                <summary>
                  <strong>{kind}</strong>
                  <span className="lr-meter" aria-hidden="true">
                    <i style={{ width: pct(now.accuracy ?? 0) }} />
                  </span>
                  <span>{now.attempts ? now.right + ' / ' + now.attempts : 'No attempts'}</span>
                  <b>{pct(now.accuracy)}</b>
                  <span className="lr-delta" data-down={change !== null && change < 0}>
                    {change === null ? '—' : gradeDelta(change)}
                  </span>
                  <Icon name="ChevronRight" size={17} />
                </summary>
                {now.attempts + prior.attempts > 0 ? (
                  <SkillChart
                    periods={periods}
                    trends={trends}
                    kind={kind}
                    direction={direction}
                    setDirection={setDirection}
                  />
                ) : (
                  <p className="lr-help">No recorded attempts in these two periods.</p>
                )}
                <div className="lr-retry">
                  {items.length > 0 && (
                    <SessionButton
                      items={items}
                      label={'Retry ' + plural(Math.min(12, items.length), 'mistake')}
                    />
                  )}
                  {kind === 'Words' ? (
                    <a className="text" href="#progress/words">
                      Vocabulary mastery <Icon name="ArrowRight" size={15} />
                    </a>
                  ) : kind === 'Practice tests' ? (
                    <a className="text" href="#progress/exams">
                      Exam analytics <Icon name="ArrowRight" size={15} />
                    </a>
                  ) : (
                    <PracticeLink kind={kind} />
                  )}
                </div>
              </details>
            )
          })}
        </div>
      </section>
      <a href="#practice/mistakes" className="row">
        <Glyph name="History" color="clay" />
        <span className="grow">
          <strong>Mistake Notebook</strong>
          <small>{missed.length} to revisit · Writing is tracked separately</small>
        </span>
        <Icon name="ChevronRight" />
      </a>
      <PracticeNotes range={current} />
    </div>
  )
}

const routes: Record<string, string> = {
  [courseLabels.sin107]: path107 + '/workbook',
  [courseLabels.sin123]: workbookUrl,
  Listening: '#practice/listening',
  Reading: '#library',
  'Confusing words': '#practice/pairs',
}
const actions: Record<string, string> = {
  Tones: 'tones',
  'Tone pairs': 'tones',
  Dictation: 'dictation',
  Writing: 'write',
  Sentences: 'sentence',
}
function PracticeLink({ kind }: { kind: string }) {
  const href =
    kind === 'Grammar'
      ? preferences().level === 2
        ? '#courses/grammar2'
        : '#courses/grammar'
      : routes[kind]
  const label = (
    <>
      Practice {Object.values(courseLabels).includes(kind) ? kind : kind.toLowerCase()}{' '}
      <Icon name="ArrowRight" size={15} />
    </>
  )
  return href ? (
    <a className="text" href={href}>
      {label}
    </a>
  ) : (
    <button
      className="text"
      data-action={kind === 'Writing' && preferences().level === 2 ? 'write2' : actions[kind]}
    >
      {label}
    </button>
  )
}

function AnnualMap({ today }: { today: string }) {
  const days = span(today, 365, activityTotals(), state.readingDays).days
  const [tab, setTab] = useState(364)
  return (
    <section className="panel stack lr-year">
      <div className="split">
        <h2>Study calendar</h2>
        <small>Last 365 days</small>
      </div>
      <div
        className="calendar"
        ref={(el) => {
          if (el && !el.dataset.ready) {
            el.scrollLeft = el.scrollWidth
            el.dataset.ready = '1'
          }
        }}
      >
        <div
          className="heatmap"
          onKeyDown={(event) => {
            const offset = (
              { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 } as Record<string, number>
            )[event.key]
            if (!offset) return
            event.preventDefault()
            const index = Math.max(0, Math.min(days.length - 1, tab + offset))
            setTab(index)
            ;(event.currentTarget.children[index] as HTMLElement).focus()
          }}
        >
          {days.map((d, i) => {
            const label =
              stamp(d.key, true) +
              ' · ' +
              plural(d.attempts, 'attempt') +
              ' · ' +
              plural(d.reads, 'reading') +
              ' · ' +
              duration(d.seconds)
            return (
              <a
                href={goDate(d.key)}
                key={d.key}
                style={i === 0 ? { gridRow: ((localDate(d.key).getDay() + 6) % 7) + 1 } : undefined}
                data-heat={!d.active ? 0 : d.attempts < 5 ? 1 : d.attempts < 15 ? 2 : 3}
                aria-label={label}
                title={label}
                tabIndex={i === tab ? 0 : -1}
                onFocus={() => setTab(i)}
              />
            )
          })}
        </div>
      </div>
      <div className="legend">
        <small>Less activity</small>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} data-heat={i} />
        ))}
        <small>More</small>
      </div>
    </section>
  )
}

function Reports({ tab, n, today, now }: { tab: string; n: number; today: string; now: number }) {
  const periods = comparePeriods(today, n, activityTotals(), state.readingDays)
  const missed = reviewSet()
  const rows = targets(missed, state, periods.current)
  const props = { n, periods, missed, rows }
  return tab === 'skills' ? <Skills {...props} /> : <Overview {...props} now={now} />
}

export function Progress() {
  const [, tick] = useState(0)
  useEffect(() => {
    const update = () => tick((v) => v + 1)
    const interval = window.setInterval(update, 60000)
    window.addEventListener('focus', update)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', update)
    }
  }, [])
  const now = Date.now(),
    today = day(new Date(now))
  const [, part, detail] = location.hash.split('/')
  const tab = tabs.find(([id]) => id === part)?.[0] || ''
  const n = part === 'skills' ? Number(detail) : Number(part)
  const length = Object.hasOwn(windowNames, n) ? n : 7
  return (
    <div className="progress-hub">
      <div className="lr-heading">
        <div>
          <div className="eyebrow">Learning insights</div>
          <h1>Progress</h1>
        </div>
        <button className="secondary" data-action="activity">
          <Icon name="Settings" size={17} />
          Data &amp; account
        </button>
      </div>
      <div className="lr-tabs" role="navigation" aria-label="Progress views">
        {tabs.map(([id, name]) => (
          <a
            key={id}
            href={path(id, ['', 'skills'].includes(id) ? length : 7)}
            aria-current={id === tab ? 'page' : undefined}
          >
            {name}
          </a>
        ))}
      </div>
      {tab === 'calendar' ? (
        <div className="lr-stack">
          <ReviewCalendar now={now} initialDate={detail} />
          <AnnualMap today={today} />
        </div>
      ) : tab === 'words' ? (
        <Mastery now={now} />
      ) : tab === 'exams' ? (
        <ExamTrends />
      ) : (
        <Reports today={today} now={now} tab={tab} n={length} />
      )}
    </div>
  )
}
