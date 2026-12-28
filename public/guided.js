import { courseWords, units, pathPages, pageByKey } from './path-catalog.js'
import { grammarById, grammarQuestions } from './grammar-bank.js'
import { issueKey, fromLog, cardMap } from './memory.js'

/** @typedef {import('./path-catalog.js').Unit} Unit */
/** @typedef {import('./path-catalog.js').PathPage} PathPage */
/** @typedef {{unit:Unit,phase:string,kind:string,id:string,direction:string}} Task */
/** @typedef {{round:number,review:string[],answers:number[],updated:number,best:number}} Run */
/** @typedef {Record<string,Run>} Guided */
export const passing = 80
export const quizSize = (page) => (page.checkpoint ? 20 : 10)
export const isPassed = (run) => (run?.best ?? 0) >= passing
const word = (unit, index, dir = 'read', phase = 'Vocabulary') =>
  task(unit, phase, 'Words', unit.words[index % 10], dir)
/** @returns {Task} */
function task(unit, phase, kind, id, direction = '') {
  return { unit, phase, kind, id, direction }
}
const grammar = (u, index, phase = 'Grammar') =>
  task(u, phase, 'Grammar', grammarById.get(u.grammar).items[index].id)
const reading = (u, phase = 'Reading') => task(u, phase, 'Reading', u.reading)
const ref = (t) => [t.unit.key, t.kind, t.id, t.direction].join('|')
const byCode = new Map()
for (const unit of units) {
  for (const item of [
    ...unit.words.flatMap((_, i) => ['read', 'recall', 'listen'].map((dir) => word(unit, i, dir))),
    ...[0, 1, 2, 3].map((i) => grammar(unit, i)),
    reading(unit),
  ])
    byCode.set(ref(item), { ...item, phase: 'Smart review' })
}

// Freeze a short warm-up when the learner first answers. Recalculating it on
// each grade would move the cursor as issues clear or a new card becomes due.
/** @returns {Run} */
export function freshRun(page, notebook, now = Date.now()) {
  const run = { round: 0, answers: [], best: 0, updated: 0, review: [] }
  if (page.checkpoint) return run
  const issues = notebook.issues ?? fromLog(notebook.log ?? [])
  const candidates = []
  const prior = units.slice(0, units.indexOf(page.units[0]))
  for (const u of prior) {
    if (!notebook.guided?.[u.key]?.answers.length) continue
    const consider = (t, score = 0) => {
      const issue = issues[issueKey(t.kind, t.id, t.direction)]
      if (issue || score) candidates.push({ t, score: issue ? 100 + issue.count : score })
    }
    u.words.forEach((id, i) => {
      const cards = cardMap(notebook.reviews?.['Words|' + id])
      for (const dir of ['read', 'recall', 'listen']) {
        const due = cards[dir]?.due
        consider(word(u, i, dir), due <= now ? 1 + Math.min(90, (now - due) / 86400000) : 0)
      }
    })
    for (let i = 0; i < 4; i++) consider(grammar(u, i))
    consider(reading(u))
  }
  const seen = new Set()
  for (const { t } of candidates.sort((a, b) => b.score - a.score)) {
    if (seen.has(t.id)) continue
    seen.add(t.id)
    run.review.push(ref(t))
    if (run.review.length === 4) break
  }
  return run
}

// Reproduce questions from lesson, position and attempt. Each saved choice
// is an index. Keep the sequence stable for existing rounds and imports.
function mix(list, seed) {
  const copy = list.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor((seed / 4294967296) * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
function seedFor(unit, round, index) {
  return (unit.level * 31013 + unit.number * 85373 + round * 7919 + index * 24443) >>> 0
}
/** @param {PathPage} page @param {Run} run @returns {Task[]} */
export function lessonPlan(page, run) {
  const u = page.units[0],
    round = run.round
  const seed = seedFor(u, round, 0)
  if (page.checkpoint) {
    return mix(
      page.units.flatMap((unit) => {
        const i = (unit.number * 3 + round * 7) % 10
        return [
          word(unit, i, 'recall', 'Checkpoint'),
          word(unit, i + 5, 'listen', 'Checkpoint'),
          grammar(unit, (2 + round) % 4, 'Checkpoint'),
          reading(unit, 'Checkpoint'),
        ]
      }),
      seed,
    )
  }
  const start = (round * 3) % 10
  const quiz = ['recall', 'read', 'listen', 'recall', 'read', 'recall', 'listen', 'read'].map(
    (dir, i) => word(u, start + i, dir, 'Unit quiz'),
  )
  quiz.push(grammar(u, round % 2 ? 2 : 0, 'Unit quiz'), grammar(u, 3, 'Unit quiz'))
  return [
    ...run.review.map((id) => byCode.get(id)),
    ...u.words.map((_, i) => word(u, i)),
    grammar(u, 1),
    ...[2, 5, 9].map((i) => word(u, i, 'listen', 'Listening')),
    reading(u),
    task(u, 'Writing', 'Writing', u.writing),
    task(u, 'Speaking', 'Speaking', u.words[0]),
    ...mix(quiz, seed),
  ]
}
const common = (text) =>
  text
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .split(/[,;/]/)
    .map((x) => x.trim().replace(/^to /, ''))
    .filter(Boolean)
/** @param {Task} t */
export function questionFor(t, round, index) {
  const { kind, id, direction, unit, phase } = t
  let prompt = '',
    hanzi = '',
    hint = '',
    answer = '',
    options = [],
    audio = '',
    label = phase
  const seed = seedFor(unit, phase === 'Checkpoint' || phase === 'Unit quiz' ? round : 0, index)
  if (kind === 'Words') {
    const w = courseWords.get(id)
    hint = w.hanzi + ' · ' + w.pinyin + ' · ' + w.english
    if (phase === 'Vocabulary')
      return { prompt, hanzi, hint, choices: ['Still learning', 'Got it'], answer: 1, audio, label }
    const recall = direction === 'recall'
    const listen = direction === 'listen'
    label = listen ? 'Listening' : 'Vocabulary'
    prompt = listen ? 'Which meaning did you hear?' : recall ? w.english : 'What does this mean?'
    if (listen) audio = id
    else if (!recall) hanzi = w.hanzi
    const value = (x) => (recall ? x.hanzi : x.english)
    answer = value(w)
    const gloss = common(w.english)
    const pool = mix(unit.words, seed + 57).concat(
      mix([...courseWords.keys()].slice(0, 30), seed + 13),
    )
    const distractors = new Set()
    for (const key of pool) {
      const other = courseWords.get(key)
      if (
        other.hanzi === w.hanzi ||
        other.pinyin.toLowerCase() === w.pinyin.toLowerCase() ||
        common(other.english).some((g) => gloss.includes(g))
      )
        continue
      distractors.add(value(other))
      if (distractors.size === 2) break
    }
    options = [answer, ...distractors]
  } else if (kind === 'Grammar') {
    const q = grammarQuestions.get(id)
    label = 'Grammar'
    prompt = q.prompt
    hanzi = q.zh
    answer = q.answer
    hint = q.solution + ' · ' + q.explanation
    options = [answer, q.other]
  } else if (kind === 'Reading') {
    label = 'Reading'
    prompt = unit.question
    answer = unit.choices[unit.answer]
    hint = unit.lines.map((line) => line[2]).join(' ')
    options = unit.choices
  } else {
    const writing = kind === 'Writing'
    return {
      prompt,
      hanzi,
      hint,
      choices: writing ? ['With help', 'Written'] : ['Spoken'],
      answer: writing ? 1 : 0,
      audio,
      label,
    }
  }
  const choices = mix(options, seed)
  return { prompt, hanzi, hint, choices, answer: choices.indexOf(answer), audio, label }
}

/** @param {PathPage} page @param {Run} run */
export function assessment(page, run) {
  const plan = lessonPlan(page, run)
  const total = quizSize(page),
    begin = plan.length - total
  const rows = plan.slice(begin, Math.max(begin, run.answers.length)).map((task, i) => {
    const q = questionFor(task, run.round, begin + i)
    const choice = run.answers[begin + i]
    return { task, q, choice, correct: choice === q.answer }
  })
  const right = rows.filter((row) => row.correct).length
  return {
    rows,
    total,
    right,
    percent: Math.round((100 * right) / total),
    done: rows.length === total,
  }
}
/** @param {PathPage} page @param {Run} run @returns {Run} */
export function gradeStep(page, run, choice, now = Date.now()) {
  const plan = lessonPlan(page, run),
    i = run.answers.length
  if (!plan[i] || !Number.isInteger(choice) || !questionFor(plan[i], run.round, i).choices[choice])
    throw Error('Invalid lesson answer')
  const next = { ...run, updated: now, answers: [...run.answers, choice] }
  if (next.answers.length === plan.length)
    next.best = Math.max(run.best, assessment(page, next).percent)
  return next
}
/** @param {PathPage} page @param {Run} run @returns {Run} */
export function retryRun(page, run, full = false, now = Date.now()) {
  if (!assessment(page, run).done) throw Error('Finish this round before repeating it')
  return {
    ...run,
    round: run.round + 1,
    updated: now,
    answers: full ? [] : run.answers.slice(0, -quizSize(page)),
  }
}
const integer = (x) => Number.isSafeInteger(x) && x >= 0
export function validGuided(data) {
  if (data === undefined) return true
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false
  return Object.entries(data).every(([key, r]) => {
    const page = pageByKey.get(key)
    if (
      !page ||
      !r ||
      !integer(r.round) ||
      !integer(r.updated) ||
      !integer(r.best) ||
      r.best > 100 ||
      r.best % (100 / quizSize(page)) !== 0 ||
      !Array.isArray(r.review) ||
      r.review.length > (page.checkpoint ? 0 : 4) ||
      new Set(r.review).size !== r.review.length ||
      !Array.isArray(r.answers) ||
      Object.keys(r).some((k) => !['round', 'updated', 'best', 'review', 'answers'].includes(k))
    )
      return false
    if (
      !r.review.every(
        (k) => byCode.has(k) && units.indexOf(byCode.get(k).unit) < units.indexOf(page.units[0]),
      )
    )
      return false
    if (new Set(r.review.map((k) => byCode.get(k).id)).size !== r.review.length) return false
    const plan = lessonPlan(page, r)
    if (
      r.answers.length > plan.length ||
      !r.answers.every((x, i) => integer(x) && x < questionFor(plan[i], r.round, i).choices.length)
    )
      return false
    const { done, percent } = assessment(page, r)
    return (r.round > 0 || r.best === (done ? percent : 0)) && (!done || r.best >= percent)
  })
}
/** @param {Guided} [data] */
export function recommendation(data = {}, level = 0) {
  const pages = pathPages.filter((p) => !level || p.level === level)
  const recent = pages
    .filter((p) => data[p.key])
    .sort((a, b) => data[b.key].updated - data[a.key].updated)[0]
  if (recent) {
    const row = data[recent.key]
    if (!assessment(recent, row).done || !isPassed(row)) return recent
    const later = pages.slice(pages.indexOf(recent) + 1).find((p) => !isPassed(data[p.key]))
    if (later) return later
  }
  return pages.find((p) => !isPassed(data[p.key]))
}
