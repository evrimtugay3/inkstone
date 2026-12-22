import { editions } from './editions.js'
import { voiceSets } from './listening-sets.js'
export { voiceSets }

// Match only complete utterances. Never turn an arbitrary string into a media URL.
const key = (text) => text.normalize('NFC').replace(/[\s\p{P}]/gu, '')
const sentences = new Map()
const recordings = new Set()
function include(text, audio) {
  const normalized = key(text)
  recordings.add(audio)
  if (normalized && !sentences.has(normalized)) sentences.set(normalized, audio)
}
for (const set of voiceSets)
  for (const item of set.items) {
    recordings.add(item.audio)
    for (const [audio, text] of item.lines) include(text, audio)
  }
for (const book of editions)
  for (const [text, , , audio] of book.lines) if (audio) include(text, audio)

export const voiceQuestions = new Map(
  voiceSets.flatMap((set) => set.items.map((item) => /** @type {const} */ ([item.id, item]))),
)

export function sentenceFile(text) {
  return typeof text === 'string' ? sentences.get(key(text)) : undefined
}
export function isListeningClip(path) {
  return recordings.has(path)
}
