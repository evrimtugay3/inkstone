import assert from 'node:assert/strict'
import test from 'node:test'
import {
  advance,
  indices,
  newRun,
  paperIds,
  papers,
  questionAt,
  score,
  validTests,
} from '../public/exams.js'
import { examGroups, examTrends } from '../public/exam-trends.js'
import { appendStroke } from '../public/exam-ink.js'
import { strokes } from '../public/strokes.js'

const [one, another] = paperIds(1)
const [two] = paperIds(2)
const start = Date.UTC(2026, 11, 1)
const wrong = (q) => (q.answer + 1) % q.choices.length

function report(paper, { scope = 'full', timed = false, day = 1, mix } = {}) {
  const at = start + day * 86400000
  let run = newRun(paper, scope, timed, at)
  if (mix) run.mix = mix
  for (const i of indices(scope, paper)) {
    const q = questionAt(run, i)
    run.answers[i] = q.clue ? q.choices[q.answer].text : q.answer
  }
  while (!run.ended) run = advance(run, at + 60000, true)
  return run
}

test('compare completed papers only within one level, exact focus and pace', () => {
  const current = newRun(one, 'full', true, start)
  assert.deepEqual(examGroups([current, report(two)], 1), [])
  const latest = report(another, { day: 3 })
  const older = report(one)
  const history = [
    older,
    report(one, { timed: true }),
    report(two),
    report(one, { scope: 'reading' }),
    report(one, { scope: 'part4' }),
    latest,
    report(one, { scope: 'part5' }),
  ]
  assert.ok(validTests({ current, history }))
  const before = structuredClone(history)
  const groups = examGroups([...history, current], 1)
  assert.equal(groups.length, 5)
  assert.equal(groups[0].title, 'Full test')
  assert.deepEqual(groups[0].runs, [latest, older])
  assert.equal(groups[1].timed, true)
  assert.deepEqual(
    groups.slice(2).map((g) => g.scope),
    ['reading', 'part4', 'part5'],
  )
  assert.equal(examGroups(history, 2).length, 1)
  assert.deepEqual(history, before)
})

test('skill and part histories use real question counts, skip-aware scores and recorded activity', () => {
  const older = report(two)
  const latest = report(two, { day: 2 })
  latest.answers[5] = wrong(papers[two][5])
  latest.answers[6] = null
  latest.activeMs[0] = 3000
  latest.activeMs[5] = 7500
  latest.activeMs[6] = 1500
  const history = [latest, older]
  assert.ok(validTests({ current: null, history }))
  const { overall, skills, repeated } = examTrends(examGroups(history, 2)[0])
  assert.equal(overall[0].percent, score(latest).percent)
  assert.equal(overall[0].skipped, 1)
  assert.equal(overall[0].incorrect, 1)
  assert.equal(overall[0].seconds, 4)
  assert.equal(overall[1].seconds, null)
  assert.deepEqual(
    skills.map((s) => s.label),
    ['Listening', 'Reading', 'Writing'],
  )
  assert.deepEqual(
    skills[0].values.map((v) => v.percent),
    [92, 100],
  )
  assert.equal(skills[0].values[0].seconds, 4)
  assert.equal(skills[1].values[0].seconds, null)
  const type = skills[0].types[1]
  assert.equal(type.title, 'Picture dialogues')
  assert.equal(type.values[0].total, 10)
  assert.equal(type.values[0].seconds, 4.5)
  assert.deepEqual(
    type.values.map((v) => v.percent),
    [80, 100],
  )
  assert.equal(type.errors, 1)
  assert.deepEqual(repeated, [])
})

test('random mocks count the original question ID but use the attempt position and timing', () => {
  const fixed = report(one)
  const mix = papers[one].map((q) => q.id)
  ;[mix[0], mix[1]] = [mix[1], mix[0]]
  const random = report(one, { mix, day: 2 })
  fixed.answers[0] = random.answers[1] = wrong(papers[one][0])
  fixed.answers[2] = random.answers[2] = null
  random.activeMs[1] = 12000
  const history = [random, fixed]
  assert.ok(validTests({ current: null, history }))
  const trends = examTrends(examGroups(history, 1)[0])
  assert.equal(trends.overall[0].random, true)
  assert.equal(trends.skills[0].types[0].values[0].seconds, 12)
  assert.deepEqual(trends.repeated, [
    {
      id: papers[one][0].id,
      title: 'Picture phrases',
      count: 2,
      report: random.id,
      index: 1,
      corrected: false,
    },
  ])
  const corrected = examTrends(examGroups([report(one, { day: 3 }), ...history], 1)[0])
  assert.equal(corrected.repeated[0].corrected, true)
  assert.equal(corrected.repeated[0].report, random.id)
})

test('a type can recur across different papers, but skipped and distinct questions never merge', () => {
  const history = [one, another].map((paper) => {
    const r = report(paper, { scope: 'part6' })
    r.answers[30] = wrong(papers[paper][30])
    r.answers[31] = wrong(papers[paper][31])
    r.answers[32] = null
    return r
  })
  assert.ok(validTests({ current: null, history }))
  const { skills, repeated } = examTrends(examGroups(history, 1)[0])
  assert.deepEqual(
    skills.map((s) => s.id),
    ['reading'],
  )
  assert.equal(skills[0].types.length, 1)
  assert.equal(skills[0].types[0].part, 6)
  assert.equal(skills[0].types[0].errors, 2)
  assert.deepEqual(repeated, [])
})

test('HSK 2 writing accepts typed answers and ink, isolates both question types and leaves reports unchanged', () => {
  const run = report(two, { scope: 'writing', timed: true })
  const item = papers[two].find((q) => q.clue)
  const glyph = item.choices[item.answer].text
  run.answers[item.index] = strokes[glyph].medians.reduce(
    (ink, stroke) =>
      appendStroke(
        ink,
        stroke.map(([x, y]) => [x / 4, (900 - y) / 4]),
      ),
    null,
  )
  run.answers[50] = null
  run.answers[51] = wrong(papers[two][51])
  run.activeMs[item.index] = 20000
  const history = [run]
  assert.ok(validTests({ current: null, history }))
  const before = structuredClone(history)
  const { overall, skills } = examTrends(examGroups(history, 2)[0])
  assert.deepEqual(
    skills.map((s) => s.id),
    ['writing'],
  )
  assert.equal(overall[0].percent, 80)
  assert.deepEqual(
    skills[0].types.map((t) => t.values[0].percent),
    [60, 100],
  )
  assert.equal(skills[0].types[1].values[0].seconds, 20)
  assert.deepEqual(history, before)
})
