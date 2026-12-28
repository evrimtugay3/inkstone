import React, { useState } from 'react'
import { Icon, Glyph } from './components'
import { StudioLink } from './studio'
import { TestLink } from './exams'
import { preferences, state, save } from '../public/study.js'
import { reviewSet } from '../public/sessions.js'
import {
  favorites,
  defaults,
  groups,
  toggleFavorite,
  moveFavorite,
  quickLimit,
} from '../public/home.js'
import { toast } from '../public/ui.js'
import { focusSkills } from '../public/adaptive.js'

type Shortcut = {
  title: string
  subtitle: string
  icon: string
  color?: string
  href?: string
}
function shortcuts(missed: number): Record<string, Shortcut> {
  const second = preferences().level === 2
  return {
    cards: { title: 'Flashcards', subtitle: 'Recall words and meanings', icon: 'Layers' },
    tones: {
      title: 'Tone trainer',
      subtitle: 'Identify tones by ear',
      icon: 'AudioLines',
      color: 'clay',
    },
    write: {
      title: 'Hanzi writing',
      subtitle: 'Practice stroke order',
      icon: 'Brush',
      color: 'blue',
    },
    dictation: { title: 'Dictation', subtitle: 'Write what you hear', icon: 'Ear', color: 'gold' },
    confusing: {
      title: 'Confusing words',
      subtitle: 'Compare similar words',
      icon: 'Languages',
      color: 'clay',
    },
    sentence: {
      title: 'Sentence builder',
      subtitle: 'Put words in order',
      icon: 'Rows3',
      color: 'gold',
    },
    listening: {
      title: 'Listening sets',
      subtitle: 'Sentences and dialogues',
      icon: 'Headphones',
      href: '#practice/listening',
    },
    speaking: {
      title: 'Speaking practice',
      subtitle: 'Repeat, shadow and record',
      icon: 'CirclePlay',
      color: 'blue',
      href: '#practice/speaking',
    },
    grammar: {
      title: 'Grammar',
      subtitle: 'Explore HSK ' + (second ? 2 : 1) + ' patterns',
      icon: 'BookOpenText',
      href: second ? '#courses/grammar2' : '#courses/grammar',
    },
    reading: {
      title: 'Reading library',
      subtitle: 'Stories with reading checks',
      icon: 'BookMarked',
      color: 'clay',
      href: '#library',
    },
    tests: {
      title: 'Practice tests',
      subtitle: 'HSK 1 and 2 mock exams',
      icon: 'ScrollText',
      color: 'gold',
      href: '#practice/tests',
    },
    classes: {
      title: 'My classes',
      subtitle: 'Study by course and week',
      icon: 'GraduationCap',
      color: 'gold',
      href: '#notebook/classes',
    },
    translate: {
      title: 'Translate',
      subtitle: 'Look up words and phrases',
      icon: 'Languages',
      color: 'blue',
      href: '#translate',
    },
    plan: {
      title: 'My plan',
      subtitle: 'Personalize daily study',
      icon: 'CalendarDays',
      href: '#today/plan',
    },
    mistakes: {
      title: 'Mistake Notebook',
      subtitle: missed ? missed + ' to revisit' : 'No missed items right now',
      icon: 'History',
      color: 'clay',
    },
    savedRound: {
      title: 'Bookmarked words',
      subtitle: state.saved.length ? state.saved.length + ' saved' : 'Pick words in Notebook',
      href: state.saved.length ? undefined : '#notebook',
      icon: 'Bookmark',
      color: 'blue',
    },
    sentences: {
      title: 'Saved sentences',
      subtitle: 'Review your collection',
      icon: 'NotebookPen',
      href: '#notebook/sentences',
    },
  }
}
type Catalog = ReturnType<typeof shortcuts>
function pin(items: string[]) {
  state.quickAccess = items
  save()
  document.dispatchEvent(new Event('refresh'))
}
function change(items: string[], id: string, announce = false) {
  const next = toggleFavorite(items, id)
  if (next === items) return toast('Quick access is full. Remove a shortcut to add another.')
  pin(next)
  if (announce) toast(next.includes(id) ? 'Added to Quick access' : 'Removed from Quick access')
}

function Favorite({ id, items, title }: { id: string; items: string[]; title: string }) {
  const on = items.includes(id)
  const label = (on ? 'Remove ' : 'Add ') + title + (on ? ' from' : ' to') + ' Quick access'
  return (
    <button
      className="favorite"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={() => change(items, id, true)}
    >
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill={on ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2.6l2.94 6.02 6.66.98-4.8 4.68 1.13 6.62L12 17.76 6.07 20.9l1.13-6.62L2.4 9.6l6.66-.98z" />
      </svg>
    </button>
  )
}

function ShortcutCard({ id, catalog, items }: { id: string; catalog: Catalog; items?: string[] }) {
  const { title, subtitle, href, icon, color } = catalog[id]
  const contents = (
    <>
      <Glyph name={icon} color={color} />
      <span className="shortcut-copy">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
      {!items && <Icon name="ArrowUpRight" size={17} />}
    </>
  )
  return (
    <div className="shortcut-card">
      {href ? (
        <a className="shortcut" href={href}>
          {contents}
        </a>
      ) : (
        <button
          className="shortcut"
          data-action={id === 'write' && preferences().level === 2 ? 'write2' : id}
        >
          {contents}
        </button>
      )}
      {items && <Favorite id={id} title={title} items={items} />}
    </div>
  )
}

export function QuickAccess({ missed }: { missed: number }) {
  const [editing, setEditing] = useState(false)
  const items = favorites(state.quickAccess)
  const catalog = shortcuts(missed)
  return (
    <section className="favorites-area">
      <div className="home-heading">
        <h2>Quick access</h2>
        <button
          className="text"
          aria-expanded={editing}
          aria-controls="shortcuts"
          onClick={() => setEditing(!editing)}
        >
          <Icon name={editing ? 'Check' : 'SlidersHorizontal'} size={16} />
          {editing ? 'Done' : 'Customize'}
        </button>
      </div>
      <div id="shortcuts">
        {editing ? (
          <div className="edit-shortcuts">
            <div className="split">
              <strong aria-live="polite">
                {items.length} of {quickLimit} shortcuts
              </strong>
              <button className="text" onClick={() => pin([...defaults])}>
                Reset to default
              </button>
            </div>
            <ol>
              {items.map((id, i) => (
                <li key={id}>
                  <Icon name={catalog[id].icon} size={17} />
                  <span>{catalog[id].title}</span>
                  {[-1, 1].map((dir) => (
                    <button
                      className="icon"
                      key={dir}
                      aria-label={'Move ' + catalog[id].title + (dir < 0 ? ' earlier' : ' later')}
                      disabled={i + dir < 0 || i + dir >= items.length}
                      onClick={() => pin(moveFavorite(items, id, dir))}
                    >
                      <Icon name={dir < 0 ? 'ChevronLeft' : 'ChevronRight'} size={17} />
                    </button>
                  ))}
                  <button
                    className="icon"
                    aria-label={'Remove ' + catalog[id].title}
                    onClick={() => change(items, id)}
                  >
                    <Icon name="X" size={17} />
                  </button>
                </li>
              ))}
            </ol>
            <small>
              {items.length === quickLimit
                ? 'Remove a shortcut to add another.'
                : 'Add a shortcut. Your changes save automatically.'}
            </small>
            <div className="add-shortcuts">
              {Object.keys(catalog)
                .filter((id) => !items.includes(id))
                .map((id) => (
                  <button
                    key={id}
                    disabled={items.length === quickLimit}
                    className="pill"
                    onClick={() => change(items, id)}
                  >
                    <Icon name="Plus" size={14} />
                    {catalog[id].title}
                  </button>
                ))}
            </div>
          </div>
        ) : items.length ? (
          <div className="shortcut-grid">
            {items.map((id) => (
              <ShortcutCard key={id} id={id} catalog={catalog} />
            ))}
          </div>
        ) : (
          <button className="shortcut-empty" onClick={() => setEditing(true)}>
            <Icon name="Plus" />
            Choose your shortcuts
          </button>
        )}
      </div>
      <a className="text all-skills" href="#practice">
        All practice <Icon name="ArrowRight" size={16} />
      </a>
    </section>
  )
}

const bySkill: Record<string, string> = {
  Tones: 'tones',
  Listening: 'listening',
  Reading: 'reading',
  Grammar: 'grammar',
  Sentences: 'sentence',
  Dictation: 'dictation',
}
export function PracticeHub() {
  const [filter, setFilter] = useState('All')
  const items = favorites(state.quickAccess)
  const catalog = shortcuts(reviewSet().length)
  const options = ['All', ...groups.map(([group]) => group), 'Exams']
  const focus = focusSkills(state.log)[0]
  const suggestion = focus ? bySkill[focus.kind] : 'cards'
  const label = focus
    ? focus.total -
      focus.misses +
      ' of your last ' +
      focus.total +
      ' correct in ' +
      focus.kind.toLowerCase() +
      ' practice.'
    : 'Star an activity to add it to Quick access.'
  const preferred = catalog[suggestion]
  return (
    <div className="skill-hub">
      <div className="skill-title">
        <div>
          <div className="eyebrow">HSK {preferences().level} · Skill practice</div>
          <h1>Practice</h1>
          <p>{label}</p>
        </div>
        {preferred.href ? (
          <a className="primary" href={preferred.href}>
            {preferred.title}
            <Icon name="ArrowRight" size={16} />
          </a>
        ) : (
          <button className="primary" data-action={suggestion}>
            {focus ? preferred.title : 'Review cards'} <Icon name="ArrowRight" size={16} />
          </button>
        )}
      </div>
      <div className="skill-filter" role="group" aria-label="Filter activities">
        {options.map((option) => (
          <button key={option} aria-pressed={filter === option} onClick={() => setFilter(option)}>
            {option}
          </button>
        ))}
      </div>
      <div className="skill-results" key={filter}>
        {(filter === 'All' || filter === 'Exams') && (
          <section className="exam-feature">
            <TestLink featured />
            <Favorite id="tests" title={catalog.tests.title} items={items} />
          </section>
        )}
        {groups
          .filter(([group]) => filter === 'All' || filter === group)
          .map(([group, ...list]) => (
            <section className="practice-group" key={group}>
              <h2>{group}</h2>
              <div className="shortcut-grid" data-count={list.length}>
                {list.map((id) => (
                  <ShortcutCard key={id} id={id} catalog={catalog} items={items} />
                ))}
              </div>
            </section>
          ))}
        {['All', 'Listening & speaking', 'Exams'].includes(filter) && <StudioLink />}
      </div>
    </div>
  )
}
