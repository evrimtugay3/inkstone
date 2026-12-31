// Store counts by session and local date, independent of the rolling answer
// review. A synced session keeps its ID across devices and midnight. No prompt,
// typed response or handwriting belongs in these totals.
/** @typedef {Record<string,[number,number,number]>} Days */
/** @typedef {Record<string,Days>} CourseActivity */
/** @typedef {import('./classes.js').StandardBook} Book */
/** @typedef {import('./classes.js').StudyRound} Round */
export const courseLabels = { sin107: 'SIN 107', sin123: 'SIN 123' }

/** @param {Days} days */
function add(days, date, attempts, right, seconds) {
  const [n, r, s] = days[date] ?? [0, 0, 0]
  days[date] = [n + attempts, r + right, s + seconds]
}

// A timeout counts blanks as misses on the paper, but a blank isn't an
// answer. In particular an abandoned timer must never create a study day.
/** @param {Round} round */
export const answeredCount = (round) =>
  round.timed ? round.answers.filter((n) => n !== -1).length : round.chars.length

// Older notebooks have dates for retained rounds and only the last grade
// for each lab prompt. Read those without writing on load. The first grade
// takes a snapshot before a round can roll off or a lab date can change.
/** @param {Book} book @returns {CourseActivity} */
export function courseHistory(book) {
  if (book.activity) return book.activity
  const activity = {}
  for (const [id, round] of Object.entries(book.rounds ?? {})) {
    const n = answeredCount(round)
    if (n) activity[id] = { [round.date]: [n, round.correct, round.timed?.elapsed ?? 0] }
  }
  const previous = {}
  for (const card of Object.values(book.lab ?? {}))
    add(previous, card.last, 1, Number(card.streak > 0), 0)
  if (Object.keys(previous).length) activity.previous = previous
  return activity
}

/** @param {Book} book @returns {CourseActivity} */
export function courseGrade(book, id, date, right, seconds, attempts = 1) {
  const activity = courseHistory(book)
  const days = { ...activity[id] }
  add(days, date, attempts, right, seconds)
  return { ...activity, [id]: days }
}

// Feedback in regular practice is final immediately. A mock can be edited,
// so keep the time in the draft and credit its answers only after submission.
/** @param {Book} book
 * @param {import('./classes.js').WorkbookSession} session
 * @returns {Partial<Book>} */
export function saveChoice(book, session, pos, choice, correct, date, seconds) {
  const answers = session.answers.slice()
  const fresh = pos === answers.length
  if (!fresh && session.mode !== 'mock') return {}
  answers[pos] = choice
  const id = session.id ?? crypto.randomUUID()
  const next = { ...session, id, answers }
  if (session.mode === 'mock') {
    next.elapsed = (session.elapsed ?? 0) + (fresh ? seconds : 0)
    return { session: next }
  }
  return { session: next, activity: courseGrade(book, id, date, Number(correct), seconds) }
}

// Immediate grades are already credited, even on earlier days. Only mocks,
// timed finals and the untracked prefix of a pre-upgrade draft need a delta.
/** @param {Book} book @param {Round} round @returns {CourseActivity} */
export function finishActivity(book, id, round, elapsed = 0) {
  const activity = courseHistory(book)
  let attempts = answeredCount(round)
  let right = round.correct
  for (const [n, r] of Object.values(activity[id] ?? {})) {
    attempts -= n
    right -= r
  }
  return attempts > 0
    ? courseGrade(book, id, round.date, right, round.timed?.elapsed ?? elapsed, attempts)
    : activity
}

/** @param {import('./classes.js').CourseBooks} [books]
 * @returns {import('./skill-history.js').SkillHistory} */
export function courseDays(books = {}) {
  const result = {}
  for (const [key, name] of Object.entries(courseLabels)) {
    const book = books[key]
    if (!book) continue
    const days = {}
    for (const group of Object.values(courseHistory(book))) {
      for (const [date, [n, r, s]] of Object.entries(group)) add(days, date, n, r, s)
    }
    for (const [date, counts] of Object.entries(days)) (result[date] ??= {})[name] = counts
  }
  return result
}
