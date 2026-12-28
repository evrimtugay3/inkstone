import test from 'node:test'
import assert from 'node:assert/strict'
import { ankiCards, ankiFilename, ankiTsv, printSheets } from '../public/class-export.js'
import { words } from '../public/lessons.js'

const water = { hanzi: '水', pinyin: 'shuǐ', english: 'water', note: 'Private notes' }
const student = { hanzi: '学生', pinyin: 'xuéshēng', english: 'student' }

test('Anki Basic export is UTF-8, uses two fields, and omits private data', async () => {
  const cards = ankiCards([water, student])
  const data = new Blob([ankiTsv(cards)])
  assert.equal(
    await data.text(),
    [
      '#separator:Tab',
      '#html:false',
      '#notetype:Basic',
      '#columns:Front\tBack',
      '水\tshuǐ — water',
      '学生\txuéshēng — student',
      '',
    ].join('\n'),
  )
  assert.deepEqual(ankiCards([]), [])
})

test('homographs export on one card in folder order with every selected sense', () => {
  const [verb, particle] = words.filter((w) => w.hanzi === '过')
  assert.equal(ankiCards([verb])[0].back, verb.pinyin + ' — ' + verb.english)
  const cards = ankiCards([verb, water, particle, verb])
  assert.deepEqual(
    cards.map((c) => c.front),
    ['过', '水'],
  )
  assert.equal(
    cards[0].back,
    verb.pinyin + ' — ' + verb.english + ' / ' + particle.pinyin + ' — ' + particle.english,
  )
})

test('quotes, newlines and control characters cannot add notes, columns or headers', () => {
  const tsv = ankiTsv(
    ankiCards([
      { ...water, english: 'say "water"\t<literal>\r\n#html:true' },
      { hanzi: '#deck:Test', pinyin: ' \u200b=SUM(1,2)', english: 'test' },
      { ...student, pinyin: '\n@a', english: 'text\u2028next' },
    ]),
  )
  const lines = tsv.trimEnd().split('\n').slice(4)
  assert.deepEqual(lines, [
    '水\t"shuǐ — say ""water"" <literal> #html:true"',
    '"#deck:Test"\t\'=SUM(1,2) — test',
    "学生\t'@a — text next",
  ])
})

test('TSV file names keep Unicode and remove unsafe path components', () => {
  assert.equal(ankiFilename('  学生 / week 1...  '), 'Inkstone-学生-week-1.tsv')
  assert.equal(ankiFilename('../\\:"|?*'), 'Inkstone-Vocabulary.tsv')
  assert.ok(ankiFilename('汉'.repeat(500)).length < 80)
})

test('vocabulary pages retain order, every word sense and all original fields', () => {
  const pages = printSheets(words, false)
  assert.ok(pages.length > 1)
  assert.deepEqual(
    pages.flat().map((row) => row.word),
    words,
  )
  pages.flat().forEach((row, index) => assert.equal(row.index, index))
  assert.deepEqual(printSheets([], false), [])
})

test('worksheets keep short words intact and split oversized words on character boundaries', () => {
  const long = { ...student, hanzi: '𠮷学生大学生大学生大学生' }
  const selected = [...Array(15).fill(student), long, water]
  const pages = printSheets(selected, true)
  const rows = pages.flat()
  assert.ok(pages.every((page) => page.length))
  assert.equal(rows.filter((row) => row.word === student).length, 15)
  assert.ok(rows.filter((row) => row.word === long).length > 1)
  assert.deepEqual(
    rows.flatMap((row) => row.letters),
    selected.flatMap((word) => Array.from(word.hanzi)),
  )
  assert.equal(rows.at(-1).index, selected.length - 1)
  assert.deepEqual(printSheets([], true), [])
})

test('long class and unit names reserve print space on both layouts', () => {
  const selected = Array(72).fill(water)
  for (const writing of [true, false]) {
    const pages = printSheets(selected, writing, '学'.repeat(90), 'W'.repeat(230))
    assert.ok(pages.length > printSheets(selected, writing).length)
    assert.equal(pages.flat().length, selected.length)
  }
})
