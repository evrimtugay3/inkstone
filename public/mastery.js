import { hasRecording } from './audio.js'
import { wordKey, levels } from './levels.js'
import { cardMap, issueKey, retrievability } from './memory.js'
import { deck, state, search, learningStatus } from './study.js'

// A failed first exposure isn't evidence of forgetting. A lapse survives
// both the five-rating history and the rolling 3,000-attempt log.
function directionInfo(id, direction, review, successes, now) {
  const recall = retrievability(review, now)
  const available = direction !== 'listen' || hasRecording(id)
  const due = review.due <= now
  const risk = available && due && recall !== null && recall < 0.9
  const forgotten =
    available &&
    review.level === 0 &&
    (review.lapses > 0 ||
      review.history?.some(({ grade }) => grade !== 'Again') ||
      successes.has(issueKey('Words', id, direction)))
  return {
    direction,
    review,
    recall,
    risk,
    forgotten,
    available,
    priority: !available ? 5 : forgotten ? 0 : risk ? 1 : due ? 2 : !review.level ? 3 : 4,
  }
}

function urgentFirst(a, b) {
  return a.priority - b.priority || (a.recall ?? 1) - (b.recall ?? 1) || a.review.due - b.review.due
}

function vocabulary(set) {
  const all = deck()
  if (set === '1' || set === '2') return all.filter((w) => levels[wordKey(w)] === Number(set))
  if (set === 'mine' || set === 'saved') {
    const keys = new Set(set === 'mine' ? state.extra.map(wordKey) : state.saved)
    return all.filter((w) => keys.has(wordKey(w)))
  }
  return all
}

export function masteryView(
  now = Date.now(),
  { set = '', topic = '', query = '', category = 'all' } = {},
) {
  const words = vocabulary(set)
  const topics = [...new Set(words.map((w) => w.topic).filter(Boolean))].sort()
  const pool = topic ? words.filter((w) => w.topic === topic) : words
  const matches = query.trim() ? new Set(search(pool, query)) : null
  // Older log rows have no direction. They cannot establish a successful
  // attempt in a known direction.
  const successes = new Set(
    state.log
      .filter((r) => r.kind === 'Words' && r.direction && r.right)
      .map((r) => issueKey(r.kind, r.id, r.direction)),
  )
  const counts = { all: 0, studied: 0, mastered: 0, forgotten: 0, risk: 0, new: 0 }
  const rows = []
  const seen = new Set()
  for (const word of pool) {
    const id = wordKey(word)
    if (seen.has(id)) continue
    seen.add(id)
    const status = learningStatus(id)
    const directions = Object.entries(cardMap(state.reviews['Words|' + id]))
      .map(([direction, review]) => directionInfo(id, direction, review, successes, now))
      .sort(urgentFirst)
    const flags = {
      all: true,
      studied: status !== 'New',
      mastered: status === 'Mastered',
      forgotten: directions.some((d) => d.forgotten),
      risk: directions.some((d) => d.risk),
      new: status === 'New',
    }
    for (const key of Object.keys(counts)) if (flags[key]) counts[key]++
    if (!flags[category] || (matches && !matches.has(word))) continue
    // Risk and forgetting can point to different directions of one word.
    const focus = category === 'risk' ? directions.find((d) => d.risk) : directions[0]
    rows.push({ word, id, status, directions, focus })
  }
  rows.sort((a, b) =>
    a.focus && b.focus ? urgentFirst(a.focus, b.focus) : Number(!!b.focus) - Number(!!a.focus),
  )
  return { topics, counts, rows }
}

/** @param {ReturnType<typeof masteryView>['rows']} rows */
export function masteryPlan(rows) {
  return rows.flatMap(({ id, focus }) =>
    focus && !focus.available ? [] : [['Words', id, focus?.direction ?? 'read']],
  )
}
