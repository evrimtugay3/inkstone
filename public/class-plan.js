import { fromLog } from './memory.js'

const DAY = 86400000
const wordAttempt = (row) => row.kind === 'Words' || row.kind === 'Dictation'

function task(left, review, notesOnly) {
  if (left === 0)
    return [
      'Exam day',
      notesOnly
        ? 'Skim your notes and explain one example aloud.'
        : 'Say each word aloud and check its meaning.',
    ]
  if (left === 1)
    return [
      'Practice run',
      notesOnly
        ? 'Write three questions from your notes and answer them from memory.'
        : 'Test yourself without hints, then revisit any misses.',
    ]
  if (notesOnly)
    return review
      ? ['Recall from memory', 'Close your notes and explain a topic in your own words.']
      : ['Review class notes', 'Turn two examples from your notes into questions.']
  return review
    ? ['Active recall', 'Use the English meaning to recall each Chinese word.']
    : ['Read aloud', 'Check the tones and use each word in a short sentence.']
}

/**
 * @param {{course:string,date:string,start:string,folders:string[]}} exam
 * @param {Record<string,{course:string,words:string[]}>} folders
 * @param {Pick<typeof import('./study.js').state, 'reviews'|'issues'|'log'>} notebook
 * @param {string} today
 * @returns {{daysLeft:number,keys:string[],days:{date:string,title:string,description:string,direction:string,keys:string[],studied:number}[]}}
 */
export function examPlan(exam, folders, notebook, today) {
  // Date-only strings are calendar labels. Keep day arithmetic independent of DST.
  const end = Date.parse(exam.date)
  const daysLeft = (end - Date.parse(today)) / DAY
  const prep = Math.max(0, Math.min(13, (end - Date.parse(exam.start)) / DAY))
  const selected = new Set(exam.folders)
  const scope = new Set()
  for (const [id, folder] of Object.entries(folders)) {
    if (folder.course !== exam.course || (selected.size && !selected.has(id))) continue
    for (const key of folder.words) scope.add(key)
  }

  // Keep the core groups fixed for two passes. A new miss or grade can move a
  // word up the queue without pushing an unstudied word into yesterday's group.
  const groups = Math.max(1, Math.min(scope.size, Math.floor(prep / 2)))
  const keys = [...scope]
  const group = new Map(keys.map((key, i) => [key, i % groups]))
  const log = notebook.log.filter((r) => wordAttempt(r) && scope.has(r.id) && r.date <= today)
  const issues = Object.values(notebook.issues ?? fromLog(log))
  const misses = new Set(issues.filter(wordAttempt).map((r) => r.id))
  // Review timestamps are local instants. Include everything due by tonight.
  const tomorrow = Date.parse(today + 'T24:00:00')
  const due = (key) =>
    Math.min(
      notebook.reviews['Words|' + key]?.due ?? tomorrow,
      notebook.reviews['Dictation|' + key]?.due ?? tomorrow,
      tomorrow,
    )
  keys.sort((a, b) => Number(misses.has(b)) - Number(misses.has(a)) || due(a) - due(b))
  const urgent = keys.filter((key) => misses.has(key) || due(key) < tomorrow).slice(0, 2)

  const days = Array.from({ length: prep + 1 }, (_, i) => {
    const left = prep - i
    const date = new Date(end - left * DAY).toISOString().slice(0, 10)
    const [title, description] = task(left, Math.floor(i / groups) % 2 === 1, !keys.length)
    // Use an extra day after two passes for a mixed practice run.
    let batch
    if (left === 0 && prep) batch = keys.slice(0, 5)
    else if (left === 1 && i >= 2 * groups) batch = keys.slice(0, 10)
    else batch = keys.filter((key) => group.get(key) === i % groups || urgent.includes(key))
    // Count real practice across the exam scope even if the priority queue changed.
    const studied = new Set(log.filter((row) => row.date === date).map((row) => row.id)).size
    const direction =
      left === 1 ? 'mixed' : left > 1 && Math.floor(i / groups) % 2 === 1 ? 'recall' : 'read'
    return { date, title, description, direction, keys: batch, studied }
  })
  return { daysLeft, keys, days }
}
