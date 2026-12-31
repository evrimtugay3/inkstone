import { courseWordKey } from './course-words.js'
import { lessons, lessonLabel } from './sin107.js'
import { units, characterIndex } from './sin123.js'
import { bookTitle, unitLabel } from './textbook.js'

/** @param {import('./sin107.js').Chapter} lesson */
export const syntaxKeys = (lesson) => lesson.words.map(([h, p, e]) => courseWordKey(h, p, e))
export function writingKey(h) {
  const [pinyin, meaning] = characterIndex[h]
  return courseWordKey(h, pinyin, meaning)
}

// Resolve old, auto-generated lists on read. Do not mutate the synced state,
// replace a hand-picked vocabulary list or move the learner's SRS history.
const originals = new Map([
  ...lessons.map(
    (l) =>
      /** @type {[string,string[]]} */ ([
        'SIN 107/HSK Standard Course ' + l.level + '/' + lessonLabel(l.key),
        syntaxKeys(l),
      ]),
  ),
  ...units.map(
    (u) =>
      /** @type {[string,string[]]} */ ([
        'SIN 123/' + bookTitle + '/' + unitLabel(u.id),
        [...u.chars].map(writingKey),
      ]),
  ),
])
/** @param {Record<string,import('./classes.js').ClassFolder>} folders */
export function courseFolders(folders) {
  let result = folders
  for (const [id, f] of Object.entries(folders)) {
    const keys = originals.get(f.course + '/' + f.book + '/' + f.unit)
    if (!keys || keys.length !== f.words.length || !keys.some((k) => k.includes('~'))) continue
    if (!keys.every((k, i) => k.split('~')[0] === f.words[i])) continue
    if (result === folders) result = { ...folders }
    result[id] = { ...f, words: keys.slice() }
  }
  return result
}
