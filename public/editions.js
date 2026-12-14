import { cultureBooks, cultureWords } from './culture-books.js'
import { dailyBooks, dailyWords } from './daily-books.js'
import { worldBooks, worldWords } from './world-books.js'
export const editions = [...worldBooks, ...dailyBooks, ...cultureBooks]
export const extraVocabulary = [...cultureWords, ...dailyWords, ...worldWords]

// The classifier 只 (zhī) and the adverb 只 (zhǐ) need different recordings.
export function onlyAdverb(tokens, i) {
  return (
    tokens[i] === '只' && tokens.length > 1 && !/^[一二三四五六七八九十两几这那]$/u.test(tokens[i - 1])
  )
}
