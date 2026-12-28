// IDs are stable across releases. Only the UI can map them to actions and routes.
export const quickLimit = 6
export const defaults = ['cards', 'tones', 'write', 'dictation']
export const groups = [
  ['Vocabulary', 'cards', 'confusing', 'savedRound'],
  ['Listening & speaking', 'listening', 'speaking', 'tones', 'dictation'],
  ['Reading & writing', 'write', 'sentence', 'grammar', 'reading'],
  ['Review', 'mistakes', 'classes', 'sentences'],
]
const choices = new Set([...groups.flatMap(([, ...ids]) => ids), 'tests', 'translate', 'plan'])
export function validQuickAccess(value) {
  return (
    value === undefined ||
    (Array.isArray(value) &&
      value.length <= quickLimit &&
      new Set(value).size === value.length &&
      value.every((id) => choices.has(id)))
  )
}
export function favorites(value) {
  return Array.isArray(value) && validQuickAccess(value) ? [...value] : [...defaults]
}
export function toggleFavorite(items, id) {
  if (!choices.has(id)) return items
  if (items.includes(id)) return items.filter((item) => item !== id)
  return items.length < quickLimit ? [...items, id] : items
}
export function moveFavorite(items, id, offset) {
  const from = items.indexOf(id),
    to = from + offset
  if (from < 0 || to < 0 || to >= items.length) return items
  const copy = [...items]
  copy.splice(from, 1)
  copy.splice(to, 0, id)
  return copy
}

// Notebook dates are already local calendar dates. Use UTC only for arithmetic
// on the date codes, so a short or long day cannot break a streak.
export function activeOn(key, totals, readingDays = {}) {
  return totals[key]?.attempts > 0 || Object.keys(readingDays[key] || {}).length > 0
}

export function studyWeek(today, totals, readingDays = {}) {
  const midnight = Date.parse(today)
  const date = (offset) => new Date(midnight - offset * 86400000).toISOString().slice(0, 10)
  const active = (id) => activeOn(id, totals, readingDays)
  const first = active(today) ? 0 : 1
  let streak = 0
  while (active(date(first + streak))) streak++
  const week = Array.from({ length: 7 }, (_, i) => {
    const key = date(6 - i)
    return { key, studied: active(key) }
  })
  return { week, streak }
}
