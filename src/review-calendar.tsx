import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { day, state, directionLabels, deck, activityTotals } from '../public/study.js'
import { wordKey } from '../public/levels.js'
import { readings } from '../public/readings.js'
import { start } from '../public/sessions.js'
import { toast } from '../public/ui.js'
import {
  calendarKey,
  localDate,
  reviewMonth,
  reviewPlan,
  scheduledCards,
  shiftMonth,
} from '../public/review-calendar.js'
import { Icon, type Word } from './components'

export { scheduledCards }
type Cards = ReturnType<typeof scheduledCards>
type Detail = ReturnType<typeof reviewMonth>['detail']
const titles = new Map(readings.map(({ id, title }) => [id, title]))
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
const dateName = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
})
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
const count = (n: number, name: string) => n + ' ' + name + (n === 1 ? '' : 's')
const duration = (seconds: number) =>
  seconds < 60 ? seconds + 's' : Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's'

export function startDue(cards: Cards) {
  const now = Date.now()
  const plan = reviewPlan(cards, scheduledCards(now), now)
  if (plan.length) return start(plan, 'Due reviews')
  document.dispatchEvent(new Event('refresh'))
  toast('The schedule changed. These cards are no longer due.')
}

function Activity({ detail }: { detail: Detail }) {
  const { activity, readings } = detail
  return (
    <div className="rc-activity">
      <strong>Study activity</strong>
      {!!activity?.attempts && (
        <p>
          {count(activity.attempts, 'attempt')} · {activity.right} correct on the first try
          {activity.seconds > 0 && ' · ' + duration(activity.seconds)}
        </p>
      )}
      {!!readings.length && (
        <>
          <p>{count(readings.length, 'reading')} completed</p>
          {readings.map(([id, ms]) => (
            <a key={id} href={'#library/' + encodeURIComponent(id)}>
              <Icon name="BookOpen" size={16} />
              <span className="grow">{titles.get(id) ?? 'Finished reading'}</span>
              {ms > 0 && <small>{duration(Math.round(ms / 1000))}</small>}
              <Icon name="ChevronRight" size={15} />
            </a>
          ))}
        </>
      )}
      {!detail.active && <p>No study recorded for this day.</p>}
    </div>
  )
}

function ReviewList({
  cards,
  vocabulary,
  midnight,
  ready = false,
}: {
  cards: Cards
  vocabulary: Map<string, Word>
  midnight: number
  ready?: boolean
}) {
  const [all, setAll] = useState(false)
  const limit = 4
  return (
    <>
      <ul className="rc-list">
        {cards.slice(0, all ? cards.length : limit).map((card) => {
          const { id, direction, due } = card
          const word = vocabulary.get(id)!
          const label = (directionLabels as Record<string, string>)[direction]
          const row = (
            <>
              <span className="grow">
                <span className="zh" lang="zh-Hans">
                  {word.hanzi}
                </span>
                <small>{label}</small>
              </span>
              {due < midnight ? (
                <small className="rc-overdue">Overdue</small>
              ) : (
                <small>{clock.format(due)}</small>
              )}
              {ready && <Icon name="ArrowRight" size={16} />}
            </>
          )
          return (
            <li key={direction + '|' + id}>
              {ready ? (
                <button onClick={() => startDue([card])}>
                  <span className="sr-only">Review </span>
                  {row}
                </button>
              ) : (
                <div>{row}</div>
              )}
            </li>
          )
        })}
      </ul>
      {cards.length > limit && (
        <button className="text rc-more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : 'Show all ' + cards.length + ' cards'}
        </button>
      )}
    </>
  )
}

export function ReviewCalendar({ now, initialDate }: { now: number; initialDate?: string }) {
  const [selection, setSelection] = useState<Date | undefined>(() => localDate(initialDate))
  // Local navigation replaces the hash without leaving the grid. A link to the
  // original route (for example in the annual map) need not remount the page.
  useEffect(() => {
    const navigate = () => setSelection(localDate(location.hash.split('/')[2]))
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const selected = selection ?? new Date(now)
  const vocabulary = new Map(deck().map((w) => [wordKey(w), w]))
  const cards = scheduledCards(now, vocabulary)
  const { days, today, detail, due, overdue, upcoming, midnight } = reviewMonth(
    selected,
    now,
    cards,
    activityTotals(),
    state.readingDays,
  )
  const isToday = today === detail.key
  const nextReview =
    isToday && !detail.cards.length
      ? cards.reduce((next, card) => Math.min(next, card.due), Infinity)
      : Infinity
  const month = monthName.format(selected)
  const batch = due.slice(0, 12)
  const active = days.filter((d) => d.active).length
  const scheduled = days.reduce((total, d) => total + d.cards.length, 0)
  const selectedButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  useLayoutEffect(() => {
    if (restoreFocus.current) selectedButton.current?.focus()
    restoreFocus.current = false
  })
  function select(date: Date) {
    const key = day(date)
    setSelection(key === today ? undefined : date)
    history.replaceState(history.state, '', '#progress/calendar' + (key === today ? '' : '/' + key))
  }
  function move(event: React.KeyboardEvent<HTMLButtonElement>, date: Date) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const next = calendarKey(date, event.key, event.shiftKey)
    if (!next) return
    event.preventDefault()
    if (day(next) === day(date)) return
    restoreFocus.current = true
    select(next)
  }

  return (
    <section className="review-calendar" aria-label="Review calendar">
      <div className="rc-month">
        <div className="rc-heading">
          <div>
            <div className="eyebrow">Review calendar</div>
            <h2 aria-live="polite">{month}</h2>
          </div>
          <div className="rc-tools">
            <button aria-label="Previous month" onClick={() => select(shiftMonth(selected, -1))}>
              <Icon name="ChevronLeft" size={18} />
            </button>
            <button className="rc-today" onClick={() => select(new Date(now))}>
              Today
            </button>
            <button aria-label="Next month" onClick={() => select(shiftMonth(selected, 1))}>
              <Icon name="ChevronRight" size={18} />
            </button>
          </div>
        </div>
        <div className="rc-summary">
          <span>
            <i className="rc-dot" />
            {count(active, 'active day')}
          </span>
          <span>
            <span className="rc-count" aria-hidden="true">
              #
            </span>
            {count(scheduled, 'scheduled review')}
          </span>
        </div>
        <p className="sr-only" id="rc-help">
          Use the arrow keys to select a day. Page Up and Page Down change the month. Hold Shift to
          change the year.
        </p>
        <div className="rc-grid" role="group" aria-label={month} aria-describedby="rc-help">
          {weekdays.map((name) => (
            <span key={name} aria-hidden="true">
              {name}
            </span>
          ))}
          {days.map(({ date, key, active, cards, activity, readings }, i) => {
            const chosen = detail.key === key
            const label = [
              dateName.format(date),
              active && 'Active day',
              activity?.attempts && count(activity.attempts, 'attempt'),
              readings.length && count(readings.length, 'reading'),
              cards.length && count(cards.length, 'scheduled review'),
            ]
              .filter(Boolean)
              .join(' · ')
            return (
              <button
                key={key}
                ref={chosen ? selectedButton : undefined}
                className={'rc-day' + (active ? ' rc-active' : '')}
                data-date={key}
                style={i === 0 ? { gridColumn: ((date.getDay() + 6) % 7) + 1 } : undefined}
                tabIndex={chosen ? 0 : -1}
                aria-label={label}
                title={label}
                aria-pressed={chosen}
                aria-current={key === today ? 'date' : undefined}
                onClick={() => select(date)}
                onKeyDown={(event) => move(event, date)}
              >
                {date.getDate()}
                <span className="rc-markers">
                  {active && <i className="rc-dot" />}
                  {!!cards.length && (
                    <span className="rc-count">{cards.length > 99 ? '99+' : cards.length}</span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
        <p className="rc-note">
          Practice or finish a reading to mark an active day. Each card direction counts separately.
          Today includes overdue reviews.
        </p>
      </div>
      <div className="rc-detail">
        <div aria-live="polite" aria-atomic="true">
          <div className="eyebrow">
            {isToday ? 'Today' : detail.key < today ? 'Study history' : 'Upcoming reviews'}
          </div>
          <h3>{dateName.format(selected)}</h3>
        </div>
        {detail.key >= today && (
          <>
            {!!due.length && (
              <div>
                <strong>{count(due.length, 'card')} due now</strong>
                {!!overdue.length && (
                  <span className="rc-overdue"> · {overdue.length} overdue</span>
                )}
                <button className="primary rc-review" onClick={() => startDue(batch)}>
                  Review {count(batch.length, 'card')} <Icon name="ArrowRight" size={16} />
                </button>
                <ReviewList cards={due} vocabulary={vocabulary} midnight={midnight} ready />
              </div>
            )}
            {!!upcoming.length && (
              <div>
                <strong>
                  {count(upcoming.length, 'card')} {isToday ? 'later today' : 'scheduled'}
                </strong>
                <ReviewList
                  key={detail.key}
                  cards={upcoming}
                  vocabulary={vocabulary}
                  midnight={midnight}
                />
              </div>
            )}
            {!detail.cards.length && (
              <div className="rc-empty">
                <Icon name={cards.length ? 'CircleCheck' : 'Layers'} size={24} />
                <strong>
                  {isToday && cards.length ? 'All caught up' : 'No reviews scheduled'}
                </strong>
                {Number.isFinite(nextReview) ? (
                  <button className="text rc-more" onClick={() => select(new Date(nextReview))}>
                    Next review ·{' '}
                    {new Date(nextReview).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                    <Icon name="ArrowRight" size={16} />
                  </button>
                ) : (
                  <p>
                    {cards.length
                      ? 'Your schedule updates as you rate cards.'
                      : 'Rate your first flashcards to see your next reviews here.'}
                  </p>
                )}
                {isToday && !cards.length && (
                  <button className="secondary" data-action="cards">
                    Start flashcards <Icon name="ArrowRight" size={16} />
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {(detail.key <= today || detail.active) && <Activity detail={detail} />}
      </div>
    </section>
  )
}
