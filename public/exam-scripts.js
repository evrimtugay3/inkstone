import { formatFor, papers, paperNumber } from './exams.js'

// Keep the filenames and ids tied to the original item, even in a random test.
export const builtIns = new Map([
  ['h2-p4-q21-3', '/exam-voices/h2-p4-q21-3.mp3'],
  ['p8-q5-1', '/exam-voices/p8-q5-1.mp3'],
  ['p6-q2-1', '/exam-voices/p6-q2-1.mp3'],
  ['p2-q11-1', '/exam-voices/p2-q11-1.mp3'],
  ['p1-q1-1', '/exam-voices/p1-q1-1.mp3'],
  ['p4-q7-1', '/exam-voices/exam-tx06.mp3'],
  ['h2-p1-q17-3', '/exam-voices/exam-tx17.mp3'],
])
// In these dialogues the woman answers. In two others the final 他 refers to
// the person who opened the exchange. Keep that context in the casting sheet.
const womanReplies = new Set([
  '1-18',
  '1-20',
  '1-25',
  '2-20',
  '2-21',
  '2-24',
  '3-19',
  '3-20',
  '5-19',
  '5-25',
])
const manOpens = new Set(['4-16', '5-21'])
function roleFor(level, number, q, turn) {
  const conversation = level === 1 ? q.part === 2 : q.part === 1 || q.part === 2
  if (!conversation || turn > 1) return 'N'
  const key = number + '-' + (q.index + 1)
  const reverse = level === 2 && (womanReplies.has(key) || manOpens.has(key))
  return (turn === 0) === reverse ? 'B' : 'A'
}

// Stable edit marker, separate from the revision of an uploaded take.
function versionOf(value) {
  let v = 0
  for (const ch of value) v = (Math.imul(31, v) + ch.codePointAt(0)) >>> 0
  return v.toString(16).padStart(8, '0')
}
export const examPapers = papers
  .map((paper, index) => {
    const level = formatFor(index).level
    const number = paperNumber(index)
    const key = (level === 1 ? 'p' : 'h2-p') + number
    const items = paper.filter((q) => q.audio)
    const lines = items.flatMap((q) => {
      const context = q.prompt.split('\n')
      const py = q.py.split('\n')
      const en = q.english.split('\n')
      return context.map((hanzi, i) => {
        const id = q.id + '-' + (i + 1)
        const role = roleFor(level, number, q, i)
        return {
          id,
          question: q.id,
          paper: key,
          role,
          hanzi,
          pinyin: py[i],
          english: en[i],
          context,
          version: versionOf([q.id, i, role, ...context, py[i]].join('|')),
          builtIn: builtIns.has(id),
          tokens: q.audio[i],
        }
      })
    })
    return { key, level, number, items, lines }
  })
  .sort((a, b) => a.level - b.level || a.number - b.number)
export const allLines = examPapers.flatMap((p) => p.lines)
export const scripts = new Map()
for (const line of allLines) {
  if (!scripts.has(line.question)) scripts.set(line.question, [])
  scripts.get(line.question).push(line)
}

export const studioCatalog = () =>
  Object.fromEntries(allLines.map(({ tokens, question, ...entry }) => [entry.id, entry]))
