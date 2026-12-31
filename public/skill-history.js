import { courseDays } from './course-activity.js'

// Only rows outside the detailed log belong here. A bucket contains counts
// and seconds, never answers, handwriting, personal words or exercise IDs.
/** @typedef {Record<string,Record<string,[number,number,number]>>} SkillHistory */
export const logLimit = 3000

/** @param {SkillHistory} history */
export function countAttempt(history, row) {
  const { date, kind, direction, right } = row
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    typeof kind !== 'string' ||
    kind in Object.prototype
  )
    return
  const key = kind === 'Words' && direction ? 'Words|' + direction : kind
  const groups = (history[date] ??= {})
  const counts = (groups[key] ??= [0, 0, 0])
  counts[0]++
  if (right) counts[1]++
  counts[2] += Math.max(0, Math.min(300, Math.round(row.seconds || 0)))
}

export function appendAttempts(notebook, added) {
  const all = notebook.log.concat(added)
  const extra = all.length - logLimit
  if (extra > 0) {
    notebook.skillHistory ??= {}
    for (let i = 0; i < extra; i++) countAttempt(notebook.skillHistory, all[i])
  }
  notebook.log = extra > 0 ? all.slice(extra) : all
}

// Include older notebooks on first view without writing on page load.
/** @returns {SkillHistory} */
export function skillDays({ log, skillHistory, courseBooks }) {
  const all = structuredClone(skillHistory ?? {})
  for (const row of log) countAttempt(all, row)
  // Courses are report-only groups. Keep the stored archive and the list
  // of allowed HSK exercises independent of course practice.
  for (const [date, groups] of Object.entries(courseDays(courseBooks)))
    Object.assign((all[date] ??= {}), groups)
  return all
}

const dictionary = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
export function validHistory({ skillHistory, totals, log }, skills, directions) {
  if (skillHistory === undefined) return true
  if (!dictionary(skillHistory) || !dictionary(totals) || !Array.isArray(log)) return false
  const names = new Set([...skills, ...Object.keys(directions).map((d) => 'Words|' + d)])
  const available = new Map()
  for (const [date, groups] of Object.entries(skillHistory)) {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      !totals[date] ||
      !dictionary(groups) ||
      !Object.keys(groups).length
    )
      return false
    let tries = 0,
      correct = 0,
      duration = 0
    for (const [key, amounts] of Object.entries(groups)) {
      if (
        !names.has(key) ||
        !Array.isArray(amounts) ||
        amounts.length !== 3 ||
        !amounts.every((x) => Number.isSafeInteger(x) && x >= 0)
      )
        return false
      const [n, r, s] = amounts
      if (!n || r > n || s > 300 * n) return false
      tries += n
      correct += r
      duration += s
    }
    available.set(date, [tries, correct, duration])
  }
  // A backup must not count the same answer twice. Older versions can have
  // fewer retained details than the all-time totals.
  for (const row of log) {
    const day = available.get(row.date)
    if (!day) continue
    day[0]++
    if (row.right) day[1]++
    day[2] += row.seconds || 0
  }
  for (const [date, [n, r, s]] of available) {
    const { attempts, right, seconds } = totals[date]
    if (n > attempts || r > right || n - r > attempts - right || s > seconds) return false
  }
  return true
}
