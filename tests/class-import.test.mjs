import assert from 'node:assert/strict'
import test from 'node:test'
import { deflateRawSync } from 'node:zlib'
import { catalog } from '../public/glossary.js'
import {
  classSample,
  openWorkbookArchive,
  previewClassImport,
  readClassFile,
} from '../public/class-import.js'

test('CSV sample handles BOM, CRLF, quoted commas and a reused deck word', () => {
  const result = previewClassImport('\uFEFF' + classSample.replaceAll('\n', '\r\n'), catalog)
  assert.deepEqual(result.keys, ['大学', '讲座', '论文'])
  assert.deepEqual(
    result.additions.map((w) => w.hanzi),
    ['讲座', '论文'],
  )
  assert.deepEqual(result.additions[0], {
    hanzi: '讲座',
    pinyin: 'jiǎngzuò',
    english: 'lecture',
    example: '我们去听讲座。',
    translation: 'Let’s go to the lecture.',
    note: 'Campus life',
  })
  assert.equal(result.additions[1].english, 'paper, thesis')
  assert.equal(result.rows[0].kind, 'known')
})

test('reordered Chinese headings and quoted clipboard cells preserve notes and line numbers', () => {
  const text =
    '\n备注\t英文\t汉字\t拼音\t翻译\t例句\n"See ""Unit 2""\nTuesday"\tpaper, thesis\t论文\tlùnwén\tI write.\t我写。\n\n大学'
  const { additions, rows } = previewClassImport(text, catalog)
  assert.deepEqual(additions, [
    {
      hanzi: '论文',
      pinyin: 'lùnwén',
      english: 'paper, thesis',
      example: '我写。',
      translation: 'I write.',
      note: 'See "Unit 2"\nTuesday',
    },
  ])
  assert.deepEqual(
    rows.map((row) => row.number),
    [3, 6],
  )
  assert.equal(rows[1].kind, 'error')
  assert.equal(
    previewClassImport('Hanzi;Pinyin;English\n讲座;jiǎngzuò;lecture', []).additions[0].english,
    'lecture',
  )
})

test('Hanzi-only lines reuse known cards and never overwrite personal fields', () => {
  const card = Object.freeze({
    hanzi: '讲座',
    pinyin: 'jiǎngzuò',
    english: 'lecture',
    note: 'Keep me',
  })
  const result = previewClassImport(
    '汉字\n大学\n讲座,jiǎngzuò,talk,,,Replace me\n论文\n大学\n老师',
    [card, ...catalog],
    ['老师'],
  )
  assert.deepEqual(result.keys, ['汉字', '大学', '讲座'])
  assert.deepEqual(result.additions, [])
  assert.deepEqual(
    result.rows.map((row) => row.kind),
    ['known', 'known', 'known', 'error', 'duplicate', 'duplicate'],
  )
  assert.match(result.rows[2].message, /English, note/)
  assert.equal(result.rows[2].english, 'lecture')
  assert.match(result.rows[5].message, /folder/)
})

test('first words that double as headings stay in the preview', () => {
  assert.deepEqual(previewClassImport('汉字,Hànzì,Chinese characters\n大学', catalog).keys, [
    '汉字',
    '大学',
  ])
  assert.deepEqual(previewClassImport('中文,zhōngwén,Chinese\n大学', []).keys, ['中文'])
  assert.deepEqual(previewClassImport('\t\t\nHanzi,Pinyin,English\n论文,lùnwén,thesis', []).keys, [
    '论文',
  ])
})

test('homographs retain distinct review keys and ambiguous matches need clarification', () => {
  const source =
    '花,huā,flower\n花\n只,zhi3,only\n只,zhi1\n过,guo5\n过,guo4\n点,dian3,o’clock\n点,diǎn,to order food or drinks\n只,zhī,only'
  const result = previewClassImport(source, catalog, ['只'])
  assert.deepEqual(result.keys, ['花~358', '只~only', '过~351', '过', '点', '点~336'])
  assert.deepEqual(result.additions, [])
  assert.equal(result.rows[1].kind, 'error')
  assert.match(result.rows[1].message, /flower/)
  assert.equal(result.rows[3].kind, 'duplicate')
  assert.equal(result.rows.at(-1).kind, 'error')
})

test('row-level validation keeps valid words and skips duplicates and overlong fields', () => {
  const valid = ['讲座', 'jiǎngzuò', 'lecture', '', '', '']
  const lines = [valid, valid, ['bad'], ['论文', 'lùnwén'], [...valid, 'extra']]
  for (const [index, limit] of [12, 60, 100, 160, 160, 800].entries()) {
    const row = [...valid]
    row[index] = '文'.repeat(limit + 1)
    lines.push(row)
  }
  const result = previewClassImport(lines.map((line) => line.join(',')).join('\n'), [])
  assert.deepEqual(result.keys, ['讲座'])
  assert.equal(result.additions.length, 1)
  assert.equal(result.rows[1].kind, 'duplicate')
  assert.ok(result.rows.slice(2).every((row) => row.kind === 'error'))
})

test('a broken file or list cannot be imported silently', async () => {
  assert.throws(() => previewClassImport('汉字,拼音,拼音', catalog), /heading/)
  assert.throws(() => previewClassImport('讲座,jiǎngzuò,"lecture', catalog), /quote/)
  assert.throws(() => previewClassImport('讲座,jiǎngzuò,"lecture"x', catalog), /quote/)
  assert.throws(() => previewClassImport('大学\n'.repeat(1001), catalog), /1,000/)
  assert.throws(() => previewClassImport(','.repeat(64), catalog), /64 columns/)
  await assert.rejects(readClassFile({ size: 2 ** 21 + 1 }), /2 MB/)
  await assert.rejects(readClassFile(new File(['text'], 'bad.xls')), /XLSX/)
  await assert.rejects(readClassFile(new File(['text'], 'bad.xlsx')), /workbook/)
  await assert.rejects(readClassFile(new File([Uint8Array.of(0xc0, 0xff)], 'bad.csv')), /UTF-8/)
})

test('Excel Unicode text files retain tone marks and Chinese characters', async () => {
  const text = '大学\tdàxué\tuniversity'
  const file = new File([Buffer.from('\uFEFF' + text, 'utf16le')], 'WORDS.TSV')
  assert.equal(await readClassFile(file), text)
})

// Small, in-memory ZIP fixtures avoid a filesystem, Excel or a test dependency.
function archive(text, method = 8, claim) {
  const name = Buffer.from('xl/worksheets/sheet1.xml')
  const data = Buffer.from(text)
  const packed = method === 8 ? deflateRawSync(data) : data
  const local = Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50)
  local.writeUInt16LE(method, 8)
  local.writeUInt32LE(packed.length, 18)
  local.writeUInt32LE(claim ?? data.length, 22)
  local.writeUInt16LE(name.length, 26)
  const dir = Buffer.alloc(46)
  dir.writeUInt32LE(0x02014b50)
  local.copy(dir, 6, 4, 30)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(1, 8)
  end.writeUInt16LE(1, 10)
  end.writeUInt32LE(dir.length + name.length, 12)
  end.writeUInt32LE(local.length + name.length + packed.length, 16)
  return Buffer.concat([local, name, packed, dir, name, end])
}

test('XLSX reads only selected ZIP parts and bounds both declared and inflated sizes', async () => {
  const name = 'xl/worksheets/sheet1.xml'
  const xml =
    '<worksheet><sheetData><row><c t="inlineStr"><is><t>大学</t></is></c></row></sheetData></worksheet>'
  for (const method of [0, 8]) {
    const read = openWorkbookArchive(archive(xml, method))
    assert.equal(await read('xl/sharedStrings.xml'), '')
    assert.equal(await read(name), xml)
  }
  await assert.rejects(openWorkbookArchive(archive(xml, 8, 7 * 2 ** 20))(name), /2 MB/)
  await assert.rejects(openWorkbookArchive(archive(xml.repeat(1000), 8, 10))(name), /workbook/)
  await assert.rejects(openWorkbookArchive(archive(xml, 8, 1500))(name), /workbook/)
  await assert.rejects(openWorkbookArchive(archive(xml, 3))(name), /workbook/)
  await assert.rejects(
    readClassFile(new File([archive('<!DOCTYPE worksheet><worksheet/>')], 'unsafe.xlsx')),
    /workbook/,
  )
})
