import React, { useState } from 'react'
import { Icon, Heading } from './components'
import {
  createPlan,
  daily,
  missesFor,
  focuses,
  durations,
  preferences,
  setPreferences,
  state,
} from '../public/study.js'
import { toast } from '../public/ui.js'

const modes: Record<string, [string, string]> = {
  Balanced: ['Layers', 'Mix flashcards with listening, sentences and writing.'],
  Listening: ['Headphones', 'Hear words, identify tones and practice dictation.'],
  Grammar: ['BookOpenText', 'Choose a pattern and put sentences in order.'],
  Vocabulary: ['NotebookPen', 'Spend more time recalling words and writing characters.'],
}
export function PlanBar() {
  const session = daily()
  const { level, focus, minutes } = session.settings || preferences()
  return (
    <a className="plan-link" href="#today/plan">
      <Icon name="CalendarDays" size={21} />
      <span className="grow">
        <strong>My plan</strong>
        <small>
          HSK {level} · {minutes} min · {focus}
        </small>
      </span>
      <span className="plan-edit">
        <Icon name="SlidersHorizontal" size={16} /> Edit plan
      </span>
    </a>
  )
}

export function Planner() {
  const [draft, setDraft] = useState(preferences)
  const { level, minutes, focus } = draft
  const started = !!daily().index
  const { plan } = createPlan(draft)
  const misses = new Set(missesFor(state.log).map((pair) => pair.join('|')))
  const retryCount = plan.filter((pair) => misses.has(pair.join('|'))).length
  const counts = new Map<string, number>()
  for (const [kind, id] of plan) {
    const label = kind === 'Words' ? (state.reviews['Words|' + id] ? 'Due reviews' : 'New words') : kind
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
        text="Choose a level, set a daily goal and decide where to spend your time."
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
            <legend>Study focus</legend>
            <div className="plan-pick plan-focus">
              {focuses.map((mode) => (
                <button
                  key={mode}
                  aria-pressed={focus === mode}
                  onClick={() => setDraft({ ...draft, focus: mode })}
                >
                  <span className="split">
                    <Icon name={modes[mode][0]} />
                    {focus === mode && <Icon name="CircleCheck" size={16} />}
                  </span>
                  {mode}
                  <small>{modes[mode][1]}</small>
                </button>
              ))}
            </div>
          </fieldset>
        </section>
        <aside className="panel plan-preview stack">
          <div aria-live="polite" aria-atomic="true" className="stack">
            <div className="eyebrow">Sample session · HSK {level}</div>
            <h2>About {minutes} minutes</h2>
            <div className="plan-meter">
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
          </div>
          {retryCount > 0 && (
            <div className="plan-note" role="status">
              {retryCount === 1
                ? 'One item from your Mistake Notebook'
                : retryCount + ' items from your Mistake Notebook'}{' '}
              included.
            </div>
          )}
          <p className="small">
            Due cards come first, then saved and new words. Exercises adapt to recent mistakes and the
            words in your session.
          </p>
          {started && (
            <p className="plan-note">
              Today’s session is already underway or complete. Changes start tomorrow.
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
