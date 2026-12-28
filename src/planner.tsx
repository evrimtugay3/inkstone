import React, { useState } from 'react'
import { Icon, Heading } from './components'
import {
  createPlan,
  daily,
  outstanding,
  focuses,
  durations,
  preferences,
  setPreferences,
  state,
  remainingNew,
} from '../public/study.js'
import { focusSkills } from '../public/adaptive.js'
import { directionLabels } from '../public/memory.js'
import { levels } from '../public/levels.js'
import { readings } from '../public/readings.js'
import { grammar } from '../public/material.js'
import { voiceSets } from '../public/voices.js'
import { toast } from '../public/ui.js'

type Item = [string, string | number, string?]
const modes: Record<string, [string, string]> = {
  Balanced: ['Layers', 'Rotate skills and revisit the ones you find difficult.'],
  Listening: ['Headphones', 'Hear native speakers, identify tones and try dictation.'],
  Reading: ['BookOpen', 'Read Library passages and check your understanding.'],
  Grammar: ['BookOpenText', 'Compare patterns and put sentences in order.'],
  Vocabulary: ['NotebookPen', 'Recall words and write characters from memory.'],
}

function describe([kind, id, direction]: Item) {
  if (kind === 'Reading') {
    const page = readings.find((r) => r.id === String(id).split('~')[0])
    if (page) return 'Reading · ' + page.title
  }
  if (kind === 'Listening') {
    const set = voiceSets.find((s) => s.items.some((item) => item.id === id))
    if (set) return 'Listening · ' + set.title
  }
  if (kind === 'Grammar') {
    const lesson = grammar.find(([key]) => key === id)
    if (lesson) return 'Grammar · ' + lesson[1]
  }
  if (kind === 'Words')
    return 'Flashcards · ' + directionLabels[(direction || 'read') as keyof typeof directionLabels]
  return kind === 'Sentences' ? 'Sentence builder' : kind
}

function explain(plan: Item[], level: number) {
  const issues = new Set(outstanding().map((item) => JSON.stringify(item)))
  const retries = plan.filter((item) => issues.has(JSON.stringify(item))).length
  const prior = plan.filter(([kind, id]) => kind === 'Words' && levels[String(id)] !== level).length
  const focus = focusSkills(state.log).find(({ kind }) => plan.some(([skill]) => skill === kind))
  const exercises = plan.filter(([kind]) => kind !== 'Words')
  const media = exercises.filter(([kind]) => kind === 'Reading' || kind === 'Listening')
  const feature = (media.length ? media : exercises)[0]
  const details = []
  if (prior)
    details.push(prior + (prior === 1 ? ' review' : ' reviews') + ' from outside this level')
  if (retries)
    details.push(retries + (retries === 1 ? ' retry' : ' retries') + ' from your Mistake Notebook')
  if (focus)
    return {
      main:
        focus.kind +
        ' practice · ' +
        (focus.total - focus.misses) +
        ' of your last ' +
        focus.total +
        ' correct on the first try',
      details,
    }
  const other = media.find(([skill]) => skill !== feature?.[0])
  if (other) details.push(describe(other))
  return { main: feature ? describe(feature) : 'Review your cards', details }
}

export function PlanBar() {
  const session = daily()
  const { level, focus, minutes } = session.settings || preferences()
  const { index, plan, score } = session
  const started = index > 0
  const done = index >= plan.length
  const reason = explain(plan, level)
  return (
    <a className="plan-link adaptive-link" href="#today/plan">
      <span className="adaptive-calendar">
        <Icon name={done ? 'CircleCheck' : 'CalendarDays'} size={21} />
      </span>
      <span className="adaptive-copy">
        <span className="adaptive-meta">
          <strong>My plan</strong>
          <small>
            HSK {level} · {minutes} min · {focus}
          </small>
        </span>
        <span className="adaptive-why">
          {done
            ? score + ' of ' + plan.length + ' correct on the first try'
            : started
              ? 'Next · ' + describe(plan[index])
              : reason.main}
        </span>
        {started && !done && (
          <progress
            className="adaptive-completion"
            value={index}
            max={plan.length}
            aria-label="Daily session progress"
          />
        )}
      </span>
      <span className="plan-edit">
        <Icon name="SlidersHorizontal" size={16} /> Edit plan
      </span>
    </a>
  )
}

export function Planner() {
  const [draft, setDraft] = useState(preferences)
  const { level, minutes, focus, newLimit = 10 } = draft
  const started = !!daily().index
  const { plan } = createPlan(draft)
  const reason = explain(plan, level)
  const counts = new Map<string, number>()
  for (const [kind, id] of plan) {
    const label =
      kind === 'Words' ? (state.reviews['Words|' + id] ? 'Due reviews' : 'New words') : kind
    counts.set(label, (counts.get(label) || 0) + 1)
  }
  const save = () => {
    setPreferences(draft)
    location.hash = 'today'
    toast(started ? 'Your new plan starts tomorrow.' : 'Study plan saved.')
  }
  return (
    <>
      <a className="back text" href="#today">
        <Icon name="ArrowLeft" size={16} /> Today
      </a>
      <Heading
        label="Daily practice"
        title="My study plan"
        text="Set your pace. Inkstone uses your recent answers and scheduled reviews to choose exercises."
      />
      <div className="plan-layout">
        <section className="panel plan-options">
          <fieldset>
            <legend>Course</legend>
            <div className="plan-pick">
              {[1, 2].map((n) => (
                <button
                  key={n}
                  aria-pressed={level === n}
                  onClick={() => setDraft({ ...draft, level: n })}
                >
                  HSK {n} <small>{n === 1 ? '300 words' : '200 more words'}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Daily goal</legend>
            <div className="plan-pick">
              {durations.map((n) => (
                <button
                  key={n}
                  aria-pressed={minutes === n}
                  onClick={() => setDraft({ ...draft, minutes: n })}
                >
                  {n} min
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>New words per day</legend>
            <div className="plan-pick adaptive-limits">
              {[0, 3, 5, 10, 15, 20].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={newLimit === n}
                  onClick={() => setDraft({ ...draft, newLimit: n })}
                >
                  {n}
                </button>
              ))}
            </div>
            <small className="adaptive-help">
              {newLimit === 0
                ? 'Only reviews and exercises.'
                : remainingNew(draft) + ' new words left today.'}{' '}
              Today and Daily mix share this limit. You can still study any deck.
            </small>
          </fieldset>
          <fieldset>
            <legend>Study focus</legend>
            <div className="plan-pick plan-focus adaptive-focus">
              {focuses.map((mode) => (
                <button
                  key={mode}
                  aria-pressed={focus === mode}
                  onClick={() => setDraft({ ...draft, focus: mode })}
                >
                  <span className="adaptive-mode">
                    <Icon name={modes[mode][0]} />
                    <span>{mode}</span>
                    {focus === mode && <Icon name="CircleCheck" size={16} />}
                  </span>
                  <small>{modes[mode][1]}</small>
                </button>
              ))}
            </div>
          </fieldset>
        </section>
        <aside className="panel plan-preview stack adaptive-preview">
          <div aria-live="polite" aria-atomic="true" className="stack">
            <div className="eyebrow">
              {started ? 'Sample session' : 'Today’s session'} · HSK {level}
            </div>
            <h2>About {minutes} minutes</h2>
            <div className="plan-meter" aria-hidden="true">
              {Array.from(counts, ([kind, n]) => (
                <i key={kind} style={{ flex: n }} />
              ))}
            </div>
            <ul>
              {Array.from(counts, ([kind, n]) => (
                <li key={kind}>
                  <span className="grow">{kind}</span>
                  <strong>{n}</strong>
                </li>
              ))}
            </ul>
            <div className="plan-note adaptive-insight">
              <span className="adaptive-insight-title">
                <Icon name="Lightbulb" size={16} />
                In this session
              </span>
              <span>{reason.main}</span>
              {reason.details.map((text) => (
                <span key={text}>{text}</span>
              ))}
            </div>
          </div>
          <p className="small">
            Reviews come first, including earlier levels and personal cards.
            {counts.has('New words') && ' Bookmarked words get priority among new cards.'}
          </p>
          {started && (
            <p className="plan-note">
              Today’s session is locked in. This preview uses the current queue. Your next session
              will use tomorrow’s reviews.
            </p>
          )}
          <button className="primary" onClick={save}>
            Save plan <Icon name="Check" size={17} />
          </button>
          <a href="#today" className="text">
            Cancel
          </a>
        </aside>
      </div>
    </>
  )
}
