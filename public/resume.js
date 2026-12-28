import { pathReadings } from './path-catalog.js'
import { hasRecording, tones } from './audio.js'
import { practiceSentence, readingChecks } from './collection.js'
import { questions, skill as testSkill } from './exams.js'
import { grammarBank, grammarQuestions } from './grammar-bank.js'
import { catalog } from './glossary.js'
import { canWrite } from './ink.js'
import { patterns } from './lessons.js'
import { wordKey } from './levels.js'
import { pairs, tonePairs } from './material.js'
import { readings } from './readings.js'
import { deck, directionLabels, mistakeInfo, state } from './study.js'
import { usageItems } from './usage.js'
import { voiceQuestions, voiceSets } from './voices.js'

/** @typedef {'cards'|'exercise'} SessionKey */
/** @typedef {[string,string|number,string?]} Prompt */
/** @typedef {{title:string,plan:Prompt[],index:number,missed:number[],updated:number}} Round */
/** @typedef {Partial<Record<SessionKey,Round>>} Resume */

// Only app-owned titles, question references and modes may enter a checkpoint.
// Keep even large decks bounded by the picker’s full-deck limit.
const titles = new Set([
  'Flashcards',
  'Due reviews',
  'Confusing words',
  'Word usage',
  'Dictation',
  'Review mistakes',
  'Focused review',
  'Try again',
  'Single tones',
  'Tone pairs',
  'Sentence builder',
  'Reading check',
  'Grammar review',
  'Mixed grammar',
  'Missed recordings',
  testSkill,
  ...grammarBank.map((lesson) => lesson.title),
  ...voiceSets.map((set) => set.title),
])
const references = new Map([
  ['Listening', voiceQuestions],
  ['Grammar', grammarQuestions],
  [testSkill, questions],
  ['Reading', new Set([...readings.flatMap(readingChecks), ...pathReadings.keys()])],
  ['Tones', new Set(tones.flatMap((base) => [1, 2, 3, 4].map((n) => base + n)))],
  ['Tone pairs', new Set(Object.keys(tonePairs).filter(hasRecording))],
  [
    'Confusing words',
    new Set([...pairs.flatMap((pair) => [pair[0], pair[3]]), ...usageItems.map((item) => item.id)]),
  ],
])
const modes = ['choose', 'type', 'pinyin', 'meaning', 'english']
const builtIn = new Set(catalog.map(wordKey))
const personalWord = /^\p{Script=Han}{1,12}$/u
const clipId = /^saved-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const whole = (n) => Number.isSafeInteger(n) && n >= 0
const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
function validPrompt(item) {
  if (!Array.isArray(item)) return false
  const [kind, id, mode] = item
  if (kind === 'Sentences')
    return (
      item.length === 2 &&
      (whole(id) ? id < patterns.length : typeof id === 'string' && clipId.test(id))
    )
  if (typeof id !== 'string') return false
  if (item.length === 2) return references.get(kind)?.has(id) === true
  if (item.length !== 3 || typeof mode !== 'string' || (!builtIn.has(id) && !personalWord.test(id)))
    return false
  if (kind === 'Words')
    return Object.hasOwn(directionLabels, mode) && (mode !== 'listen' || hasRecording(id))
  if (!hasRecording(id)) return false
  if (kind === 'Writing') return mode === 'pen' && canWrite(id.split('~')[0])
  return kind === 'Dictation' && modes.includes(mode)
}

/** @returns {SessionKey} */
export function sessionKey(plan) {
  return plan.every(([kind]) => kind === 'Words') ? 'cards' : 'exercise'
}

const fields = ['title', 'plan', 'index', 'missed', 'updated']
function validRound(key, value) {
  if (!object(value) || !Object.keys(value).every((k) => fields.includes(k))) return false
  const { title, plan, index, missed, updated } = value
  return (
    titles.has(title) &&
    whole(updated) &&
    updated < 8.64e15 &&
    Array.isArray(plan) &&
    plan.length <= 5000 &&
    whole(index) &&
    index < plan.length &&
    Array.isArray(missed) &&
    missed.length <= index &&
    missed.every((i, n) => whole(i) && i < index && (!n || i > missed[n - 1])) &&
    plan.every(validPrompt) &&
    // A mixed exercise can become cards-only after a saved clip is deleted.
    (key === 'exercise' || (key === 'cards' && sessionKey(plan) === key))
  )
}
export function validResume(value) {
  return (
    value === undefined ||
    (object(value) && Object.entries(value).every(([key, round]) => validRound(key, round)))
  )
}

// Resolve implicit directions and dictation modes once. A pen prompt normally
// carries a full word object, including notes, which can be rebuilt from its ID.
export function newRound(items, title) {
  if (items.length < 2 || items.length > 5000) return
  const plan = items.map(([kind, id, context]) => {
    if (kind === 'Words') return [kind, id, context || 'read']
    if (kind === 'Writing' && context?.pen) return [kind, wordKey(context), 'pen']
    if (kind === 'Dictation') {
      const mode =
        context ||
        mistakeInfo(kind, id)?.answer ||
        state.log.findLast((r) => r.kind === kind && r.id === id)?.answer ||
        'choose'
      return [kind, id, mode]
    }
    return [kind, id]
  })
  const round = { title, plan, index: 0, missed: [], updated: Date.now() }
  if (validRound(sessionKey(plan), round)) return round
}

// Retain the scored prefix. Removed personal words and deleted sentence clips
// must never be presented or counted as additional attempts.
export function recoverRound(key) {
  const round = state.resume?.[key]
  if (!validRound(key, round)) return
  const words = new Map(deck().map((word) => [wordKey(word), word]))
  const available = ([kind, id]) => {
    if (kind === 'Sentences') return !!practiceSentence(id)
    if (kind === 'Words' || kind === 'Dictation' || kind === 'Writing') return words.has(id)
    return true
  }
  const remaining = round.plan.filter((item, i) => i < round.index || available(item))
  if (remaining.length === round.index) return
  const prompts = remaining.map((item) => {
    const [kind, id] = item
    if (kind !== 'Writing' || !words.has(id)) return item
    const word = words.get(id)
    return [kind, word.hanzi, { ...word, pen: true }]
  })
  const misses = round.missed
    .filter((i) => remaining[i][0] !== 'Writing' && available(remaining[i]))
    .map((i) => prompts[i])
  return { round: { ...round, plan: remaining }, prompts, misses }
}
