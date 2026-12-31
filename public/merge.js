import { appendAttempts, logLimit } from './skill-history.js'
import { wordKey } from './levels.js'
import { validClasses, recentRounds } from './classes.js'
import { courseGrade, courseHistory } from './course-activity.js'
import { fromLog } from './memory.js'

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const keys = (...maps) => new Set(maps.flatMap((v) => Object.keys(v || {})))
function pick(base, local, remote) {
  if (same(local, remote) || same(remote, base)) return local
  if (same(local, base)) return remote
  throw new Error('Overlapping edits')
}
function entries(base, local, remote, choose = pick) {
  const out = {}
  for (const key of keys(base, local, remote)) {
    if (key in Object.prototype) throw Error('Invalid notebook field')
    const next = choose(base?.[key], local?.[key], remote?.[key], key)
    if (next !== undefined) out[key] = next
  }
  return out
}
function combine(base = [], local = [], remote = [], key = (x) => x) {
  const index = (list) => Object.fromEntries(list.map((row) => [key(row), row]))
  const merged = entries(index(base), index(local), index(remote))
  return [...new Set([...local, ...remote].map(key))]
    .filter((k) => Object.hasOwn(merged, k))
    .map((k) => merged[k])
}

function mergeReview(base, local, remote) {
  return entries(base?.review, local.review, remote.review, (prior, left, right, char) => {
    if (!left || !right || same(prior, left) || same(prior, right)) return pick(prior, left, right)
    // Two offline sessions can produce identical scores for different rounds.
    // Check each device's increments before counting the union of new round IDs.
    const fresh = (copy) =>
      Object.entries(copy.rounds ?? {}).filter(
        ([id, r]) => !Object.hasOwn(base?.rounds ?? {}, id) && r.chars.includes(char),
      )
    const totals = (rows) => {
      let hits = prior?.hits ?? 0,
        misses = prior?.misses ?? 0
      for (const [, r] of rows) {
        if (r.wrong.includes(char)) misses++
        else hits++
      }
      return { hits, misses }
    }
    const a = fresh(local),
      b = fresh(remote)
    for (const [rows, card] of [
      [a, left],
      [b, right],
    ]) {
      const { hits, misses } = totals(rows)
      if (card.hits !== hits || card.misses !== misses) throw Error('Overlapping review history')
    }
    const rounds = new Map([...a, ...b])
    if (a.length === rounds.size && b.length === rounds.size) return pick(prior, left, right)
    if (a.length === rounds.size) return left
    if (b.length === rounds.size) return right
    // Day-level timestamps cannot order two attempts on the same day. Never
    // extend a streak or postpone a review based on an uncertain ordering.
    const last = left.last > right.last ? left.last : right.last
    const due = left.due < right.due ? left.due : right.due
    return {
      ...totals(rounds),
      streak: Math.min(left.streak, right.streak),
      last,
      due: due < last ? last : due,
    }
  })
}

function mergeBook(base, local, remote) {
  if (!local || !remote) return pick(base, local, remote)
  // Browsing on another device must not block notes or move an active
  // reader. Keep a changed local cursor, but merge notes and checks by key.
  const out = {}
  for (const key of keys(base, local, remote)) {
    const b = base?.[key],
      l = local[key],
      r = remote[key]
    if (['bookmarks', 'tasks', 'lab'].includes(key)) out[key] = entries(b, l, r)
    else if (key === 'activity') {
      // One device may still be finishing a round with an older offline copy.
      // Resolve its retained grades before trimming either answer history.
      const prior = courseHistory(base ?? {})
      const scores = (book) => {
        if (book.activity) return book.activity
        let activity = { ...courseHistory({ rounds: book.rounds }), ...prior }
        // Legacy lab cards retain only the latest dated grade. Add it to
        // the shared snapshot once for each prompt practiced since sync.
        for (const [key, card] of Object.entries(book.lab ?? {})) {
          const old = base?.lab?.[key]
          if (old && card.hits + card.misses <= old.hits + old.misses) continue
          activity = courseGrade({ activity }, 'previous', card.last, Number(card.streak > 0), 0)
        }
        return activity
      }
      out.activity = entries(prior, scores(local), scores(remote))
    } else if (key === 'rounds') out.rounds = recentRounds(entries(b, l, r))
    else if (key === 'review') out.review = mergeReview(base, local, remote)
    else if (key === 'pages' || key === 'selected')
      out[key] = entries(b, l, r, (base, here, there) =>
        here !== undefined && here !== base ? here : pick(base, here, there),
      )
    else if (['page', 'volume'].includes(key) && l !== undefined && l !== b) out[key] = l
    else if (['page', 'volume', 'pace', 'start', 'session', 'simulator'].includes(key)) {
      const value = pick(b, l, r)
      if (value !== undefined) out[key] = value
    } else throw Error('Invalid course book field')
  }
  return out
}

// Only merge changes against the same acknowledged revision. Never guess which
// grade, edit, deletion or active exam to keep on overlapping changes.
export function mergeNotebook(base, local, remote) {
  if (!base || !local || !remote) return null
  try {
    const result = {}
    for (const k of keys(base, local, remote)) {
      if (k in Object.prototype) return null
      const b = base[k],
        l = local[k],
        r = remote[k]
      if (k === 'daily') {
        result.daily = pick(b?.index ? b : null, l?.index ? l : null, r?.index ? r : null)
      } else if (k === 'issues') continue
      else if (k === 'extra') {
        // A rename can change several related keys. Resolve deletions manually.
        if (b?.some((w) => [l, r].some((side) => !side?.some((x) => wordKey(x) === wordKey(w)))))
          return null
        result[k] = combine(b, l, r, wordKey)
      } else if (k === 'saved') result[k] = combine(b, l, r)
      else if (k === 'clips') result[k] = combine(b, l, r, (c) => c.id)
      else if (k === 'courseBooks') result[k] = entries(b, l, r, mergeBook)
      else if (k === 'readingDays')
        result[k] = entries(b, l, r, (day, left, right) =>
          left && right ? entries(day, left, right) : pick(day, left, right),
        )
      else if (k === 'log' || k === 'totals' || k === 'skillHistory') continue
      else if (k === 'classFolders') {
        result[k] = entries(b, l, r, (before, mine, theirs) => {
          if (!before || !mine || !theirs) return pick(before, mine, theirs)
          return entries(before, mine, theirs, (v, x, y) =>
            Array.isArray(v) ? combine(v, x, y) : pick(v, x, y),
          )
        })
      } else if (['reviews', 'decks', 'shelf', 'classExams', 'resume', 'guided'].includes(k))
        result[k] = entries(b, l, r)
      else result[k] = pick(b, l, r)
    }
    if (!validClasses(result)) return null
    const attempts = (copy) => copy.log || []
    const old = attempts(base)
    const fresh = (copy) => {
      const log = attempts(copy)
      if (same(log, old)) return []
      // When the log rolls over, use cumulative attempt counts to find the
      // overlap. Confirm every surviving row before combining either tail.
      const count = (source) =>
        source.totals
          ? Object.values(source.totals).reduce((n, t) => n + t.attempts, 0)
          : attempts(source).length
      const added = count(copy) - count(base)
      const overlap = log.length - added
      if (
        added < 1 ||
        overlap < 0 ||
        (old.length && !overlap) ||
        overlap > old.length ||
        (overlap !== old.length && log.length !== logLimit) ||
        !same(old.slice(old.length - overlap), log.slice(0, overlap))
      )
        throw Error('History changed')
      return log.slice(overlap)
    }
    const left = fresh(local),
      right = fresh(remote)
    const key = (row) => JSON.stringify([row.kind, row.id])
    const changed = new Set(left.map(key))
    if (right.some((row) => changed.has(key(row)))) return null
    // Rebuild one shared archive. Both devices may have evicted the same
    // rows while offline. Adding their aggregates together would double-count.
    for (const [copy, delta] of [
      [local, left],
      [remote, right],
    ]) {
      if (same(copy.skillHistory, base.skillHistory)) continue
      const check = {
        log: old,
        skillHistory: structuredClone(base.skillHistory),
      }
      appendAttempts(check, delta)
      if (!same(check.skillHistory, copy.skillHistory)) return null
    }
    result.log = old
    if (base.skillHistory) result.skillHistory = structuredClone(base.skillHistory)
    appendAttempts(result, [...right, ...left])
    const issues = (copy) => copy.issues ?? fromLog(attempts(copy))
    result.issues = entries(issues(base), issues(local), issues(remote))
    if (base.totals || local.totals || remote.totals) {
      const totals = structuredClone(base.totals ?? {})
      const add = (row) => {
        const t = (totals[row.date] ??= { attempts: 0, seconds: 0, right: 0 })
        t.attempts++
        t.seconds += row.seconds || 0
        t.right += Number(row.right)
      }
      if (!base.totals) old.forEach(add)
      for (const [copy, delta] of [
        [local, left],
        [remote, right],
      ]) {
        if (!copy.totals) continue
        const expected = Object.values(copy.totals).reduce((n, t) => n + t.attempts, 0)
        const prior = Object.values(totals).reduce((n, t) => n + t.attempts, 0)
        if (expected !== prior + delta.length) return null
      }
      ;[...right, ...left].forEach(add)
      result.totals = totals
    }
    return result
  } catch {
    return null
  }
}
