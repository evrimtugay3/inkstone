import { countAttempt } from './skill-history.js'
import { createEmptyCard, fsrs, Rating } from 'ts-fsrs'

export const directionLabels = {
  read: 'Chinese → English',
  recall: 'English → Chinese',
  listen: 'Listen → Meaning',
  spell: 'Chinese → Pinyin',
  identify: 'Pinyin → Chinese',
}

const engine = fsrs({
  enable_fuzz: false,
  request_retention: 0.9,
  learning_steps: ['10m'],
  relearning_steps: ['10m'],
})

export function cardMap(summary) {
  // Legacy notebooks have one direction of unknown provenance. Do not copy
  // a reading score into speaking, listening or recall.
  return summary?.cards ?? (summary ? { read: summary } : {})
}
function asCard(r, now) {
  if (!r?.last) return createEmptyCard(now)
  return {
    due: new Date(r.due),
    last_review: new Date(Math.min(now, r.last)),
    stability: r.stability,
    difficulty: r.difficulty,
    scheduled_days: r.interval,
    reps: r.reps,
    lapses: r.lapses,
    learning_steps: r.step,
    state: r.state,
  }
}
export function retrievability(review, now = Date.now()) {
  if (!review?.last) return null
  return engine.retrievability(asCard(review, now), now)
}
export function cardSchedule(review, grade, now = Date.now()) {
  const before = review?.level || 0
  const level =
    grade === 'Again'
      ? 0
      : grade === 'Hard'
        ? Math.max(1, before - 1)
        : Math.min(6, before + (grade === 'Easy' ? 2 : 1))
  const { card } = engine.next(asCard(review, now), now, Rating[grade] ?? Rating.Good)
  return {
    level,
    due: card.due.getTime(),
    interval: card.scheduled_days,
    last: +now,
    stability: card.stability,
    difficulty: card.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    step: card.learning_steps,
    state: card.state,
  }
}
export function gradeCard(summary, direction, grade, date, now = Date.now()) {
  const cards = { ...cardMap(summary) }
  const previous = cards[direction]
  const history = [...(previous?.history || []), { date, grade }].slice(-5)
  cards[direction] = { ...cardSchedule(previous, grade, now), history }
  const items = Object.values(cards)
  // Course coverage counts each word once. An unresolved direction still needs work.
  return {
    level: Math.min(...items.map((r) => r.level)),
    due: Math.min(...items.map((r) => r.due)),
    first: summary ? summary.first : date,
    cards,
  }
}

export const issueKey = (kind, id, dir = 'read') =>
  JSON.stringify([kind, id, kind === 'Words' ? dir : ''])
export function trackIssue(issues, row) {
  const { kind, id, direction, date, answer, right } = row
  if (kind === 'Writing') return
  const key = issueKey(kind, id, direction)
  const count = (issues[key]?.count ?? 0) + 1
  delete issues[key]
  if (!right) issues[key] = { kind, id, direction, date, answer, count }
}
export function fromLog(log) {
  const issues = {}
  for (const row of log) trackIssue(issues, row)
  return issues
}
export function asExercise(row) {
  return row.kind === 'Words' && row.direction && row.direction !== 'read'
    ? [row.kind, row.id, row.direction]
    : [row.kind, row.id]
}
export function validMemory(obj, skills) {
  const direction = (d) => d == null || Object.hasOwn(directionLabels, d)
  const day = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)
  const whole = (n) => Number.isSafeInteger(n) && n >= 0
  const dictionary = (x) => !!x && typeof x === 'object' && !Array.isArray(x)
  if (!dictionary(obj.reviews) || !obj.log.every((r) => direction(r.direction))) return false
  if (
    obj.issues != null &&
    (!dictionary(obj.issues) ||
      !Object.entries(obj.issues).every(
        ([k, v]) =>
          v &&
          skills.includes(v.kind) &&
          v.kind !== 'Writing' &&
          (typeof v.id === 'string' || Number.isInteger(v.id)) &&
          direction(v.direction) &&
          k === issueKey(v.kind, v.id, v.direction) &&
          day(v.date) &&
          whole(v.count) &&
          v.count > 0,
      ))
  )
    return false
  return Object.values(obj.reviews).every((summary) => {
    if (summary?.cards == null) return true
    const rows = Object.entries(summary.cards)
    return (
      dictionary(summary.cards) &&
      rows.length > 0 &&
      (summary.first == null || day(summary.first)) &&
      rows.every(
        ([dir, r]) =>
          direction(dir) &&
          r &&
          whole(r.level) &&
          r.level <= 6 &&
          Number.isFinite(r.due) &&
          (r.last == null
            ? r.history == null
            : whole(r.last) &&
              r.last < 8.64e15 &&
              Number.isFinite(r.stability) &&
              r.stability > 0 &&
              Number.isFinite(r.difficulty) &&
              r.difficulty >= 1 &&
              r.difficulty <= 10 &&
              whole(r.state) &&
              r.state <= 3 &&
              [r.interval, r.step, r.lapses, r.reps].every(whole) &&
              Array.isArray(r.history) &&
              r.history.length <= 5 &&
              r.history.every(
                (h) => day(h.date) && ['Again', 'Hard', 'Good', 'Easy'].includes(h.grade),
              )),
      )
    )
  })
}

// Renaming a personal word is an edit. Only explicit deletion drops its learning history.
export function moveWord(state, oldKey, newKey) {
  const rewrite = (list) => list.flatMap((k) => (k === oldKey ? (newKey ? [newKey] : []) : [k]))
  state.saved = rewrite(state.saved)
  for (const f of Object.values(state.classFolders || {})) f.words = rewrite(f.words)
  for (const [title, list] of Object.entries(state.decks || {})) state.decks[title] = rewrite(list)
  const tracked = ['Words', 'Dictation']
  for (const kind of tracked) {
    const key = kind + '|' + oldKey
    if (newKey && state.reviews[key]) state.reviews[kind + '|' + newKey] = state.reviews[key]
    delete state.reviews[key]
  }
  const affected = (row) => tracked.includes(row.kind) && row.id === oldKey
  // Keep anonymous skill totals consistent when a card and its identifying
  // details are removed. Legacy profiles derive both totals from their log.
  if (!newKey && state.totals) {
    for (const row of state.log) if (affected(row)) countAttempt((state.skillHistory ??= {}), row)
  }
  state.log = state.log.flatMap((r) => (affected(r) ? (newKey ? [{ ...r, id: newKey }] : []) : [r]))
  for (const [k, row] of Object.entries(state.issues || {})) {
    if (!affected(row)) continue
    delete state.issues[k]
    if (newKey) state.issues[issueKey(row.kind, newKey, row.direction)] = { ...row, id: newKey }
  }
  if (state.daily) {
    const keep = ([kind, id]) => !tracked.includes(kind) || id !== oldKey
    state.daily.plan = state.daily.plan.flatMap((row, i) =>
      keep(row) || i < state.daily.index
        ? [row]
        : newKey
          ? [[row[0], newKey, ...row.slice(2)]]
          : [],
    )
  }
}
