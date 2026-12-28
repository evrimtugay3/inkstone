/** @typedef {{id:string,direction:string,due:number,recall:number|null}} Card */
/** @typedef {{kind:string,right:boolean,direction?:string}} Attempt */
/** @typedef {[string, string | number, string?]} Item */

// Count each scheduled direction once. Use calendar boundaries in local time
// so a week containing a 23- or 25-hour day still has seven correct buckets.
/** @param {Card[]} cards */
export function reviewForecast(cards, now = Date.now()) {
  const dates = Array.from({ length: 8 }, (_, i) => {
    const d = new Date(now)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)
  })
  const days = dates.slice(0, 7).map((date) => ({ date, count: 0 }))
  /** @type {Card[]} */
  const due = []
  for (const card of cards) {
    if (!Number.isFinite(card.due)) continue
    const index = days.findIndex((_, i) => card.due < dates[i + 1].getTime())
    if (index >= 0) days[index].count++
    if (card.due <= now) due.push(card)
  }
  due.sort((a, b) => (a.recall ?? 1) - (b.recall ?? 1) || a.due - b.due)
  const atRisk = due.filter((card) => card.recall !== null && card.recall < 0.9)
  return { days, due, atRisk, total: days.reduce((sum, day) => sum + day.count, 0) }
}

// A direction is part of the exercise. A reading success must never mask a
// listening miss. Compare groups only with enough answers in the chosen period.
function group(kind, direction) {
  return kind === 'Words' ? 'Words|' + (direction || 'read') : kind
}

/** @param {Attempt[]} recent */
export function cardAccuracy(recent) {
  /** @type {Map<string | undefined, {direction?:string,right:number,tries:number}>} */
  const totals = new Map()
  for (const { kind, direction, right } of recent) {
    if (kind !== 'Words') continue
    const row = totals.get(direction) || { direction, right: 0, tries: 0 }
    row.tries++
    if (right) row.right++
    totals.set(direction, row)
  }
  return [...totals.values()].sort((a, b) => b.tries - a.tries)
}

/**
 * @param {Attempt[]} recent
 * @param {Item[]} unresolved
 */
export function focusReview(recent, unresolved) {
  /** @type {Map<string,{kind:string,direction?:string,items:Item[],tries:number,right:number}>} */
  const groups = new Map()
  for (const item of unresolved) {
    const [kind, , direction] = item
    if (kind === 'Writing') continue
    const key = group(kind, direction)
    if (!groups.has(key)) groups.set(key, { kind, direction, items: [], tries: 0, right: 0 })
    groups.get(key).items.push(item)
  }
  for (const row of recent) {
    // Pre-2.9 attempts have no direction and cannot establish a weakness in one.
    if (row.kind === 'Words' && !row.direction) continue
    const entry = groups.get(group(row.kind, row.direction))
    if (!entry) continue
    entry.tries++
    if (row.right) entry.right++
  }
  return [...groups.values()]
    .filter((entry) => entry.tries >= 3 && entry.right < entry.tries)
    .sort((a, b) => a.right / a.tries - b.right / b.tries || b.items.length - a.items.length)[0]
}
