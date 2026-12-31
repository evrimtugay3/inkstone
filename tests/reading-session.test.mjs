import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clearReadingSession,
  idleTimer,
  pauseTimer,
  readingSession,
  rememberReading,
  runTimer,
} from '../src/reading-session.ts'
import { readings } from '../public/readings.js'

test('repeated Explore trips preserve the selected line and controls, counting only reading time', () => {
  const id = 'world-0087'
  const saved = {
    line: 3,
    target: 1,
    offset: 212,
    pin: true,
    en: true,
    parallel: true,
    large: true,
    slow: true,
    narration: false,
    pictures: false,
    showAllWords: true,
    shown: [],
    timer: pauseTimer(runTimer(idleTimer, 100), 4785),
  }
  rememberReading('learner', id, saved)
  assert.equal(readingSession('other', id), undefined)
  assert.equal(readingSession('', id), undefined)
  assert.equal(readingSession('learner', 'morning'), undefined)
  const first = readingSession('learner', id)
  assert.deepEqual(first, saved)
  assert.deepEqual(first.timer, { mode: 'paused', elapsed: 4685, notice: '' })
  clearReadingSession(id, first)
  assert.equal(readingSession('learner', id), undefined)

  const resumed = runTimer(first.timer, 65000)
  const next = { ...first, line: 0, en: false, parallel: false, shown: [0, 2] }
  rememberReading('learner', id, { ...next, timer: pauseTimer(resumed, 70500) })
  const second = readingSession('learner', id)
  assert.equal(second.line, 0)
  assert.deepEqual(second.shown, [0, 2])
  assert.equal(second.timer.elapsed, 10185)
  assert.deepEqual(pauseTimer(second.timer, 99000), second.timer)
  clearReadingSession(id, second)
  rememberReading('', id, saved)
  assert.equal(readingSession('', id), undefined)
})

test('exploring before or after a timed read leaves the timer inactive', () => {
  assert.deepEqual(pauseTimer(idleTimer, 2000), idleTimer)
  const done = { mode: 'done', elapsed: 23000, notice: 'Reading saved.' }
  assert.deepEqual(pauseTimer(done, 99999), done)
  assert.equal(runTimer(done, 100000).elapsed, 0)
  assert.equal(pauseTimer(runTimer(idleTimer, 0), 0).mode, 'paused')
})

// Exercise the same renderer and feedback handler used in practice and review.
const dialog = Object.assign(new EventTarget(), { querySelectorAll: () => [] })
const feedback = { scrollIntoView() {} }
globalThis.window = new EventTarget()
globalThis.document = Object.assign(new EventTarget(), {
  querySelector: (selector) => (selector === 'dialog' ? dialog : feedback),
})
const { shortExercise } = await import('../public/drills.js')
function check(id, answer) {
  let question, result
  feedback.innerHTML = ''
  shortExercise(
    'Reading',
    id,
    (html, { choose }) => {
      question = html
      const options = [...html.matchAll(/data-choice="([^"]+)"/g)].map((match) => match[1])
      assert.ok(options.includes(answer))
      choose(options.indexOf(answer))
    },
    (correct) => { result = correct },
    '',
  )
  return { question, result, review: feedback.innerHTML }
}

test('the gift question attributes the black pen to Ning and the red one to Yan in both outcomes', () => {
  for (const answer of ['红色', '黑色']) {
    const { question, review, result } = check('life-pens~2', answer)
    assert.match(question, /What color is Yan’s gift\?/)
    assert.match(question, /Ning<\/strong> <span[^>]*>黑色的，你呢？/)
    assert.match(question, /Yan<\/strong> <span[^>]*>我买的是红色的。/)
    assert.match(review, /Yan<\/strong> <span[^>]*>我买的是红色的。/)
    assert.match(review, /I bought a red one\./)
    assert.equal(result, answer === '红色')
  }
})

test('every named turn keeps its actual speaker, including consecutive messages from one person', () => {
  for (const { id, lines, questions } of readings.filter((p) => p.lines.some((l) => l.speaker))) {
    for (const [i, { answer, evidence }] of questions.entries()) {
      const { question, review } = check(i ? id + '~' + i : id, answer)
      const speakers = [...question.matchAll(/<strong>([^<]+)<\/strong>/g)].map((m) => m[1])
      assert.deepEqual(speakers, lines.map((line) => line.speaker))
      assert.ok(review.includes('<strong>' + lines[evidence].speaker + '</strong>'))
    }
  }
  const story = check('morning', '八点')
  assert.doesNotMatch(story.question + story.review, /reading-turn|undefined/)
})
