import { wordKey } from './levels.js'
import { comparePinyin } from './pinyin.js'

export const classSample = [
  'Hanzi,Pinyin,English,Example,Translation,Note',
  '大学,dàxué,university',
  '讲座,jiǎngzuò,lecture,我们去听讲座。,Let’s go to the lecture.,Campus life',
  '论文,lùnwén,"paper, thesis"',
].join('\n')

const maxBytes = 2 * 1024 * 1024
const maxRows = 1000
const maxColumns = 64
const tooLarge = 'Split your list into files of up to 2 MB and 1,000 words each.'
const tooWide = 'Keep the word list within the first 64 columns.'
const limits = { hanzi: 12, pinyin: 60, english: 100, example: 160, translation: 160, note: 800 }
const fields = Object.keys(limits)
const headings = {
  hanzi: [
    'hanzi',
    'word',
    'chinese',
    'chinesecharacters',
    'characters',
    'simplified',
    '汉字',
    '漢字',
    '中文',
    '词语',
    '生词',
  ],
  pinyin: ['pinyin', 'reading', 'pronunciation', '拼音', '读音'],
  english: [
    'english',
    'meaning',
    'englishmeaning',
    'definition',
    'gloss',
    '英文',
    '英语',
    '释义',
    '意思',
  ],
  example: ['example', 'examplesentence', 'sentence', '例句'],
  translation: [
    'translation',
    'englishtranslation',
    'exampletranslation',
    'sentencetranslation',
    '翻译',
    '译文',
  ],
  note: ['note', 'notes', 'classnotes', '备注', '笔记'],
}
const columnNames = new Map(fields.flatMap((key) => headings[key].map((label) => [label, key])))

// Detect only separators outside quotes. Spreadsheet clipboard rows often
// contain unquoted commas in their English columns.
function separator(text) {
  let quoted = false,
    first = '',
    content = false,
    tab = false
  for (const c of text) {
    if (c === '"') quoted = !quoted
    if (quoted) continue
    if (c === '\t') tab = true
    if (!first && (c === ',' || c === ';')) first = c
    if (c === '\n') {
      if (content && (tab || first)) return tab ? '\t' : first
      content = tab = false
      first = ''
    } else if (c !== ',' && c !== ';' && !/\s/.test(c)) content = true
  }
  return tab ? '\t' : first || ','
}

function parseRows(source) {
  if (source.length > maxBytes) throw Error(tooLarge)
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const delimiter = separator(text)
  const rows = []
  let cells = [],
    value = '',
    hasText = false,
    quoted = false,
    closed = false,
    line = 1,
    start = 1
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n'
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          value += '"'
          i++
        } else {
          quoted = false
          closed = true
        }
      } else {
        value += c
        if (c === '\n') line++
      }
    } else if (c === delimiter || c === '\n') {
      if (cells.length === maxColumns) throw Error(tooWide)
      cells.push(value.trim())
      value = ''
      hasText = false
      closed = false
      if (c === '\n') {
        if (cells.some(Boolean)) rows.push({ number: start, cells })
        if (rows.length > maxRows + 1) throw Error(tooLarge)
        start = ++line
        cells = []
      }
    } else if (closed) {
      if (!/\s/.test(c)) throw Error('Check the closing quote on line ' + line + '.')
    } else if (c === '"' && !hasText) {
      value = ''
      quoted = true
    } else {
      if (!hasText && !/\s/.test(c)) hasText = true
      value += c
    }
  }
  if (quoted) throw Error('Close the quoted field starting on line ' + start + '.')
  return rows
}

function columns(rows) {
  const header = rows[0]?.cells.map((label) =>
    columnNames.get(label.toLowerCase().replace(/[\s_-]/g, '')),
  )
  if (!header?.includes('hanzi')) return fields
  const named = header.filter(Boolean)
  // 汉字 and 中文 can themselves be the first vocabulary item.
  if (/\p{Script=Han}/u.test(rows[0].cells[0]) && !named.some((k) => k !== 'hanzi')) return fields
  if (new Set(named).size !== named.length) throw Error('Use each column heading only once.')
  rows.shift()
  return header
}

const clean = (text) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
function resolveSense(matches, word) {
  if (matches.length === 1) return matches[0]
  const reading = matches.filter((card) => word.pinyin && comparePinyin(word.pinyin, card.pinyin))
  const meaning = matches.filter(
    (card) =>
      word.english &&
      [card.english, ...card.english.split(/[,;]/)].some((s) => clean(s) === clean(word.english)),
  )
  if (meaning.length === 1 && (!reading.length || reading.includes(meaning[0]))) return meaning[0]
  if (reading.length === 1 && !meaning.length) return reading[0]
}

/**
 * @typedef {{hanzi:string,pinyin:string,english:string,example:string,translation:string,note:string}} ImportedWord
 * @param {string} source
 * @param {Array<{hanzi:string,pinyin:string,english:string,entryKey?:string,example?:string,translation?:string,note?:string}>} deck
 * @param {string[]} existing
 */
export function previewClassImport(source, deck, existing = []) {
  const rows = parseRows(source)
  const layout = columns(rows)
  if (rows.length > maxRows) throw Error(tooLarge)
  const byHanzi = new Map()
  for (const card of deck) {
    if (!byHanzi.has(card.hanzi)) byHanzi.set(card.hanzi, [])
    byHanzi.get(card.hanzi).push(card)
  }
  const folder = new Set(existing)
  const selected = new Set()
  /** @type {ImportedWord[]} */
  const additions = []
  const preview = rows.map(({ number, cells }) => {
    const word = /** @type {ImportedWord} */ (
      Object.fromEntries(fields.map((key) => [key, cells[layout.indexOf(key)] || '']))
    )
    const { hanzi, pinyin, english } = word
    const skip = (message, kind = 'error') => ({
      number,
      hanzi: hanzi.slice(0, 20),
      pinyin: '',
      english: '',
      kind,
      message,
    })
    if (!/^\p{Script=Han}{1,12}$/u.test(hanzi))
      return skip('Use 1–12 Chinese characters in the Hanzi column.')
    if (cells.slice(layout.length).some(Boolean))
      return skip('Extra columns. Put quotes around text containing commas.')
    const long = fields.find((key) => word[key].length > limits[key])
    if (long) return skip('Shorten ' + long + ' to ' + limits[long] + ' characters.')
    const matches = byHanzi.get(hanzi)
    const card = matches && resolveSense(matches, word)
    if (matches && !card)
      return skip(
        'Specify the reading or meaning. ' +
          matches.map((c) => c.pinyin + ' · ' + c.english).join(' / '),
      )
    const key = card ? wordKey(card) : hanzi
    if (folder.has(key)) return skip('Already in this folder.', 'duplicate')
    if (selected.has(key))
      return skip('Repeated in this list. Keeping the first entry.', 'duplicate')
    if (!card && (!pinyin || !english))
      return skip('Add pinyin and an English meaning for this new word.')
    selected.add(key)
    if (!card) {
      additions.push(word)
      return { number, hanzi, pinyin, english, kind: 'new', message: '' }
    }
    const differs = fields.filter(
      (k) => word[k] && (k === 'pinyin' ? !comparePinyin(word[k], card[k]) : word[k] !== card[k]),
    )
    const message = differs.length
      ? 'Keeping the current card. Ignoring imported ' +
        differs.map((k) => (k === 'english' ? 'English' : k)).join(', ') +
        '.'
      : ''
    return { number, hanzi, pinyin: card.pinyin, english: card.english, kind: 'known', message }
  })
  return { keys: [...selected], additions, rows: preview }
}

const invalidWorkbook = 'Could not read this workbook. Save it as an unprotected XLSX or UTF-8 CSV.'
const decoder = new TextDecoder('utf-8', { fatal: true })

// Read only the XML parts needed for the first sheet. Keep both the central
// directory and the actual expanded bytes bounded, even for a false size.
export function openWorkbookArchive(bytes) {
  if (bytes.length > maxBytes) throw Error(tooLarge)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const u16 = (i) => view.getUint16(i, true)
  const u32 = (i) => view.getUint32(i, true)
  let end = bytes.length - 22
  while (
    end >= 0 &&
    end >= bytes.length - 65557 &&
    (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)
  )
    end--
  if (end < 0 || end < bytes.length - 65557 || u32(end + 4) !== 0) throw Error(invalidWorkbook)
  const count = u16(end + 10),
    directory = u32(end + 16)
  if (count > 512 || directory + u32(end + 12) !== end) throw Error(invalidWorkbook)
  const entries = new Map()
  let offset = directory
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || u32(offset) !== 0x02014b50 || u16(offset + 8) & 1)
      throw Error(invalidWorkbook)
    const next = offset + 46 + u16(offset + 28)
    const name = decoder.decode(bytes.subarray(offset + 46, next))
    if (next > end || entries.has(name)) throw Error(invalidWorkbook)
    entries.set(name, offset)
    offset = next + u16(offset + 30) + u16(offset + 32)
  }
  if (offset !== end) throw Error(invalidWorkbook)
  let remaining = 6 * 1024 * 1024
  return async function read(name) {
    const at = entries.get(name)
    if (at == null) return ''
    const method = u16(at + 10),
      size = u32(at + 24),
      local = u32(at + 42)
    if (local + 30 > directory || u32(local) !== 0x04034b50 || u16(local + 8) !== method)
      throw Error(invalidWorkbook)
    const start = local + 30 + u16(local + 26) + u16(local + 28)
    const stop = start + u32(at + 20)
    if (stop > directory) throw Error(invalidWorkbook)
    if (size > remaining) throw Error(tooLarge)
    remaining -= size
    const content = bytes.subarray(start, stop)
    if (method === 0 && content.length === size) return decoder.decode(content)
    if (method !== 8) throw Error(invalidWorkbook)
    let transform
    try {
      transform = new DecompressionStream('deflate-raw')
    } catch {
      throw Error(
        'This browser cannot unpack Excel files. Save as UTF-8 CSV or paste the cells instead.',
      )
    }
    const reader = new Blob([content]).stream().pipeThrough(transform).getReader()
    const result = new Uint8Array(size)
    let used = 0
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      if (used + value.length > size) {
        await reader.cancel()
        throw Error(invalidWorkbook)
      }
      result.set(value, used)
      used += value.length
    }
    if (used !== size) throw Error(invalidWorkbook)
    return decoder.decode(result)
  }
}

const tags = (node, name) => node.getElementsByTagNameNS('*', name)
function xml(text) {
  if (!text || /<!DOCTYPE|<!ENTITY/i.test(text)) throw Error(invalidWorkbook)
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (tags(doc, 'parsererror').length) throw Error(invalidWorkbook)
  return doc
}

function richText(node) {
  return Array.from(tags(node, 't'))
    .filter((t) => t.parentNode.localName !== 'rPh')
    .map((t) => t.textContent)
    .join('')
}

// Respect tab order even when the workbook's author reordered the sheets.
async function firstSheet(read) {
  const book = await read('xl/workbook.xml')
  const rels = await read('xl/_rels/workbook.xml.rels')
  if (!book || !rels) return 'xl/worksheets/sheet1.xml'
  const first = tags(xml(book), 'sheet')[0]
  const id = first && Array.from(first.attributes).find((a) => a.localName === 'id')?.value
  const rel = Array.from(tags(xml(rels), 'Relationship')).find((r) => r.getAttribute('Id') === id)
  const path = rel?.getAttribute('Target')?.replace(/^\/?xl\//, '')
  if (
    !path ||
    !/^worksheets\/[^/]+\.xml$/.test(path) ||
    rel.getAttribute('TargetMode') === 'External'
  )
    throw Error(invalidWorkbook)
  return 'xl/' + path
}

async function worksheet(bytes) {
  const read = openWorkbookArchive(bytes)
  const sheet = xml(await read(await firstSheet(read)))
  const table = await read('xl/sharedStrings.xml')
  const strings = table ? Array.from(tags(xml(table), 'si'), richText) : []
  const rows = []
  let total = 0
  for (const row of tags(sheet, 'row')) {
    const cells = []
    for (const cell of tags(row, 'c')) {
      const type = cell.getAttribute('t')
      const raw = tags(cell, 'v')[0]?.textContent ?? ''
      if (tags(cell, 'f').length && !raw)
        throw Error('Paste formula results as values before importing.')
      const value =
        type === 'inlineStr'
          ? richText(cell)
          : type === 's'
            ? /^\d+$/.test(raw)
              ? strings[Number(raw)]
              : undefined
            : raw
      if (value == null || type === 'e')
        throw Error('Check cell ' + (cell.getAttribute('r') || 'values') + ' in the first sheet.')
      const ref = cell.getAttribute('r')
      const column = ref?.match(/^[A-Z]{1,3}(?=[1-9]\d*$)/)?.[0]
      if (ref && !column) throw Error(invalidWorkbook)
      const index = column
        ? Array.from(column).reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1
        : cells.length
      if (index >= maxColumns) {
        if (!value) continue
        throw Error(tooWide)
      }
      total += value.length + 1
      if (total > maxBytes) throw Error(tooLarge)
      cells[index] = /["\r\n\t,;]/.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value
    }
    if (cells.some(Boolean)) rows.push(cells.join('\t'))
    if (rows.length > maxRows + 1) throw Error(tooLarge)
  }
  if (!rows.length) throw Error('The first sheet is empty.')
  return rows.join('\n')
}

/** @param {File} file */
export async function readClassFile(file) {
  if (file.size > maxBytes) throw Error(tooLarge)
  if (!/\.(csv|tsv|xlsx|txt)$/i.test(file.name))
    throw Error('Choose an XLSX, CSV, TSV or plain text file.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (/\.xlsx$/i.test(file.name)) {
    try {
      return await worksheet(bytes)
    } catch (error) {
      if (error instanceof Error && error.name === 'Error') throw error
      throw Error(invalidWorkbook)
    }
  }
  try {
    const encoding =
      bytes[0] === 255 && bytes[1] === 254
        ? 'utf-16le'
        : bytes[0] === 254 && bytes[1] === 255
          ? 'utf-16be'
          : 'utf-8'
    const data = new TextDecoder(encoding, { fatal: true }).decode(bytes)
    if (data.includes('\0')) throw Error()
    if (!data.trim()) throw Error('This file is empty.')
    return data
  } catch (error) {
    if (error.name === 'Error' && error.message) throw error
    throw Error('Save the list as UTF-8 CSV or paste the cells instead.')
  }
}
