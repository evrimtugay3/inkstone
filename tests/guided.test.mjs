import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assessment,
  freshRun,
  gradeStep,
  isPassed,
  lessonPlan,
  passing,
  questionFor,
  quizSize,
  recommendation,
  retryRun,
  validGuided,
} from '../public/guided.js'
import { courseWords, pathPages } from '../public/path-catalog.js'
import { grammarQuestions } from '../public/grammar-bank.js'
import { fromLog } from '../public/memory.js'
import { mergeNotebook } from '../public/merge.js'

const [first, second, third, , fifth, checkpoint, sixth] = pathPages
const levelTwo = pathPages.find((p) => p.level === 2)
const start = (page) => freshRun(page, {})
const now = Date.UTC(2026, 10, 5)
const reload = (data) => JSON.parse(JSON.stringify(data))

// Take the same public grading path as a learner. Only the final segment contributes to the score.
function answerThrough(
  page,
  run,
  { right = quizSize(page), end, updated = now, missPractice = false } = {},
) {
  const tasks = lessonPlan(page, run)
  const begin = tasks.length - quizSize(page)
  for (let i = run.answers.length; i < (end ?? tasks.length); i++) {
    const q = questionFor(tasks[i], run.round, i)
    const correct = i < begin ? !missPractice : i - begin < right
    const choice = correct ? q.answer : (q.answer + 1) % q.choices.length
    run = gradeStep(page, run, choice, updated)
  }
  return run
}

test('Units teach six skills before ten scored prompts, with no writing or speaking in the score', () => {
  for (const page of pathPages.filter((p) => !p.checkpoint)) {
    const plan = lessonPlan(page, start(page))
    assert.equal(quizSize(page), 10)
    const steps = plan.slice(0, -10)
    assert.deepEqual(
      [...new Set(steps.map((t) => t.phase))],
      ['Vocabulary', 'Grammar', 'Listening', 'Reading', 'Writing', 'Speaking'],
    )
    assert.deepEqual(
      steps.filter((t) => t.phase === 'Vocabulary').map((t) => t.id),
      page.units[0].words,
    )
    assert.equal(steps.find((t) => t.kind === 'Writing').id, page.units[0].writing)
    assert.equal(steps.find((t) => t.kind === 'Reading').id, page.units[0].reading)
    const quiz = plan.slice(-10)
    assert.ok(quiz.every((t) => t.phase === 'Unit quiz' && t.unit === page.units[0]))
    assert.equal(quiz.filter((t) => t.kind === 'Grammar').length, 2)
    assert.equal(new Set(quiz.filter((t) => t.kind === 'Words').map((t) => t.id)).size, 8)
    assert.deepEqual(
      new Set(quiz.filter((t) => t.kind === 'Words').map((t) => t.direction)),
      new Set(['read', 'listen', 'recall']),
    )
  }
})

test('Checkpoints draw four different tasks per unit from exactly the preceding five lessons', () => {
  const checks = pathPages.filter((p) => p.checkpoint)
  assert.equal(checks.length, 10)
  for (const page of checks) {
    const at = pathPages.indexOf(page)
    const units = pathPages.slice(at - 5, at).map((p) => p.units[0])
    assert.deepEqual(page.units, units)
    assert.equal(quizSize(page), 20)
    const plan = lessonPlan(page, start(page))
    assert.equal(plan.length, 20)
    assert.ok(plan.every((t) => t.phase === 'Checkpoint'))
    for (const unit of units) {
      const tasks = plan.filter((t) => t.unit === unit)
      assert.equal(tasks.length, 4)
      assert.deepEqual(tasks.map((t) => t.direction || t.kind).sort(), [
        'Grammar',
        'Reading',
        'listen',
        'recall',
      ])
      assert.equal(new Set(tasks.map((t) => t.id)).size, 4)
    }
  }
})

test('Question prompts and answer keys agree with the exercise in each variant', () => {
  for (const page of pathPages) {
    for (let round = 0; round < 4; round++) {
      const plan = lessonPlan(page, { ...start(page), round })
      for (const [i, task] of plan.entries()) {
        const q = questionFor(task, round, i)
        const answer = q.choices[q.answer]
        assert.ok(answer)
        assert.equal(new Set(q.choices).size, q.choices.length)
        assert.equal(q.audio, task.direction === 'listen' ? task.id : '')
        if (task.kind === 'Words') {
          const word = courseWords.get(task.id)
          assert.ok(q.hint.includes(word.pinyin) && q.hint.includes(word.english))
          if (task.phase === 'Vocabulary') {
            assert.equal(answer, 'Got it')
            continue
          }
          assert.equal(q.choices.length, 3)
          assert.equal(answer, task.direction === 'recall' ? word.hanzi : word.english)
          assert.equal(q.hanzi, task.direction === 'read' ? word.hanzi : '')
          if (task.direction === 'recall') assert.equal(q.prompt, word.english)
          if (task.direction === 'listen') assert.ok(!q.prompt.includes(word.hanzi))
        } else if (task.kind === 'Grammar') {
          const item = grammarQuestions.get(task.id)
          assert.equal(q.prompt, item.prompt)
          assert.equal(answer, item.answer)
          assert.ok(q.hint.includes(item.explanation))
        } else if (task.kind === 'Reading') {
          assert.equal(q.prompt, task.unit.question)
          assert.equal(answer, task.unit.choices[task.unit.answer])
          assert.ok(task.unit.lines.every((line) => q.hint.includes(line[2])))
        }
      }
    }
  }
})

test('A partial quiz round restores the selected choices, results and exact next prompt', () => {
  for (const page of [first, checkpoint, levelTwo]) {
    const initial = start(page)
    const plan = lessonPlan(page, initial)
    const end = plan.length - 3
    const run = answerThrough(page, initial, { end, right: 2 })
    assert.deepEqual(initial.answers, [])
    assert.equal(run.updated, now)
    assert.equal(run.best, 0)
    const restored = reload({ [page.key]: run })
    assert.equal(validGuided(restored), true)
    const saved = restored[page.key]
    const next = lessonPlan(page, saved)[saved.answers.length]
    assert.deepEqual(
      questionFor(next, saved.round, saved.answers.length),
      questionFor(plan[end], 0, end),
    )
    const partial = assessment(page, saved)
    assert.equal(partial.done, false)
    assert.equal(partial.right, 2)
    assert.deepEqual(
      partial.rows.map((r) => r.choice),
      run.answers.slice(-quizSize(page) + 3),
    )
    assert.equal(assessment(page, answerThrough(page, saved)).right, 5)
    assert.throws(() => retryRun(page, saved))
  }
})

test('Only the final assessment affects the 80% threshold, and retries preserve best scores', () => {
  assert.equal(passing, 80)
  for (const page of [first, checkpoint]) {
    const needed = page.checkpoint ? 16 : 8
    const failed = answerThrough(page, start(page), { right: needed - 1 })
    assert.equal(isPassed(failed), false)
    assert.equal(assessment(page, failed).done, true)
    assert.throws(() => gradeStep(page, failed, 0))
    const retry = retryRun(page, failed, false, now + 1)
    assert.deepEqual(retry.answers, failed.answers.slice(0, -quizSize(page)))
    assert.equal(retry.round, 1)
    assert.equal(retry.updated, now + 1)
    assert.equal(assessment(page, retry).rows.length, 0)
    assert.notDeepEqual(
      lessonPlan(page, retry)
        .slice(-quizSize(page))
        .map((t) => t.id),
      lessonPlan(page, failed)
        .slice(-quizSize(page))
        .map((t) => t.id),
    )
    const passed = answerThrough(page, retry, { right: needed })
    assert.equal(passed.best, 80)
    assert.equal(isPassed(passed), true)
    const full = retryRun(page, passed, true)
    assert.deepEqual(full.answers, [])
    const lower = answerThrough(page, full, { right: 1 })
    assert.equal(assessment(page, lower).right, 1)
    assert.equal(lower.best, 80)
    assert.equal(isPassed(lower), true)
    assert.equal(validGuided({ [page.key]: lower }), true)
    const perfect = answerThrough(page, retryRun(page, lower, true), { missPractice: true })
    assert.equal(perfect.best, 100)
  }
})

test('Smart review selects prior mistakes by frequency and direction, then overdue cards, at most four', () => {
  const [a, b, c, d, e] = first.units[0].words
  const prior = lessonPlan(first, start(first))
  const grammar = prior.find((t) => t.kind === 'Grammar')
  const reading = prior.find((t) => t.kind === 'Reading')
  const miss = (id, direction = 'read', kind = 'Words') => ({ id, kind, direction, right: false })
  const log = [
    miss(a, 'recall'),
    miss(a, 'recall'),
    miss(a, 'recall'),
    miss(a, 'read'),
    miss(grammar.id, '', 'Grammar'),
    miss(grammar.id, '', 'Grammar'),
    miss(reading.id, '', 'Reading'),
    miss(b),
    { ...miss(b), right: true },
    miss(first.units[0].writing, '', 'Writing'),
    miss(second.units[0].words[0]),
    miss(third.units[0].words[0]),
  ]
  const reviews = {
    ['Words|' + c]: { cards: { listen: { due: now - 500000 } } },
    ['Words|' + d]: { due: now - 1000 },
    ['Words|' + e]: { due: now + 1 },
  }
  const guided = {
    [first.key]: answerThrough(first, start(first)),
    [third.key]: answerThrough(third, start(third)),
  }
  assert.deepEqual(freshRun(second, { reviews, log }, now).review, [])
  const run = freshRun(second, { guided, log, reviews }, now)
  assert.deepEqual(
    freshRun(second, { guided, issues: fromLog(log), reviews }, now).review,
    run.review,
  )
  assert.deepEqual(freshRun(checkpoint, { guided, log, reviews }, now).review, [])
  const plan = lessonPlan(second, run)
  const warmup = plan.filter((t) => t.phase === 'Smart review')
  assert.equal(warmup.length, 4)
  assert.deepEqual(
    warmup.map((t) => t.id),
    [a, grammar.id, reading.id, c],
  )
  assert.deepEqual(
    warmup.map((t) => t.direction),
    ['recall', '', '', 'listen'],
  )
  const partial = answerThrough(second, run, { end: 2 })
  const saved = reload(partial)
  assert.equal(validGuided({ [second.key]: saved }), true)
  assert.deepEqual(lessonPlan(second, saved), plan)
  assert.equal(assessment(second, saved).rows.length, 0)
  const dueOnly = freshRun(second, { guided, reviews }, now)
  assert.deepEqual(
    lessonPlan(second, dueOnly)
      .slice(0, 2)
      .map((t) => [t.id, t.direction]),
    [
      [c, 'listen'],
      [d, 'read'],
    ],
  )
  assert.equal(dueOnly.review.length, 2)
})

test('Recommendations resume the latest unfinished work and place a checkpoint after unit five', () => {
  assert.equal(recommendation(), first)
  assert.equal(recommendation({}, 2), levelTwo)
  const data = {}
  for (const [i, page] of pathPages.slice(0, 5).entries()) {
    assert.equal(recommendation(data), page)
    data[page.key] = answerThrough(page, start(page), { updated: now + i })
  }
  assert.equal(recommendation(data), checkpoint)
  data[checkpoint.key] = answerThrough(checkpoint, start(checkpoint), {
    right: 15,
    updated: now + 5,
  })
  assert.equal(recommendation(data), checkpoint)
  data[checkpoint.key] = answerThrough(checkpoint, retryRun(checkpoint, data[checkpoint.key]), {
    updated: now + 6,
  })
  assert.equal(recommendation(data), sixth)
  data[levelTwo.key] = answerThrough(levelTwo, start(levelTwo), { end: 2, updated: now + 7 })
  assert.equal(recommendation(data), levelTwo)
  assert.equal(recommendation(data, 1), sixth)
  data[fifth.key] = retryRun(fifth, data[fifth.key], false, now + 8)
  assert.equal(recommendation(data), fifth)
  for (const [i, page] of pathPages.entries())
    data[page.key] = answerThrough(page, start(page), { updated: now + i })
  assert.equal(recommendation(data), undefined)
  assert.equal(recommendation(data, 2), undefined)
  delete data[first.key]
  assert.equal(recommendation(data), first)
})

test('Offline merges preserve independent lessons and reject overlapping answers', () => {
  const base = { log: [], guided: { [first.key]: answerThrough(first, start(first)) } }
  const local = structuredClone(base),
    remote = structuredClone(base)
  local.guided[second.key] = gradeStep(second, start(second), 1, now + 1)
  remote.guided[third.key] = gradeStep(third, start(third), 0, now + 2)
  const merged = mergeNotebook(base, local, remote)
  assert.deepEqual(merged.guided, { ...local.guided, ...remote.guided })
  assert.equal(validGuided(merged.guided), true)
  assert.equal(recommendation(merged.guided), third)
  assert.equal(mergeNotebook(base, local, reload(local)).guided[second.key].answers.length, 1)
  remote.guided[second.key] = gradeStep(second, start(second), 0, now + 2)
  assert.equal(mergeNotebook(base, local, remote), null)
  assert.deepEqual(Object.keys(base.guided), [first.key])
})

test('Backup validation rejects unknown courses, forged first scores, broken warm-ups and invalid choices', () => {
  assert.equal(validGuided(undefined), true)
  assert.equal(validGuided({}), true)
  const empty = start(first)
  const complete = answerThrough(first, empty)
  const key = first.key
  const guided = { [key]: complete }
  const missed = (direction) =>
    freshRun(second, {
      guided,
      log: [{ kind: 'Words', id: first.units[0].words[0], direction, right: false }],
    }).review
  const priorReview = missed('listen')
  const sameWord = missed('recall')
  assert.equal(priorReview.length, 1)
  assert.notDeepEqual(priorReview, sameWord)
  for (const review of [priorReview, sameWord])
    assert.equal(validGuided({ [second.key]: { ...empty, review } }), true)
  assert.equal(
    validGuided({ [second.key]: { ...empty, review: [...priorReview, ...sameWord] } }),
    false,
  )
  for (const value of [
    null,
    1,
    [],
    { '9/9': empty },
    { [key]: null },
    { [checkpoint.key]: { ...empty, review: priorReview } },
  ])
    assert.equal(validGuided(value), false)
  for (const patch of [
    { updated: -1 },
    { round: 0.5 },
    { round: -1 },
    { best: 90 },
    { best: 1 },
    { best: 110 },
    { best: '0' },
    { answers: [2] },
    { answers: [-1] },
    { answers: [0.1] },
    { answers: ['1'] },
    { answers: null },
    { answers: [...complete.answers, 0] },
    { answers: complete.answers, best: 90 },
    { review: priorReview },
    { review: ['unavailable'] },
    { review: null },
    { extra: true },
  ])
    assert.equal(validGuided({ [key]: { ...empty, ...patch } }), false, JSON.stringify(patch))
  assert.equal(
    validGuided({ [second.key]: { ...empty, review: [...priorReview, ...priorReview] } }),
    false,
  )
  for (const choice of [-1, '0', 0.5, 2]) assert.throws(() => gradeStep(first, empty, choice))
})
