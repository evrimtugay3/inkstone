import { formatFor, paperNumber, partFor, score } from './exams.js'

/**
 * @typedef {{part:number, title:string, section:'listening'|'reading', correct:number, total:number}} Part
 * @param {import('./exams.js').Run[]} history Completed reports, newest first.
 */
export function readiness(history) {
  const reports = history.filter((r) => r.ended && formatFor(r.paper).level === 1).slice(0, 30)
  const full = reports.filter((r) => r.scope === 'full')
  const sample = full.slice(0, 5)
  const completed = new Set(full.filter((r) => !r.mix).map((r) => paperNumber(r.paper)))
  const coverage = new Set()
  const seen = new Set()
  /** @type {Map<number, Part>} */
  const parts = new Map()

  // Walk from oldest to newest. Within the five full tests, only the first
  // encounter with a question counts, even when it appears in a random exam.
  for (const report of reports.reverse()) {
    const included = sample.includes(report)
    for (const { question, answer, right } of score(report).rows) {
      if (answer !== null) coverage.add(question.focus)
      if (!included || seen.has(question.id)) continue
      seen.add(question.id)
      const { part, title, section } = partFor(question)
      const row = parts.get(part) ?? { part, title, section, correct: 0, total: 0 }
      row.total++
      if (right) row.correct++
      parts.set(part, row)
    }
  }

  // Overlapping papers can leave more unique items in one part than another.
  // Preserve the exam's four equally weighted parts per skill. Round once.
  const rows = [...parts.values()]
  /** @param {Part['section']} section */
  function estimate(section) {
    const groups = rows.filter((p) => p.section === section)
    if (!groups.length) return null
    return Math.round((100 * groups.reduce((n, p) => n + p.correct / p.total, 0)) / groups.length)
  }
  const listening = estimate('listening')
  const reading = estimate('reading')
  const weakest = rows
    .filter((p) => p.correct < p.total)
    .sort(
      (a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total || a.part - b.part,
    )
    .slice(0, 3)
    .map((p) => ({ ...p, percent: Math.round((100 * p.correct) / p.total) }))

  return {
    points: listening === null || reading === null ? null : listening + reading,
    listening,
    reading,
    attempts: sample.length,
    timed: sample.filter((r) => r.timed).length,
    unique: seen.size,
    coverage: coverage.size,
    answeredWords: [...coverage],
    completed: completed.size,
    weakest,
  }
}
