import { grammar } from './material.js'
import { first } from './grammar-one.js'
import { second } from './grammar-two.js'

// A lesson block contains its ID and tip, a worked gap example, a correction,
// a context choice and an ordered sentence. A bracket groups replacement words
// in the order [answer/distractor] or [correction/error/distractor].
function readLevel(source) {
  return source
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((block) => {
      const [[id, tip], gap, correction, usage, order] = block
        .split(/\r?\n/)
        .map((line) => line.split('|'))
      return [id, { tip, gap, correction, usage, order }]
    })
}

const additions = new Map([...readLevel(first), ...readLevel(second)])
if (additions.size !== grammar.length) throw new Error('Incomplete grammar bank')

function marked(text) {
  const [range, options] = text.match(/\[([^\]]+)\]/u)
  const tokens = options.split('/')
  return {
    tokens,
    blank: text.replace(range, '___'),
    sentences: tokens.map((part) => text.replace(range, part)),
  }
}

export const grammarBank = grammar.map(
  ([id, title, pattern, note, zh, py, en, prompt, answer, other]) => {
    const level = id.startsWith('l2-') ? 2 : 1
    const { tip, gap, correction, usage, order } = additions.get(id)
    const [text, reading, meaning, gapTip] = gap
    const {
      tokens: [token, alternative],
      blank,
      sentences: [solution],
    } = marked(text)
    const [fix, wrong, another] = marked(correction[0]).sentences
    const tiles = order[1].split(' ')

    // Match questions retain their original IDs for saved reviews and daily plans.
    function item(type, prompt, zh, answer, other, explanation, tiles = [], solution = answer) {
      return {
        id: type === 'match' ? id : id + '~' + type,
        lesson: id,
        type,
        prompt,
        zh,
        answer,
        other,
        explanation,
        tiles,
        solution,
      }
    }

    const examples = [
      { zh, py, en },
      { zh: solution, py: reading, en: meaning },
    ]
    const items = [
      item('match', prompt, '', answer, other, note),
      item('gap', meaning, blank, token, alternative, gapTip, [], solution),
      item('correct', correction[1], wrong, fix, another, correction[2]),
      item('usage', usage[0], '', usage[1], usage[2], usage[3]),
      item('order', order[0], '', tiles.join(''), '', order[2], tiles),
    ]
    return { id, level, title, pattern, note, tip, examples, items }
  },
)

export const grammarById = new Map(grammarBank.map((lesson) => [lesson.id, lesson]))
export const grammarQuestions = new Map(
  grammarBank.flatMap((lesson) => lesson.items.map((q) => [q.id, q])),
)
