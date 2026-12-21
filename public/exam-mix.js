import { formatFor, indices, paperIds, papers, questionAt, sharedBanks } from './exams.js'
import { lexicon } from './lexicon.js'

const topicFor = new Map(lexicon.map(({ hanzi, topic }) => [hanzi, topic]))
const increment = (counts, key) => counts.set(key, (counts.get(key) || 0) + 1)

// Rank whole banks first. A matching question may depend on every other
// option in its bank. The other four parts can sample individual items.
export function buildMix(history, random = Math.random) {
  const source = paperIds(1)
  const fmt = formatFor(source[0])
  const mix = Array(fmt.count)
  const recent = new Map()
  const words = new Set()
  const topics = new Map(),
    sources = new Map()
  const previous = history.filter((r) => formatFor(r.paper) === fmt).slice(0, 9)
  previous.forEach((run, age) => {
    for (const i of indices(run.scope, run.paper)) {
      const { id } = questionAt(run, i)
      if (!recent.has(id)) recent.set(id, (9 - age) ** 2)
    }
  })
  // A recent exposure has priority over small differences in topic balance.
  function cost(items) {
    let n = 0
    const group = new Set()
    for (const q of items) {
      const topic = topicFor.get(q.focus)
      n += (recent.get(q.id) || 0) * 3
      n += words.has(q.focus) || group.has(q.focus) ? 7 : 0
      n += (topics.get(topic) || 0) * 1.2 + (sources.get(q.paper) || 0) * 0.45
      group.add(q.focus)
    }
    return n / items.length + random() * 4
  }
  for (const shared of [true, false]) {
    for (const { part, first, count } of fmt.groups) {
      if (sharedBanks.has(part) !== shared) continue
      const banks = source.map((p) => papers[p].slice(first, first + count))
      const pool = shared ? banks : banks.flat().map((q) => [q])
      let pos = first
      while (pos < first + count) {
        let best = 0,
          minimum = Infinity
        for (const [i, items] of pool.entries()) {
          const value = cost(items)
          if (value < minimum) {
            minimum = value
            best = i
          }
        }
        for (const q of pool.splice(best, 1)[0]) {
          mix[pos++] = q.id
          words.add(q.focus)
          increment(topics, topicFor.get(q.focus))
          increment(sources, q.paper)
        }
      }
    }
  }
  return mix
}
