import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { dailyBooks, dailyWords } from '../public/daily-books.js'
import { words } from '../public/lessons.js'

test('the LIDA selection retains its approved credits and page illustrations', () => {
  const notice = readFileSync(new URL('../DAILY.md', import.meta.url), 'utf8')
  const ids = ['0018', '0019', '0020', '0021', '0023', '0024', '0025', '0026']
  assert.deepEqual(dailyBooks.map((b) => b.id.slice(6)).sort(), ids)
  assert.equal(dailyBooks.flatMap((b) => b.lines).length, 58)
  for (const { id, title, zhTitle, credit, lines } of dailyBooks) {
    const number = id.slice(6)
    assert.equal(credit.source, 'https://lidastories.net/uk/stories/zh/' + number + '/')
    assert.equal(credit.license, 'CC BY 4.0')
    for (const item of [
      title,
      zhTitle,
      credit.author,
      credit.translator,
      credit.illustrator,
      credit.source,
    ])
      assert.ok(item && notice.includes(item), title)
    for (const [i, [, , en, narration, image, alt]] of lines.entries()) {
      assert.match(en, /[a-z]/i)
      assert.match(alt, /[a-z]/i)
      assert.equal(narration, null)
      const page = String(i + 2).padStart(2, '0')
      assert.equal(image, '/daily/' + number + '-' + page + '.webp')
      const bytes = readFileSync(new URL('../public' + image, import.meta.url))
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
    }
  }
})

test('daily-life readings have accurate word boundaries, pronunciations and evidence', () => {
  const readings = new Map(words.map((w) => [w.hanzi, w.pinyin]))
  const used = new Set()
  for (const { hanzi, pinyin, english, traditional } of dailyWords) {
    assert.ok(pinyin && english && traditional, hanzi)
    assert.ok(!readings.has(hanzi), hanzi)
    readings.set(hanzi, pinyin)
  }
  // This reading uses adverbial 只. 个 is neutral after a number.
  readings.set('只', 'zhǐ')
  readings.set('个', 'ge')
  const compact = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
  for (const { id, lines, questions } of dailyBooks) {
    for (const [line, pinyin] of lines) {
      const tokens = line.split(' ')
      const py = tokens.map((word, i) => {
        if (/^\p{P}$/u.test(word)) return ''
        used.add(word)
        assert.ok(readings.has(word), line + ' ' + word)
        if (word === '一') return ['件', '个'].includes(tokens[i + 1]) ? 'yí' : 'yì'
        if (word === '不' && ['会', '怕'].includes(tokens[i + 1])) return 'bú'
        return readings.get(word)
      })
      assert.equal(compact(pinyin), compact(py.join('')), line)
    }
    assert.equal(questions.length, 3)
    assert.equal(new Set(questions.map((q) => q.evidence)).size, 3, id)
    for (const { question, answer, other, evidence } of questions) {
      assert.match(question, /\?$/)
      assert.match(answer, /^\p{Script=Han}+$/u)
      assert.match(other, /^\p{Script=Han}+$/u)
      assert.notEqual(answer, other)
      assert.ok(lines[evidence][0].replaceAll(' ', '').includes(answer), question)
    }
  }
  for (const { hanzi } of dailyWords) assert.ok(used.has(hanzi), hanzi)
})
