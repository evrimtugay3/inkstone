import { activeOn } from './home.js'
import { issueKey, fromLog } from './memory.js'
import { skillDays } from './skill-history.js'

// Input is already a learner's local YYYY-MM-DD. Never reinterpret it as
// a local midnight when adding calendar days across daylight saving changes.
export function offsetDate(key, delta) {
  return new Date(Date.parse(key) + delta * 86400000).toISOString().slice(0, 10)
}
export function activeDayCount(today, totals, readingDays = {}) {
  const keys = new Set([...Object.keys(totals), ...Object.keys(readingDays)])
  return [...keys].filter((k) => k <= today && activeOn(k, totals, readingDays)).length
}
export function span(today, length, totals, readings = {}) {
  const days = Array.from({ length }, (_, i) => {
    const key = offsetDate(today, i - length + 1)
    const row = totals[key]
    const read = Object.values(readings[key] ?? {})
    const readingSeconds = Math.round(read.reduce((a, b) => a + b, 0) / 1000)
    return {
      key,
      active: activeOn(key, totals, readings),
      attempts: row?.attempts ?? 0,
      right: row?.right ?? 0,
      seconds: (row?.seconds ?? 0) + readingSeconds,
      readingSeconds,
      reads: read.length,
    }
  })
  const sum = (field) => days.reduce((v, row) => v + row[field], 0)
  const attempts = sum('attempts'),
    right = sum('right')
  return {
    days,
    start: days[0].key,
    end: today,
    attempts,
    right,
    accuracy: attempts ? Math.round((100 * right) / attempts) : null,
    seconds: sum('seconds'),
    reads: sum('reads'),
    readingSeconds: sum('readingSeconds'),
    active: days.filter((d) => d.active).length,
  }
}
export function comparePeriods(today, length, totals, readings = {}) {
  return {
    current: span(today, length, totals, readings),
    previous: span(offsetDate(today, -length), length, totals, readings),
  }
}

export function bucketDays(days, count) {
  return Array.from({ length: Math.min(days.length, count) }, (_, i) => {
    const size = days.length / Math.min(days.length, count)
    return days.slice(
      Math.floor(i * size),
      i === count - 1 ? days.length : Math.floor((i + 1) * size),
    )
  })
}

/**
 * @param {import('./skill-history.js').SkillHistory} history
 * @param {Array<{key:string}>} days
 * @param {string | null} kind
 * @param {string=} direction
 */
export function skillSummary(history, days, kind, direction = undefined) {
  let attempts = 0,
    right = 0,
    seconds = 0
  for (const { key } of days) {
    for (const [group, counts] of Object.entries(history[key] ?? {})) {
      const [skill, dir] = group.split('|')
      if (kind && kind !== skill) continue
      if (direction && direction !== (dir || 'unknown')) continue
      attempts += counts[0]
      right += counts[1]
      seconds += counts[2]
    }
  }
  return {
    attempts,
    right,
    seconds,
    accuracy: attempts ? Math.round((right * 100) / attempts) : null,
  }
}
export const minTries = 5
export function accuracyChange(current, previous) {
  if (current.attempts < minTries || previous.attempts < minTries) return null
  return current.accuracy - previous.accuracy
}

/** @param {string[]} skills */
export function skillTrends(notebook, periods, skills) {
  const history = skillDays(notebook)
  const { current, previous } = periods
  const partial = (range) => skillSummary(history, range.days, null).attempts !== range.attempts
  const incomplete = partial(current)
  const limited = incomplete || partial(previous)
  const rows = skills.map((kind) => {
    const now = skillSummary(history, current.days, kind)
    const prior = skillSummary(history, previous.days, kind)
    return { kind, now, prior, change: limited ? null : accuracyChange(now, prior) }
  })
  return { rows, history, limited, incomplete }
}

/** @typedef {[string,string|number,string?]} Exercise */
/**
 * Only offer unresolved tasks still supported by the session runner. Its
 * allowlist also removes exam handwriting, deleted cards and missing clips.
 * @param {Exercise[]} available
 */
export function targets(available, notebook, period) {
  const issues = notebook.issues ?? fromLog(notebook.log)
  const rows = available.flatMap((item) => {
    const [kind, id, dir] = item
    if (kind === 'Writing') return []
    const issue = issues[issueKey(kind, id, dir)]
    if (!issue || issue.date < period.start || issue.date > period.end) return []
    return [{ item, count: issue.count, date: issue.date }]
  })
  rows.sort((a, b) => b.count - a.count || b.date.localeCompare(a.date))
  return rows
}
