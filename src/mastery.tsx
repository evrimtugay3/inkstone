import React, { useRef, useState } from 'react'
import { Icon, Sound } from './components'
import { masteryView, masteryPlan } from '../public/mastery.js'
import { levels } from '../public/levels.js'
import { directionLabels } from '../public/memory.js'
import { start } from '../public/sessions.js'

const filters = {
  all: ['All words', ''],
  studied: ['Studied', 'blue'],
  mastered: ['Mastered', ''],
  forgotten: ['Forgotten', 'clay'],
  risk: ['At risk', 'gold'],
  new: ['New', ''],
}
type Category = keyof typeof filters
type Row = ReturnType<typeof masteryView>['rows'][number]
type Direction = Row['directions'][number]
const labels: Record<string, string> = directionLabels
const pageSize = 12

function dueLabel(due: number, now: number) {
  if (due <= now) return 'Due now'
  if (due - now < 3600000) return 'Due in ' + Math.ceil((due - now) / 60000) + ' min'
  return 'Due ' + new Date(due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
function estimate(card: Direction, now: number) {
  if (!card.available) return 'Recording unavailable'
  if (card.recall !== null && card.recall < 1)
    return Math.floor(card.recall * 100) + '% estimated recall'
  return dueLabel(card.review.due, now)
}

function MasteryWord({ row, now }: { row: Row; now: number }) {
  const { word, id, status, focus, directions } = row
  const group = [levels[id] ? 'HSK ' + levels[id] : '', word.topic].filter(Boolean).join(' · ')
  return (
    <details className="mastery-word">
      <summary>
        <span className="zh" lang="zh-Hans">
          {word.hanzi}
        </span>
        <span className="mastery-definition">
          <span className="py">{word.pinyin}</span>
          <span>{word.english}</span>
        </span>
        <span className="mastery-cue">
          {focus ? (
            <>
              {labels[focus.direction]}
              <small>{estimate(focus, now)}</small>
            </>
          ) : (
            group
          )}
        </span>
        <span className="mastery-state">
          {focus?.forgotten && <span className="clay">Forgotten</span>}
          {focus?.risk && <span className="gold">At risk</span>}
          {!focus?.forgotten && !focus?.risk && (
            <span
              className={status === 'Learning' ? 'blue' : status === 'New' ? 'mastery-new' : ''}
            >
              {status}
            </span>
          )}
        </span>
        <Icon name="ChevronRight" size={17} />
      </summary>
      <div className="mastery-detail">
        <div className="mastery-meta">
          <strong>{[group, word.pos, status].filter(Boolean).join(' · ')}</strong>
          <Sound w={word} />
          <button className="text" data-action={'details:' + encodeURIComponent(id)}>
            Word details <Icon name="ArrowRight" size={15} />
          </button>
        </div>
        {!focus && (
          <div className="mastery-card">
            <span>
              {labels.read}
              <small>Rate your first flashcard to start a review schedule.</small>
            </span>
            <button className="secondary" onClick={() => start(masteryPlan([row]), 'Flashcards')}>
              Practice
            </button>
          </div>
        )}
        {directions.map((card) => {
          const { review, direction, available, recall, forgotten, risk } = card
          const last = review.history?.at(-1)
          return (
            <div key={direction} className="mastery-card">
              <span>
                <strong>{labels[direction]}</strong>
                {forgotten && <span className="clay">Forgotten</span>}
                {risk && <span className="gold">At risk</span>}
                <small>
                  {dueLabel(review.due, now)}
                  {available && recall !== null && recall < 1 ? ' · ' + estimate(card, now) : ''}
                  {last && ' · Last rated ' + last.grade + ' on ' + last.date}
                </small>
              </span>
              {available ? (
                <button
                  className="secondary"
                  aria-label={'Practice ' + word.hanzi + ' · ' + labels[direction]}
                  onClick={() => start([['Words', id, direction]], 'Focused review')}
                >
                  Practice <Icon name="ArrowRight" size={15} />
                </button>
              ) : (
                <small>Recording unavailable</small>
              )}
            </div>
          )
        })}
      </div>
    </details>
  )
}

const empty: Record<Category, string> = {
  all: 'There are no words in this selection.',
  studied: 'Rate a flashcard to see your first studied word here.',
  mastered:
    'Keep reviewing. Once every direction you’ve tried reaches level 4, the word appears here.',
  forgotten: 'No word has a missed card after an earlier success in the same direction.',
  risk: 'No cards are due with estimated recall below 90%.',
  new: 'You’ve studied every word in this selection.',
}

export function Mastery({ now }: { now: number }) {
  const [set, setVocabulary] = useState('')
  const [topic, setTopic] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('all')
  const [page, setPage] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const { topics, rows, counts } = masteryView(now, { set, topic, query, category })
  const pages = Math.ceil(rows.length / pageSize)
  const current = Math.max(0, Math.min(page, pages - 1))
  const offset = current * pageSize
  const shown = rows.slice(offset, offset + pageSize)
  const plan = masteryPlan(shown)
  const choose = (key: Category) => {
    setCategory(key)
    setPage(0)
  }
  const move = (index: number) => {
    setPage(index)
    list.current?.focus({ preventScroll: true })
    list.current?.scrollIntoView({ block: 'start' })
  }
  const notice =
    query.trim() && counts[category]
      ? 'No matches. Try another spelling or meaning.'
      : !counts.all && set === 'mine'
        ? 'Add words from class to your Notebook to track them here.'
        : !counts.all && set === 'saved'
          ? 'Bookmark words to track your saved vocabulary here.'
          : empty[category]
  return (
    <section className="mastery stack" aria-labelledby="mastery-title">
      <div className="panel mastery-overview">
        <div className="mastery-head">
          <div>
            <h2 id="mastery-title">Vocabulary mastery</h2>
            <p>
              {counts.all
                ? counts.studied +
                  ' of ' +
                  counts.all +
                  (counts.all === 1 ? ' word studied' : ' words studied')
                : 'No words in this set'}
            </p>
          </div>
          <div className="entry mastery-selects">
            <select
              aria-label="Vocabulary set"
              value={set}
              onChange={(e) => {
                setVocabulary(e.target.value)
                setTopic('')
                setPage(0)
              }}
            >
              <option value="">All vocabulary</option>
              <option value="1">HSK 1</option>
              <option value="2">HSK 2</option>
              <option value="saved">Saved words</option>
              <option value="mine">My words</option>
            </select>
            <select
              aria-label="Word topic"
              value={topic}
              disabled={!topics.length}
              onChange={(e) => {
                setTopic(e.target.value)
                setPage(0)
              }}
            >
              <option value="">All topics</option>
              {topics.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mastery-meter" aria-hidden="true">
          <span style={{ width: (counts.mastered * 100) / (counts.all || 1) + '%' }} />
          <span
            className="blue"
            style={{ width: ((counts.studied - counts.mastered) * 100) / (counts.all || 1) + '%' }}
          />
        </div>
        <div role="group" aria-label="Filter words by progress" className="mastery-counts">
          {(Object.keys(filters) as Category[]).map((key) => (
            <button
              key={key}
              className={filters[key][1]}
              data-mastery={key}
              aria-pressed={category === key}
              onClick={() => choose(key)}
            >
              <strong>{counts[key]}</strong>
              {filters[key][0]}
            </button>
          ))}
        </div>
        <details className="mastery-guide">
          <summary>How words are counted</summary>
          <p>
            Each meaning counts once per filter. Studied words have a flashcard review. They include
            mastered words, which have reached level 4 in every direction you’ve practiced. New
            words have no reviews yet.
          </p>
          <p>
            A word is forgotten when you miss a card you previously got right in that direction.
            Answer correctly to clear it. A word is at risk when a card is due and its estimated
            recall is below 90%. Even a mastered word can be at risk.
          </p>
        </details>
      </div>
      <div
        className="panel mastery-list"
        ref={list}
        tabIndex={-1}
        role="region"
        aria-label="Matching vocabulary"
      >
        <div className="mastery-tools">
          <label className="lookup">
            <Icon name="Search" size={17} />
            <input
              type="search"
              aria-label="Find a word"
              value={query}
              placeholder="Hanzi, pinyin or English"
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
              }}
            />
          </label>
          <small role="status" aria-live="polite">
            {rows.length
              ? (pages > 1 ? offset + 1 + '–' + (offset + shown.length) + ' of ' : '') +
                rows.length +
                (rows.length === 1 ? ' word' : ' words')
              : 'No words'}
          </small>
          {!!plan.length && (
            <button
              className="primary mastery-practice"
              onClick={() => start(plan, 'Focused review')}
            >
              Practice {plan.length} <Icon name="ArrowRight" size={16} />
            </button>
          )}
        </div>
        {shown.length > 0 ? (
          <>
            {!counts.studied && (
              <p className="mastery-start">
                Start with a flashcard. Your first rating sets the next review date.
              </p>
            )}
            {shown.map((row) => (
              <MasteryWord key={row.id} row={row} now={now} />
            ))}
            {pages > 1 && (
              <div className="split mastery-pages">
                <button className="text" disabled={!current} onClick={() => move(current - 1)}>
                  <Icon name="ChevronLeft" size={15} /> Previous
                </button>
                <small>
                  {current + 1} / {pages}
                </small>
                <button
                  className="text"
                  disabled={current + 1 === pages}
                  onClick={() => move(current + 1)}
                >
                  Next <Icon name="ChevronRight" size={15} />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="mastery-empty">
            <p>{notice}</p>
            {!counts.all && (set === 'mine' || set === 'saved') && (
              <a className="text" href="#notebook">
                Open Notebook <Icon name="ArrowRight" size={15} />
              </a>
            )}
            <button
              className="text"
              onClick={() => {
                if (!counts.all) {
                  setVocabulary('')
                  setTopic('')
                }
                setQuery('')
                choose('all')
              }}
            >
              Show all words
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
