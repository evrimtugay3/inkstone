import { formatFor, indices, paperIds, papers, questionAt, mixGroups } from './exams.js'
import { words as vocabulary } from './lessons.js'
import { wordKey } from './levels.js'

const topicFor = new Map(vocabulary.map((w) => [wordKey(w), w.topic]))
const increment = (counts, key) => counts.set(key, (counts.get(key) || 0) + 1)

// Rank whole banks first. A matching question may depend on every other
// option in its bank. The other parts can sample individual items.
export function buildMix(history, random = Math.random, level = 1) {
  const source = paperIds(level)
  if (!source.length) throw Error('Unknown HSK level')
  const fmt = formatFor(source[0])
  const mix = Array(fmt.count)
  const recent = new Map()
  const words = new Set()
  const written = new Set()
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
      if (q.clue && written.has(q.choices[0].text)) n += 1000
      n += (recent.get(q.id) || 0) * 3
      n += words.has(q.focus) || group.has(q.focus) ? 7 : 0
      n += (topics.get(topic) || 0) * 1.2 + (sources.get(q.paper) || 0) * 0.45
      group.add(q.focus)
    }
    return n / items.length + random() * 4
  }
  for (const shared of [true, false]) {
    for (const { shared: bank, first, count } of mixGroups(level)) {
      if (bank !== shared) continue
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
          if (q.clue) written.add(q.choices[0].text)
          increment(topics, topicFor.get(q.focus))
          increment(sources, q.paper)
        }
      }
    }
  }
  return mix
}
