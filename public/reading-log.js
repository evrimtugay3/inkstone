import { readings } from './readings.js'

// Store one entry per local day and title. Zero means finished without a
// timer. Another timed read that day replaces the sample, not the streak.
const lengths = new Map(
  readings.map((page) => [
    page.id,
    page.lines.reduce(
      (n, line) => n + (line.tokens.join('').match(/\p{Script=Han}/gu) || []).length,
      0,
    ),
  ]),
)
export function eligibleTime(id, ms) {
  return (
    lengths.has(id) &&
    Number.isSafeInteger(ms) &&
    ms >= Math.max(5000, 100 * lengths.get(id)) &&
    ms <= 10800000
  )
}
function dateCode(date) {
  const iso = new Date(date).toISOString()
  return iso.slice(0, 10)
}
export function validReadingDays(days) {
  if (days == null) return true
  if (typeof days !== 'object' || Array.isArray(days)) return false
  return Object.entries(days).every(([date, items]) => {
    const day = Date.parse(date)
    return (
      /^\d{4}-\d\d-\d\d$/.test(date) &&
      Number.isFinite(day) &&
      dateCode(day) === date &&
      items &&
      typeof items === 'object' &&
      !Array.isArray(items) &&
      Object.keys(items).length > 0 &&
      Object.entries(items).every(
        ([id, ms]) => lengths.has(id) && (ms === 0 || eligibleTime(id, ms)),
      )
    )
  })
}
export function addRead(days, today, id, ms = 0) {
  if (!lengths.has(id) || (ms !== 0 && !eligibleTime(id, ms))) throw Error('Invalid reading')
  const items = { ...days?.[today] }
  if (!ms && items[id] !== undefined) return days
  delete items[id]
  items[id] = ms
  return { ...days, [today]: items }
}
export function readingSummary(days = {}, today) {
  const start = Date.parse(today)
  const offset = (n) => dateCode(start - 86400000 * n)
  const valid = Object.keys(days)
    .filter((d) => d <= today)
    .sort()
    .reverse()
  const active = new Set(valid)
  let streak = 0
  const first = active.has(today) ? 0 : 1
  while (active.has(offset(first + streak))) streak++
  const week = Array.from({ length: 7 }, (_, i) => offset(6 - i))
  const titles = new Set()
  const samples = []
  let characters = 0,
    weekReads = 0
  for (const date of valid) {
    for (const [id, ms] of Object.entries(days[date]).reverse()) {
      if (!lengths.has(id)) continue
      const size = lengths.get(id)
      titles.add(id)
      if (week.includes(date)) {
        weekReads++
        characters += size
      }
      if (eligibleTime(id, ms))
        samples.push({ date, id, ms, chars: size, speed: Math.round((size * 60000) / ms) })
    }
  }
  const recent = samples.slice(0, 5)
  const speed = recent.length
    ? Math.round(
        (recent.reduce((n, s) => n + s.chars, 0) * 60000) / recent.reduce((n, s) => n + s.ms, 0),
      )
    : null
  return {
    streak,
    week,
    active,
    weekReads,
    characters,
    speed,
    samples: recent,
    titles: titles.size,
  }
}
