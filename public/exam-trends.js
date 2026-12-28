import { formatFor, partFor, score, scopeTitle } from './exams.js'

/** @typedef {import('./exams.js').Run} Run */

/**
 * Keep the notebook's newest-first order for ties. Reports from other
 * devices can arrive out of order.
 * @param {Run[]} history
 */
export function examGroups(history, level) {
  /** @type {Map<string, {scope:string, title:string, timed:boolean, runs:Run[]}>} */
  const groups = new Map()
  const reports = history
    .filter((r) => r.ended && formatFor(r.paper).level === level)
    .sort((a, b) => b.ended - a.ended)
  for (const run of reports) {
    const { scope, timed, paper } = run
    const key = scope + '-' + timed
    if (!groups.has(key)) {
      const part = formatFor(paper).groups.find((p) => scope === 'part' + p.part)
      const title = part ? part.label + ' · ' + part.title : scopeTitle(scope, paper)
      groups.set(key, { scope, title, timed, runs: [] })
    }
    groups.get(key).runs.push(run)
  }
  // Start with the largest comparable set of full exams when available.
  return [...groups.values()].sort(
    (a, b) =>
      Number(b.scope === 'full') - Number(a.scope === 'full') || b.runs.length - a.runs.length,
  )
}

/** @param {Run} run @param {ReturnType<typeof score>['rows']} rows */
function measure(run, rows) {
  let correct = 0,
    skipped = 0,
    activeMs = 0,
    recorded = 0
  for (const { question, right, answer } of rows) {
    if (right) correct++
    if (answer === null) skipped++
    // Unvisited questions have zero activity, including after a timeout.
    const ms = run.activeMs[question.index]
    if (ms > 0) {
      activeMs += ms
      recorded++
    }
  }
  const total = rows.length
  return {
    id: run.id,
    ended: run.ended,
    paper: run.paper,
    random: !!run.mix,
    total,
    correct,
    skipped,
    incorrect: total - correct - skipped,
    percent: Math.round((100 * correct) / total),
    seconds: recorded ? activeMs / recorded / 1000 : null,
  }
}

/**
 * @param {ReturnType<typeof examGroups>[number]} group A nonempty, comparable set.
 */
export function examTrends(group) {
  const reports = group.runs.map((run) => ({ run, rows: score(run).rows }))
  const fmt = formatFor(group.runs[0].paper)
  const overall = reports.map(({ run, rows }) => measure(run, rows))
  const skills = fmt.sections.flatMap(({ id, label, items }) => {
    const sections = reports.map(({ rows }) =>
      rows.filter((r) => partFor(r.question).section === id),
    )
    if (!sections[0].length) return []
    const values = reports.map(({ run }, i) => measure(run, sections[i]))
    const types = items.flatMap(({ title, part }) => {
      const subsets = sections.map((rows) => rows.filter((r) => r.question.part === part))
      if (!subsets[0].length) return []
      const values = reports.map(({ run }, i) => measure(run, subsets[i]))
      const errors = values.filter((v) => v.incorrect > 0).length
      return [{ title, part, values, errors }]
    })
    return [{ id, label, values, types }]
  })

  // Random exams can move the same question. Keep its stable ID for counting
  // and its position in the most recent incorrect report for review.
  /** @type {Map<string, {id:string,title:string, count:number,report:string,index:number,corrected:boolean}>} */
  const misses = new Map()
  const answered = new Set()
  for (const { run, rows } of reports) {
    for (const { question, answer, right } of rows) {
      if (answer === null) continue
      const { id, index } = question
      if (!right) {
        const entry = misses.get(id) ?? {
          id,
          title: partFor(question).title,
          count: 0,
          report: run.id,
          index,
          corrected: answered.has(id),
        }
        entry.count++
        misses.set(id, entry)
      }
      answered.add(id)
    }
  }
  const repeated = [...misses.values()]
    .filter((row) => row.count > 1)
    .sort((a, b) => Number(a.corrected) - Number(b.corrected) || b.count - a.count)
  return { overall, skills, repeated }
}
