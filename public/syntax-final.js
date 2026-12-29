import { choiceCount107, lessons, material107, questions107, unit107 } from './sin107.js'
import { shuffled } from './sin-study.js'

/** @typedef {{id:string, units:number[], exam?:string, seed:number, chars:string, answers:number[], cursor:number, flags:number[], deadline:number, duration:number, split:number}} TimedAttempt */
export const finalDurations = [300, 600, 1200, 1800]
export const finalSizes = [10, 20, 30]
const uuid = (id) => typeof id === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(id)
const validUnits = (ids) =>
  Array.isArray(ids) &&
  ids.length > 0 &&
  ids.length <= lessons.length &&
  ids.every(
    (id, i) => Number.isInteger(id) && id >= 1 && id <= lessons.length && (!i || id > ids[i - 1]),
  )
const inRange = (n, limit) => Number.isSafeInteger(n) && n >= 0 && n < limit
const validSectionData = ({ units, seed, chars, answers }, split) => {
  if (
    !validUnits(units) ||
    !inRange(seed, 2147483648) ||
    !Number.isInteger(split) ||
    !finalSizes.includes(split * 2) ||
    typeof chars !== 'string' ||
    chars.length !== split * 2 ||
    new Set(chars).size !== chars.length ||
    !Array.isArray(answers) ||
    answers.length !== chars.length
  )
    return false
  return [...chars].every(
    (c, i) =>
      units.includes(unit107.get(c)) &&
      choiceCount107(c) === (i < split ? 4 : 3) &&
      (answers[i] === -1 || inRange(answers[i], choiceCount107(c))),
  )
}

export function validSimulator(s) {
  const fields = [
    'id',
    'units',
    'exam',
    'seed',
    'chars',
    'answers',
    'cursor',
    'flags',
    'deadline',
    'duration',
    'split',
  ]
  return (
    !!s &&
    typeof s === 'object' &&
    !Array.isArray(s) &&
    Object.keys(s).every((f) => fields.includes(f)) &&
    uuid(s.id) &&
    (s.exam === undefined || uuid(s.exam)) &&
    validSectionData(s, s.split) &&
    finalDurations.includes(s.duration) &&
    Number.isSafeInteger(s.deadline) &&
    s.deadline >= s.duration * 1000 &&
    s.deadline <= 253402300799999 &&
    inRange(s.cursor, s.chars.length) &&
    Array.isArray(s.flags) &&
    s.flags.length <= s.chars.length &&
    s.flags.every((i) => inRange(i, s.chars.length)) &&
    new Set(s.flags).size === s.flags.length
  )
}

// Preserve the same question order on resume, validation and grading.
function missedItems({ chars, seed, answers }) {
  return questions107([...chars], seed)
    .filter((q, i) => q.choices[answers[i]] !== q.answer)
    .map((q) => q.char)
    .join('')
}

// Structural and section checks specific to timed rounds. Common round
// validation also checks date, unique missed items and the total score.
export function validTimedRound(round) {
  const t = round?.timed
  return (
    round?.mode === 'mock' &&
    !!t &&
    typeof t === 'object' &&
    !Array.isArray(t) &&
    Object.keys(t).every((k) => ['duration', 'elapsed', 'split'].includes(k)) &&
    finalDurations.includes(t.duration) &&
    inRange(t.elapsed, t.duration + 1) &&
    validSectionData(round, t.split) &&
    typeof round.wrong === 'string' &&
    round.wrong === missedItems(round) &&
    round.correct === round.chars.length - round.wrong.length
  )
}

export function remainingSeconds(attempt, now = Date.now()) {
  return Math.max(0, Math.min(attempt.duration, Math.ceil((attempt.deadline - now) / 1000)))
}
export const formatTimer = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')

// Cycle through the scope before repeating lessons. Continue the same cycle
// into the second section so even short papers sample different lessons.
function paper(units, split, seed) {
  const order = shuffled(units, seed)
  const section = (kind, offset) => {
    // A handful of words appear in both books. Prefer a fresh headword
    // without losing the section's lesson coverage.
    const seen = new Set()
    const pools = new Map(
      order.map((id) => {
        const pool = material107([id], kind).map((char, i) => ({
          char,
          prompt: kind === 'words' ? lessons[id - 1].words[i][0] : lessons[id - 1].items[i][0],
        }))
        return [id, shuffled(pool, seed + 997 * id + offset)]
      }),
    )
    return shuffled(
      Array.from({ length: split }, (_, i) => {
        const pool = pools.get(order[(i + offset) % order.length])
        const index = pool.findLastIndex((row) => !seen.has(row.prompt))
        const [chosen] = pool.splice(index, 1)
        seen.add(chosen.prompt)
        return chosen.char
      }),
      seed + 31 + offset,
    )
  }
  return [...section('words', 0), ...section('sentences', split)].join('')
}

/** @param {{id:string, units:number[], exam?:string, seed:number, count:number, duration:number}} setup
 * @returns {TimedAttempt} */
export function startFinal({ id, units, exam, seed, count, duration }, now = Date.now()) {
  if (!validUnits(units) || !finalSizes.includes(count) || count > units.length * 10)
    throw Error('Choose more lessons for this paper.')
  const split = count / 2
  const attempt = {
    id,
    units: [...units],
    ...(exam ? { exam } : {}),
    seed,
    chars: paper(units, split, seed),
    answers: Array(count).fill(-1),
    cursor: 0,
    flags: [],
    deadline: now + duration * 1000,
    duration,
    split,
  }
  if (!validSimulator(attempt)) throw Error('Invalid exam setup.')
  return attempt
}

/** @param {TimedAttempt} attempt
 * @param {string} date
 * @returns {import('./classes.js').StudyRound} */
export function gradeFinal(attempt, date, now = Date.now()) {
  const { units, exam, chars, answers, seed, split, duration } = attempt
  const wrong = missedItems(attempt)
  return {
    mode: 'mock',
    date,
    units,
    ...(exam ? { exam } : {}),
    chars,
    answers,
    seed,
    correct: chars.length - wrong.length,
    wrong,
    timed: { duration, elapsed: duration - remainingSeconds(attempt, now), split },
  }
}
