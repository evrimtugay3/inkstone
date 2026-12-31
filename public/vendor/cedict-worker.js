// Local lexical search over the unchanged MDBG release. See cedict-NOTICE.txt.
const marks = ['', '\u0304', '\u0301', '\u030c', '\u0300', '']
const han = /\p{Script=Han}/u
const rowPattern = /^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/$/
const secondary =
  /^(?:(?:old |archaic )?variant of |surname |used in |abbr\. for |also written |\(archaic\)|\(dialect\))/i

function marked(raw) {
  return raw
    .replaceAll('u:', 'ü')
    .replaceAll('U:', 'Ü')
    .replace(/([A-Za-züÜêÊ]+)([1-5])/gu, (_, syllable, tone) => {
      if (tone === '5') return syllable
      // Priority is a, e, the o of ou, then the last vowel (iu, ui).
      const lower = syllable.toLowerCase()
      let i = lower.search(/[aeê]/)
      if (i < 0) i = lower.indexOf('ou')
      if (i < 0) i = Math.max(...['o', 'i', 'u', 'ü'].map((vowel) => lower.lastIndexOf(vowel)))
      if (i < 0) i = lower.search(/[mn]/)
      if (i < 0) return syllable
      return (syllable.slice(0, i + 1) + marks[tone] + syllable.slice(i + 1)).normalize('NFC')
    })
}

function compact(raw) {
  return raw
    .toLowerCase()
    .replace(/u:|v/g, 'ü')
    .replace(/[\s'’·-]/g, '')
    .replaceAll('0', '5')
}

function plain(key) {
  return key
    .normalize('NFD')
    .replace(/[1-5\u0300\u0301\u0304\u030c]/g, '')
    .normalize('NFC')
}

function entry(row) {
  return {
    hanzi: row.h,
    traditional: row.t,
    pinyin: marked(row.p),
    english: row.d
      .replaceAll('/', '; ')
      .replace(/\[([^\]]*\d[^\]]*)\]/g, (_, crossRef) => '[' + marked(crossRef) + ']'),
  }
}

async function loadText() {
  const url = new URL('./cedict.txt.gz', import.meta.url)
  let bytes
  if (url.protocol === 'file:' && typeof process !== 'undefined') {
    const { readFile } = await import('node:fs/promises')
    bytes = await readFile(url)
  } else {
    const response = await fetch(url, { credentials: 'same-origin' })
    if (!response.ok) throw new Error('The dictionary download failed.')
    bytes = new Uint8Array(await response.arrayBuffer())
  }
  // Some servers apply Content-Encoding: gzip and the browser decodes automatically.
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Response(stream).text()
  }
  return new TextDecoder().decode(bytes)
}

async function load(preferred) {
  const source = await loadText()
  const count = Number(source.match(/^#! entries=(\d+)/m)?.[1])
  if (!source.startsWith('# CC-CEDICT') || !count) throw new Error('The dictionary is unavailable.')
  const priority = new Map(preferred.map(([word, reading]) => [word, compact(reading)]))
  const words = new Map()
  const longest = new Map()
  const rows = []
  const compounds = new Map()

  function index(key, row) {
    const group = words.get(key)
    if (group) group.push(row)
    else {
      words.set(key, [row])
      const first = key.codePointAt(0)
      longest.set(first, Math.max(longest.get(first) || 0, Array.from(key).length))
    }
  }

  for (const line of source.split(/\r?\n/)) {
    if (!line || line[0] === '#') continue
    const parts = rowPattern.exec(line)
    if (!parts) throw new Error('Invalid dictionary entry.')
    const [, t, h, p, d] = parts
    if (h.length > 1) {
      for (const char of h) compounds.set(char, (compounds.get(char) || 0) + 1)
    }
    const main = priority.get(h)
    const rank =
      (main ? (main === compact(marked(p)) ? 15 : 7) : 0) -
      (secondary.test(d) ? 16 : 0) -
      (/^[A-Z]/.test(p) ? 3 : 0)
    const row = { t, h, p, d, rank }
    rows.push(row)
    index(h, row)
    if (t !== h) index(t, row)
  }
  if (rows.length !== count) throw new Error('Incomplete dictionary download.')
  // Homophones are numerous. Characters occurring in many compounds are
  // generally more useful than rare characters with a short English gloss.
  for (const row of rows) {
    if (row.h.length === 1) row.rank += Math.min(11, Math.log2(1 + (compounds.get(row.h) || 0))) - 6
  }
  for (const group of words.values()) {
    if (group.length > 1) group.sort((a, b) => b.rank - a.rank)
  }
  return { rows, words, longest, priority }
}

// Recognize exact English senses such as "study" in "to learn; to study".
// Only a small subset of the dictionary containing the query reaches this step.
function glossScore(english, query, at) {
  if (english === query || english.startsWith(query + '/cl:')) return 197
  if (at > 0 && /[a-z0-9]/.test(english[at - 1])) {
    at = english.indexOf(' ' + query)
    if (at < 0) return 0
    at++
  }
  if (query.length > 1 || at === 0) {
    const senses = english.split(/[;/]/)
    for (let i = 0; i < senses.length; i++) {
      const sense = senses[i]
        .replace(/\([^()]*\)/g, '')
        .trim()
        .replace(/^to /, '')
        .replace(/[!.?]$/, '')
      if (sense === query) return i === 0 ? 190 : 176
      if (i === 0 && sense === query + ' language') return 186
    }
  }
  if (/[a-z0-9]/.test(english[at + query.length] || '')) return at === 0 ? 96 : 58
  return at === 0 ? 142 : 112
}

function byRelevance(a, b) {
  return b.score - a.score || a.row.d.length - b.row.d.length
}

function lookup(db, text, limit, separate = false) {
  const direct = db.words.get(text) || []
  if (!separate && direct.length >= limit) return direct.slice(0, limit).map(entry)
  const candidates = []
  if (han.test(text)) {
    for (const row of db.rows) {
      if (row.h === text || row.t === text) continue
      const prefix = row.h.startsWith(text) || row.t.startsWith(text)
      if (prefix || row.h.includes(text) || row.t.includes(text)) {
        candidates.push({ row, score: (prefix ? 120 : 80) + row.rank - row.h.length })
      }
    }
  } else {
    // The translator needs both lists before truncation. A short spelling
    // can easily have more than a page of homophones or English glosses.
    const englishMatches = []
    const readings = []
    // Build the additional indexes only when someone first searches Latin text.
    db.keys ??= db.rows.map(({ p }) => plain(compact(p)))
    db.glosses ??= db.rows.map(({ d }) => d.toLowerCase())
    const query = text
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/^to (?=[a-z])/, '')
    const tone = compact(query)
    const key = plain(tone)
    const numbers = /[1-5]/.test(tone)
    const toneMarks = numbers ? marked(tone) : tone
    const specifiesTone = tone !== key
    const syllableCount = query.split(/[\s'’-]+/).length
    for (let i = 0; i < db.rows.length; i++) {
      const row = db.rows[i]
      const syllables = db.keys[i]
      const english = db.glosses[i]
      let sound = 0
      if (key && syllables.startsWith(key)) {
        const exact = syllables === key
        if (!specifiesTone) sound = exact ? 184 : 86
        else {
          const reading = compact(numbers ? row.p : marked(row.p))
          if (reading === tone) sound = 230
          // Some syllabus readings keep a full tone where the dictionary
          // gives a neutral syllable (e.g. xuéshēng / xué sheng).
          else if (exact && db.priority.get(row.h) === toneMarks && row.p.includes('5')) sound = 218
          else if (reading.startsWith(tone)) sound = 120
        }
        if (exact && sound && syllableCount > 1) {
          sound += row.p.split(' ').length === syllableCount ? 25 : -25
        }
      }
      const at = english.indexOf(query)
      let meaning = at >= 0 ? glossScore(english, query, at) : 0
      // The first sense of 上海 is "Shanghai municipality ...". A complete
      // romanized place name is stronger evidence than a toneless homophone.
      if (
        meaning &&
        query.length >= 3 &&
        syllables === query &&
        /^[A-Z]/.test(row.p) &&
        (at === 0 || english[at - 1] === '/') &&
        !/[a-z]/.test(english[at + query.length] || '')
      )
        meaning = 210
      if (!sound && !meaning) continue
      const weight = row.rank - Math.min(row.h.length, 10)
      if (separate) {
        if (meaning && !specifiesTone)
          englishMatches.push({ row, score: meaning + weight, exact: meaning >= 176 })
        if (sound && syllables === key) readings.push({ row, score: sound + weight })
      } else candidates.push({ row, score: Math.max(sound, meaning) + weight })
    }
    if (separate) {
      const top = (list) =>
        list
          .sort(byRelevance)
          .slice(0, limit)
          .map(({ row }) => entry(row))
      const en = top(englishMatches)
      const zh = top(readings)
      return {
        en,
        zh,
        exactEnglish: !!englishMatches[0]?.exact,
        preferEnglish: !zh.length || (englishMatches[0]?.score ?? 0) >= readings[0].score,
      }
    }
  }
  candidates.sort(byRelevance)
  return direct.concat(candidates.slice(0, limit - direct.length).map((x) => x.row)).map(entry)
}

// Dynamic programming over Unicode code points. Favor complete words and common
// study terms while retaining all possible readings for each chosen span.
function segment(db, text) {
  const input = Array.from(text)
  const length = input.length
  const costs = new Uint32Array(length + 1)
  const next = new Uint32Array(length)
  for (let i = length - 1; i >= 0; i--) {
    const char = input[i]
    const chinese = han.test(char)
    costs[i] = costs[i + 1] + (chinese ? 32 : 0)
    next[i] = i + 1
    const max = Math.min(length, i + (db.longest.get(char.codePointAt(0)) || 0))
    let key = ''
    for (let j = i; j < max; j++) {
      key += input[j]
      // Leave Latin-only words, punctuation and numbers as supplied.
      if ((!chinese && !han.test(key)) || !db.words.has(key)) continue
      const group = db.words.get(key)
      const penalty = (j === i ? 15 : 11) - (db.priority.has(group[0].h) ? 2 : 0)
      const cost = costs[j + 1] + penalty
      if (cost <= costs[i]) {
        costs[i] = cost
        next[i] = j + 1
      }
    }
  }
  const result = []
  for (let i = 0; i < length;) {
    const j = next[i]
    const word = input.slice(i, j).join('')
    const rows = han.test(word) && db.words.get(word)
    if (rows) result.push({ text: word, entries: rows.map(entry) })
    else if (result.length && !result.at(-1).entries.length) result.at(-1).text += word
    else result.push({ text: word, entries: [] })
    i = j
  }
  return result
}

let ready
export async function run({ type, text, limit, preferred = [] }) {
  ready ??= load(preferred).catch((error) => {
    ready = undefined
    throw error
  })
  const db = await ready
  if (type === 'latin') return lookup(db, text, limit, true)
  if (type === 'lookup') return lookup(db, text, limit)
  return segment(db, text)
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = async ({ data }) => {
    try {
      self.postMessage({ id: data.id, result: await run(data) })
    } catch (error) {
      self.postMessage({ id: data.id, error: error.message || 'Dictionary lookup failed.' })
    }
  }
}
