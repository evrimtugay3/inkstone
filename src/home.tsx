import React, { useEffect, useState } from 'react'
import { PathBanner } from './guided'
import { ClassReminder } from './classes'
import { DashboardLink, planFor, Spotlight } from './study-dashboard'
import { Icon, Save, Sound } from './components'
import { PlanBar, Planner } from './planner'
import { HskPath } from './sections'
import { TestLink, answered, runName } from './exams'
import { LibraryLink } from './library'
import { QuickAccess } from './shortcuts'
import { words } from '../public/lessons.js'
import { wordKey, levels } from '../public/levels.js'
import { studyWeek } from '../public/home.js'
import { scheduledCards, startDue } from './review-calendar'
import { reviewForecast } from '../public/insights.js'
import { activityTotals, day, daily, state, preferences } from '../public/study.js'
import { dismissSession, pendingSessions, resumeSession, reviewSet } from '../public/sessions.js'
import { progress, lastRead } from '../public/shelves.js'
import { finalDeadline, indices } from '../public/exams.js'
import { testBook } from '../public/test-book.js'
import { dialog, toast } from '../public/ui.js'

const tags: Record<string, number> = levels
function WordOfDay() {
  const now = new Date()
  const dateIndex =
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 14)) / 86400000
  const pool = words.filter((w) => tags[wordKey(w)] === preferences().level)
  const w = pool[((dateIndex % pool.length) + pool.length) % pool.length]
  return (
    <div className="panel feature">
      <div className="word">
        <Save w={w} />
        <div className="word-main">
          <button
            data-action={'details:' + encodeURIComponent(wordKey(w))}
            className="big"
            aria-label={'Study ' + w.hanzi}
          >
            <span className="zh" lang="zh-Hans">
              {w.hanzi}
            </span>
          </button>
          <div className="flex">
            <span className="py">{w.pinyin}</span>
            <Sound w={w} />
          </div>
          <span className="meaning">{w.english}</span>
        </div>
        <div className="example">
          <span lang="zh-Hans" className="zh">
            {w.example}
          </span>
          <p className="small">{w.translation}</p>
        </div>
      </div>
    </div>
  )
}
function StudyPulse({ missed }: { missed: number }) {
  const totals: Record<string, { attempts: number; right: number }> = activityTotals()
  const { streak, week } = studyWeek(day(), totals, state.readingDays)
  const attempts = week.reduce((sum, { key }) => sum + (totals[key]?.attempts ?? 0), 0)
  const right = week.reduce((sum, { key }) => sum + (totals[key]?.right ?? 0), 0)
  const now = Date.now()
  const { due } = reviewForecast(scheduledCards(now), now)
  const count = week.filter((d) => d.studied).length
  const batch = due.slice(0, 12)
  const label = streak
    ? streak + '-day streak'
    : count
      ? count + (count === 1 ? ' active day' : ' active days')
      : 'Start a streak'
  return (
    <aside className="study-pulse" aria-label="Study activity">
      <a href="#progress" className="pulse-chart">
        <div className="split">
          <span className="eyebrow">Last 7 days</span>
          <Icon name="ArrowUpRight" size={18} />
        </div>
        <h2>{label}</h2>
        <ol>
          {week.map(({ key, studied }, i) => {
            const date = new Date(key)
            const weekday = date.toLocaleDateString('en-US', {
              weekday: 'short',
              timeZone: 'UTC',
            })
            const info =
              weekday +
              ' ' +
              date.getUTCDate() +
              ' · ' +
              (studied ? 'Studied' : 'No study recorded')
            return (
              <li
                key={key}
                aria-current={i === 6 ? 'date' : undefined}
                className={studied ? 'studied' : ''}
                aria-label={info}
                title={info}
              >
                <span>{weekday.slice(0, 1)}</span>
                <b>{studied ? <Icon name="Check" size={16} /> : date.getUTCDate()}</b>
              </li>
            )
          })}
        </ol>
        <small className="pulse-caption">
          {attempts
            ? attempts +
              (attempts === 1 ? ' answer' : ' answers') +
              ' · ' +
              Math.round((100 * right) / attempts) +
              '% correct'
            : 'Practice or finish a story to count a day.'}
        </small>
      </a>
      <div className="pulse-rows">
        {due.length ? (
          <button onClick={() => startDue(batch)} title={'Review ' + batch.length + ' now'}>
            <Icon name="Layers" size={17} />
            Cards due<b>{due.length}</b>
            <Icon name="ChevronRight" size={15} />
          </button>
        ) : (
          <a href="#progress/calendar">
            <Icon name="Layers" size={17} />
            Cards due<b>0</b>
            <Icon name="ChevronRight" size={15} />
          </a>
        )}
        <button data-action="mistakes">
          <Icon name="History" size={17} />
          Mistakes<b>{missed}</b>
          <Icon name="ChevronRight" size={15} />
        </button>
      </div>
    </aside>
  )
}

type ResumeItem = {
  title: string
  description: string
  icon: string
  href?: string
  slot?: 'cards' | 'exercise'
}
function ContinueLearning({ items }: { items: ResumeItem[] }) {
  const [confirm, setConfirm] = useState('')
  if (!items.length) return null
  return (
    <section className="continue-area">
      <h2>Continue learning</h2>
      <div className="continue-list">
        {items.map(({ icon, title, description, slot, href }) => {
          const content = (
            <>
              <Icon name={icon} />
              <span className="continue-info">
                <strong>{title}</strong>
                <small>{description}</small>
              </span>
              <Icon name="CirclePlay" size={21} />
            </>
          )
          return (
            <div className="continue-item" key={slot || href}>
              {slot ? (
                confirm === slot ? (
                  <div className="round-confirm">
                    <span>Discard this round? Grades stay saved.</span>
                    <button className="text" onClick={() => setConfirm('')}>
                      Keep
                    </button>
                    <button
                      className="text"
                      onClick={() => {
                        setConfirm('')
                        dismissSession(slot)
                      }}
                    >
                      Discard
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      className="continue-link"
                      onClick={() => {
                        if (!resumeSession(slot)) toast('This round is no longer available.')
                      }}
                    >
                      {content}
                    </button>
                    <button
                      className="icon"
                      aria-label={'Discard ' + title + ' round'}
                      onClick={() => setConfirm(slot)}
                    >
                      <Icon name="X" size={16} />
                    </button>
                  </>
                )
              ) : (
                <a className="continue-link" href={href}>
                  {content}
                </a>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
export function Today() {
  const [, update] = useState(() => Math.floor(Date.now() / 60_000))
  useEffect(() => {
    const check = () => {
      if (!dialog.open) update(Math.floor(Date.now() / 60_000))
    }
    const timer = window.setInterval(check, 30000)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [])
  if (location.hash === '#today/plan') return <Planner />
  const now = new Date(),
    hour = now.getHours()
  const greeting =
    hour < 5 ? 'Hello' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const date = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
  const s = daily()
  const today = day(now)
  const plan = planFor(today, now)
  const { featured } = plan
  const left = s.plan.length - s.index
  const count = s.plan.slice(s.index).filter(([mode]) => mode === 'Words').length
  const missed = reviewSet().length
  const book = lastRead()
  const { current } = testBook()
  const items: ResumeItem[] = []
  if (current) {
    const expired = current.timed && Date.now() >= finalDeadline(current)
    const total = indices(current.scope, current.paper).length
    items.push({
      title: runName(current),
      icon: 'ScrollText',
      href: '#practice/tests/run',
      description: expired
        ? 'Time is up · View results'
        : answered(current) +
          ' of ' +
          total +
          ' answered' +
          (current.timed ? ' · Timer running' : ''),
    })
  }
  for (const round of pendingSessions())
    items.push({
      title: round.title,
      icon: round.key === 'cards' ? 'Layers' : 'History',
      slot: round.key,
      description: round.index + ' of ' + round.total + ' complete',
    })
  if (book)
    items.push({
      title: book.title,
      icon: 'BookOpen',
      href: '#library/' + book.id,
      description: progress(book),
    })
  const mode = s.settings ?? preferences()
  const minutes = Math.max(1, Math.ceil((mode.minutes * left) / s.plan.length))
  const exercises = left - count
  const prompt = !left
    ? 'Daily study complete. Well done.'
    : s.index
      ? left + ' left in today’s session.'
      : [
          count ? count + ' word' + (count === 1 ? '' : 's') : '',
          exercises ? exercises + ' exercise' + (exercises === 1 ? '' : 's') : '',
        ]
          .filter(Boolean)
          .join(' and ') + ' for today.'
  const dailyAction = (
    <button
      className={featured ? 'secondary' : 'primary'}
      data-action={left ? 'daily' : missed ? 'mistakes' : 'cards'}
    >
      {left
        ? s.index
          ? 'Continue studying'
          : 'Start studying'
        : missed
          ? 'Review mistakes'
          : 'More practice'}
      <Icon name="ArrowRight" size={18} />
    </button>
  )
  return (
    <div className="today-hub">
      <div className="today-lead">
        <div className="today-study">
          {featured ? (
            <>
              <Spotlight item={featured} today={today} home />
              <div className="sd-daily">
                <a className="grow" href="#today/plan">
                  <strong>
                    Daily study <Icon name="SlidersHorizontal" size={15} />
                  </strong>
                  <small>
                    HSK {mode.level} · {left ? minutes + ' min' : 'Complete'}
                  </small>
                </a>
                {dailyAction}
              </div>
            </>
          ) : (
            <>
              <section className="hero">
                <div className="eyebrow">{date}</div>
                <h1>
                  {greeting}
                  <span>.</span>
                </h1>
                <p>{prompt}</p>
                <div className="cta">
                  {dailyAction}
                  {left > 0 && (
                    <span className="tag">
                      <Icon name="Clock3" size={16} /> About {minutes} min
                    </span>
                  )}
                </div>
              </section>
              <PlanBar />
            </>
          )}
        </div>
        <StudyPulse missed={missed} />
      </div>
      <div className="sd-today-links">
        <ClassReminder featuredId={featured?.examId} />
        {!featured && <PathBanner compact />}
        <DashboardLink home plan={plan} />
        {featured && <PathBanner compact />}
      </div>
      <ContinueLearning items={items} />
      <div className="today-tools">
        <QuickAccess missed={missed} />
        <section className="daily-word">
          <div className="home-heading">
            <h2>Word of the day</h2>
          </div>
          <WordOfDay />
        </section>
      </div>
      <section className="group course-list">
        <h2>Your learning path</h2>
        <HskPath />
        {!book && <LibraryLink />}
        {!current && <TestLink />}
      </section>
    </div>
  )
}
