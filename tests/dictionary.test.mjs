import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { lookup, segment } from '../public/dictionary.js'

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

test('the bundled MDBG release retains its header, license and all records', async () => {
  const archive = await readFile(new URL('../public/vendor/cedict.txt.gz', import.meta.url))
  const notice = await readFile(new URL('../public/vendor/cedict-NOTICE.txt', import.meta.url), 'utf8')
  const source = gunzipSync(archive)
  assert.equal(digest(archive), 'a33399e4e1055e69b71a60f5ae73790ef05917230c5406e7e3edf232cf4a66cb')
  for (const file of [archive, source]) assert.ok(notice.includes(digest(file)))
  const lines = source.toString('utf8').split(/\r?\n/)
  assert.ok(lines.includes('#! license=https://creativecommons.org/licenses/by-sa/4.0/'))
  assert.ok(lines.includes('#! date=2026-12-12T23:31:50Z'))
  assert.equal(lines.filter((line) => line && !line.startsWith('#')).length, 125576)
})

test('empty and invalid requests return no results', async () => {
  assert.deepEqual(await lookup('  \n\t'), [])
  assert.deepEqual(await lookup('老师', 0), [])
  assert.deepEqual(await lookup('老师', -1), [])
  assert.deepEqual(await lookup('老师', NaN), [])
  assert.deepEqual(await segment(''), [])
})

test('concurrent requests share one local dictionary and return the same senses in both scripts', async () => {
  const [simplified, traditional, tokens] = await Promise.all([
    lookup('学习', 1),
    lookup('學習', 1),
    segment('學習'),
  ])
  assert.deepEqual(simplified, [
    { hanzi: '学习', traditional: '學習', pinyin: 'xué xí', english: 'to learn; to study' },
  ])
  assert.deepEqual(traditional, simplified)
  assert.deepEqual(tokens, [{ text: '學習', entries: simplified }])
})

test('proper nouns, idioms, mixed-script words and tone placement', async () => {
  for (const [word, reading] of [
    ['北京大学', 'Běi jīng Dà xué'],
    ['重慶', 'Chóng qìng'],
    ['安卡拉', 'Ān kǎ lā'],
    ['畫蛇添足', 'huà shé tiān zú'],
    ['阿Q正传', 'Ā Q Zhèng zhuàn'],
    ['燒水', 'shāo shuǐ'],
    ['欧洲', 'Ōu zhōu'],
    ['女儿', 'nǚ ér'],
    ['谢谢', 'xiè xie'],
    ['吗', 'ma'],
    ['苹果', 'píng guǒ'],
    ['大学', 'dà xué'],
  ])
    assert.equal((await lookup(word, 1))[0].pinyin, reading, word)
  assert.equal((await lookup('中国', 1))[0].english, 'China')
  assert.match((await lookup('照相机', 1))[0].english, /台\[tái\]/)
})

test('exact headwords and all polyphonic readings precede longer matches', async () => {
  const hits = await lookup('行', 4)
  assert.deepEqual(
    hits
      .slice(0, 3)
      .map((x) => x.pinyin)
      .sort(),
    ['háng', 'héng', 'xíng'],
  )
  assert.ok(hits.slice(0, 3).every((x) => x.hanzi === '行'))
  assert.ok(hits[3].hanzi.startsWith('行') && hits[3].hanzi.length > 1)
  assert.deepEqual((await segment('行'))[0].entries, hits.slice(0, 3))
  assert.equal((await lookup('行')).length, 20)
})

test('English gloss and pinyin searches prioritize common and tone-correct readings', async () => {
  for (const [query, word] of [
    ['  Teacher ', '老师'],
    ['BANK', '银行'],
    ['hello', '你好'],
    ['book', '书'],
    ['student', '学生'],
    ['apple', '苹果'],
    ['Chinese language', '中文'],
    ['China', '中国'],
    ['Ankara', '安卡拉'],
    ['laoshi', '老师'],
    ['lǎo shī', '老师'],
    ['Lao3shi1', '老师'],
    ['nǐhǎo', '你好'],
    ['ni3 hao3', '你好'],
    ['Běijīng', '北京'],
    ['yin2hang2', '银行'],
    ['nü3', '女'],
    ['nu:3', '女'],
    ['lv4', '绿'],
    ['xuéshēng', '学生'],
    ['xue2sheng5', '学生'],
  ])
    assert.equal((await lookup(query, 1))[0]?.hanzi, word, query)
  assert.equal((await lookup('háng', 1))[0].pinyin, 'háng')
  assert.equal((await lookup('xíng', 1))[0].pinyin, 'xíng')
  assert.deepEqual(await lookup('zzzzzqiunmatched'), [])
})

test('whole-sentence segmentation recognizes compounds and chooses readings within words', async () => {
  const boundaries = async (text) => (await segment(text)).map((part) => part.text)
  assert.deepEqual(await boundaries('我在北京大学学习汉语。'), [
    '我',
    '在',
    '北京大学',
    '学习',
    '汉语',
    '。',
  ])
  assert.deepEqual(await boundaries('研究生命起源'), ['研究', '生命', '起源'])
  assert.deepEqual(await boundaries('你也学中文吗？'), ['你', '也', '学', '中文', '吗', '？'])
  const sentence = await segment('銀行行長在銀行工作。')
  assert.deepEqual(
    sentence.map((x) => x.text),
    ['銀行', '行長', '在', '銀行', '工作', '。'],
  )
  assert.equal(sentence[0].entries[0].pinyin, 'yín háng')
  assert.equal(sentence[1].entries[0].pinyin, 'háng zhǎng')
})

test('spacing, punctuation, unknown Han, ASCII, emoji and combining characters survive losslessly', async () => {
  const unknown = '  123 👩‍🎓\t\u{323af} cafe\u0301...\r\n'
  const input = '你好' + unknown + '阿Q正传！'
  const tokens = await segment(input)
  assert.equal(tokens.map((token) => token.text).join(''), input)
  assert.equal(
    tokens
      .filter((token) => !token.entries.length)
      .map((token) => token.text)
      .join(''),
    unknown + '！',
  )
  assert.equal(tokens.find((token) => token.text === '阿Q正传').entries[0].traditional, '阿Q正傳')
})
