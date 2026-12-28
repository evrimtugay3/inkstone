// Keep one physical line per note and no control characters in either field.
function plain(value) {
  return String(value ?? '')
    .replace(/[\s\p{Cc}\p{Cf}]+/gu, ' ')
    .trim()
}

export const dictionaryCredit = 'CC-CEDICT contributors via MDBG · CC BY-SA 4.0 · cc-cedict.org'

export function ankiCards(words) {
  // Anki matches duplicates on the front. Preserve all readings and senses
  // in folder order, including homographs with the same pronunciation.
  const cards = new Map()
  for (const word of words) {
    const front = plain(word.hanzi)
    const answer = [plain(word.pinyin), plain(word.english)].filter(Boolean).join(' — ')
    if (!front || !answer) continue
    if (!cards.has(front)) cards.set(front, new Set())
    const credit = word.topic === 'Dictionary' ? ' (' + dictionaryCredit + ')' : ''
    cards.get(front).add(answer + credit)
  }
  return Array.from(cards, ([front, answers]) => ({ front, back: [...answers].join(' / ') }))
}

function field(text) {
  // Protect formula-like fields if opened in a spreadsheet. Quoting a leading
  // hash prevents imported text from becoming an Anki file directive.
  if (/^[=+@＝＋＠－-]/u.test(text)) text = "'" + text
  return text.startsWith('#') || text.includes('"') ? '"' + text.replaceAll('"', '""') + '"' : text
}

export function ankiTsv(cards) {
  const headers = ['#separator:Tab', '#html:false', '#notetype:Basic', '#columns:Front\tBack']
  const rows = cards.map(({ front, back }) => field(front) + '\t' + field(back))
  return [...headers, ...rows, ''].join('\n')
}

export function ankiFilename(title) {
  const stem = Array.from(plain(title).replace(/[^\p{L}\p{N}\p{M}]+/gu, '-'))
    .slice(0, 60)
    .join('')
  return 'Inkstone-' + (stem.replace(/^-+|-+$/g, '') || 'Vocabulary') + '.tsv'
}

// Estimate line lengths in Latin characters, counting wide glyphs twice.
// The preview and printout share these breaks on portrait A4 and Letter.
const width = (text) => text.replace(/[MW]|[^\u0000-\u024f\u1e00-\u1eff]/gu, 'xx').length
export function printSheets(words, worksheet, title = '', subtitle = '') {
  const pages = []
  let remaining = 0
  // Reserve extra space for a long course name, book or unit on every page.
  const heading = 7 * Math.floor(width(title) / 45) + 5 * Math.floor(width(subtitle) / 80)
  const capacity = Math.max(100, 207 - heading)
  for (const [index, word] of words.entries()) {
    const chars = Array.from(word.hanzi)
    const reading = width(word.pinyin)
    const meaning = width(word.english)
    const labelHeight = 8 + 5 * Math.floor((2 * chars.length + reading + meaning) / 72)
    const perSheet = worksheet
      ? Math.max(1, Math.floor((capacity - labelHeight) / 17.5))
      : chars.length
    for (let offset = 0; offset < chars.length; offset += perSheet) {
      const letters = chars.slice(offset, offset + perSheet)
      const height = worksheet
        ? labelHeight + letters.length * 17.5
        : 6 +
          5 *
            Math.max(Math.ceil(chars.length / 6), Math.ceil(reading / 19), Math.ceil(meaning / 35))
      if (remaining < height) {
        pages.push([])
        remaining = capacity
      }
      pages.at(-1).push({ word, index, letters })
      remaining -= height
    }
  }
  return pages
}
