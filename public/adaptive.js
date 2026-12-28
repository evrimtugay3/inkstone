import { hasRecording, tones } from './audio.js'
import { recognition, recognitionTwo } from './chars.js'
import { grammarBank } from './grammar-bank.js'
import { levels, wordKey } from './levels.js'
import { patterns } from './lessons.js'
import { readings } from './readings.js'
import { voiceQuestions } from './voices.js'

// These are also the number of card slots in each five-minute block.
// If the learner has reached their new-word limit, skills fill the open slots.
const cardsPerBlock = { Balanced: 5, Listening: 3, Reading: 3, Grammar: 3, Vocabulary: 6 }
const sequences = {
  Listening: ['Listening', 'Dictation', 'Listening', 'Tones', 'Listening'],
  Reading: ['Reading', 'Sentences', 'Grammar', 'Reading', 'Listening'],
  Grammar: ['Grammar', 'Sentences', 'Grammar', 'Sentences', 'Grammar'],
  Vocabulary: ['Dictation', 'Writing', 'Dictation', 'Listening'],
}
const skills = ['Tones', 'Listening', 'Reading', 'Grammar', 'Sentences', 'Dictation']

// A handful of first attempts gives the planner a signal. Cap the sample per
// skill so a long dictation session doesn't overwhelm everything else.
export function focusSkills(log) {
  const samples = new Map()
  for (const { kind, right } of log.slice(-120).reverse()) {
    if (!skills.includes(kind)) continue
    const sample = samples.get(kind) || { kind, total: 0, misses: 0 }
    if (sample.total === 16) continue
    sample.total++
    if (!right) sample.misses++
    samples.set(kind, sample)
  }
  return [...samples.values()]
    .filter((row) => row.total >= 4 && row.misses / row.total > 0.2)
    .sort((a, b) => b.misses / (b.total + 2) - a.misses / (a.total + 2))
}

const tonesFor = { 学: 'xue2', 好: 'hao3', 是: 'shi4', 书: 'shu1', 水: 'shui3', 文: 'wen2' }
const allTones = tones.flatMap((tone) => [1, 2, 3, 4].map((n) => tone + n))
const speech = [...voiceQuestions.values()].map((item) => ({
  id: item.id,
  text: item.lines.map((line) => line[1]).join(''),
  seconds: item.seconds,
}))
const texts = readings.map((page) => ({
  ...page,
  tokens: page.lines.flatMap((line) => line.tokens),
  // Matches readingChecks in collection.js without importing its store.
  keys: page.questions.map((_, i) => (i ? page.id + '~' + i : page.id)),
}))

/** The caller supplies a snapshot so previews cannot change the active session. */
export function buildPlan(settings, date, deck, state, outstanding, dueCards, remainingNew) {
  const { level, minutes, focus } = settings
  const blocks = minutes / 5
  const all = deck.filter((w) => levels[wordKey(w)] === level)
  const budget = blocks * cardsPerBlock[focus]
  const byId = new Map(deck.map((w) => [wordKey(w), w]))
  const chosen = new Set()
  const plan = []
  for (const { id, direction } of dueCards) {
    if (plan.length >= budget) break
    if (!byId.has(id) || chosen.has(id) || (direction === 'listen' && !hasRecording(id))) continue
    chosen.add(id)
    plan.push(!direction || direction === 'read' ? ['Words', id] : ['Words', id, direction])
  }
  const hasReview = plan.length > 0
  const saved = new Set(state.saved)
  const fresh = all.filter((w) => !chosen.has(wordKey(w)) && !state.reviews['Words|' + wordKey(w)])
  fresh.sort((a, b) => Number(saved.has(wordKey(b))) - Number(saved.has(wordKey(a))))
  for (const w of fresh.slice(0, Math.min(remainingNew, budget - plan.length))) {
    chosen.add(wordKey(w))
    plan.push(['Words', wordKey(w)])
  }

  const cards = [...chosen].map((id) => byId.get(id))
  const offset = Math.floor(Date.parse(date) / 86400000)
  const rotate = (list) =>
    list.slice(offset % list.length).concat(list.slice(0, offset % list.length))
  const matches = (text) => cards.filter((w) => text.includes(w.hanzi)).length
  const missed = new Set(outstanding.map(([kind, id]) => kind + '|' + id))
  const recent = new Set(state.log.slice(-80).map(({ kind, id }) => kind + '|' + id))
  function rank(kind, id) {
    const key = kind + '|' + id
    if (missed.has(key)) return 1000
    if (recent.has(key)) return -100
    return state.reviews[key] ? 0 : 40
  }
  // Array.sort is stable. Rotation is the tiebreaker, so reopening the same
  // day doesn't change a draft even when there is no prior history.
  function ranked(kind, rows, score = () => 0) {
    return rows
      .map(({ id, ...item }) => ({ id, score: rank(kind, id) + score(item) }))
      .sort((a, b) => b.score - a.score)
      .map((item) => item.id)
  }
  const sentences = ranked(
    'Sentences',
    rotate(
      patterns.flatMap((p, id) =>
        (p.course === 'HSK 2') === (level === 2) ? [{ id, tokens: p.tokens }] : [],
      ),
    ),
    (item) => matches(item.tokens),
  )
  // Use one exercise per pattern. Bring back the precise mistake before
  // advancing to an unseen variation. Old bare lesson IDs still mean match.
  const grammarPool = grammarBank
    .filter((g) => g.level === level)
    .map(({ items }) => {
      const attempted = items.some((q) => state.reviews['Grammar|' + q.id])
      const choices = attempted ? rotate(items) : items
      return choices.slice().sort((a, b) => rank('Grammar', b.id) - rank('Grammar', a.id))[0]
    })
  const lessons = ranked('Grammar', rotate(grammarPool), (item) => matches(item.answer))
  const linked = cards.filter((w) => patterns[sentences[0]]?.tokens.includes(w.hanzi))
  const glyphs = (list) => list.flatMap((w) => [...w.hanzi])
  const script = level === 2 ? recognitionTwo : recognition
  const target = new Set(script)
  const sounds = [
    ...new Set([
      ...glyphs(cards)
        .map((c) => tonesFor[c])
        .filter(Boolean),
      ...rotate(allTones),
    ]),
  ]
  const dictation = [
    ...new Set(
      [...cards.filter((w) => levels[wordKey(w)] === level), ...rotate(all)]
        .map(wordKey)
        .filter(hasRecording),
    ),
  ]
  const listening = ranked('Listening', rotate(speech), (line) => {
    // Recordings carry no official HSK label. Start with short lines and
    // familiar characters, then move towards exchanges at the next level.
    const short = line.seconds <= 4 && line.text.length <= 10
    const comfortable = level === 1 ? short : line.seconds > 3 && line.seconds <= 12
    const unfamiliar = [...line.text].filter(
      (c) => /\p{Script=Han}/u.test(c) && !recognition.includes(c) && !target.has(c),
    ).length
    return matches(line.text) + (comfortable ? 4 : 0) - Math.min(3, unfamiliar)
  })

  // Serve one comprehension check per distinct text. Also allow independent
  // Library titles that this learner opened or has a question to retry in.
  const passages = rotate(texts).flatMap(({ id, course, tokens, keys, level: band }) => {
    if (course && course !== 'HSK ' + level) return []
    const retry = keys.some((key) => missed.has('Reading|' + key))
    const opened = state.shelf?.[id]
    if (!course && !opened && !retry) return []
    const options = rotate(keys).sort((a, b) => rank('Reading', b) - rank('Reading', a))
    const seen = keys.some((key) => recent.has('Reading|' + key))
    return [{ id: options[0], tokens, band, opened, seen }]
  })
  const reading = ranked('Reading', passages, (page) => {
    const starter = level === 1 && page.band === 'Starter'
    const resume = page.opened && !page.opened.finished
    return matches(page.tokens) + (starter ? 5 : 0) + (resume ? 3 : 0) - (page.seen ? 30 : 0)
  })
  const pools = {
    Tones: ranked(
      'Tones',
      sounds.map((id) => ({ id })),
    ),
    Sentences: sentences,
    Grammar: lessons,
    Writing: [
      ...new Set(
        [...glyphs(linked), ...glyphs(cards), ...rotate([...script])].filter((c) => target.has(c)),
      ),
    ],
    Dictation: ranked(
      'Dictation',
      dictation.map((id) => ({ id })),
    ),
    Listening: listening,
    Reading: reading,
  }

  // With a full review queue, practise producing the words just recalled.
  // New learners start with a short recording and a graded text.
  const balanced = hasReview
    ? ['Tones', 'Sentences', 'Writing', 'Listening', 'Reading', 'Grammar', 'Dictation']
    : ['Tones', 'Listening', 'Reading', 'Sentences', 'Grammar', 'Writing', 'Dictation']
  // Spread short sessions across the week. A successful set of three
  // exercises should leave room for other skills at the next visit.
  const history = state.log.slice(-24)
  const practiced = (kind) => history.filter((r) => r.kind === kind).length
  balanced.sort((a, b) => practiced(a) - practiced(b))
  const cycle = sequences[focus] || balanced
  const retry = (kind) => missed.has(kind + '|' + pools[kind][0])
  const weak = focusSkills(state.log).find(({ kind }) => cycle.includes(kind))?.kind
  const priority = [...new Set([...(weak ? [weak] : []), ...cycle.filter(retry)])]
  // Preserve a selected focus, even when an auxiliary skill needs work.
  const first =
    focus === 'Balanced'
      ? priority.concat(balanced.filter((kind) => !priority.includes(kind)))
      : [cycle[0], ...priority.filter((kind) => kind !== cycle[0]), ...cycle.slice(1)]
  // In a longer mixed session give one extra turn to the skill that needs
  // work, with other exercises in between so the next prompt is independent.
  if (focus === 'Balanced' && weak) first.splice(5, 0, weak)
  const repeat = weak ? [...cycle, weak] : cycle
  let step = 0
  while (plan.length < blocks * 8 && step < blocks * 8 * cycle.length) {
    const kind = step < first.length ? first[step] : repeat[(step - first.length) % repeat.length]
    step++
    const id = pools[kind].shift()
    if (id !== undefined) plan.push([kind, id])
  }
  return { date, index: 0, plan, score: 0, settings: { ...settings } }
}
