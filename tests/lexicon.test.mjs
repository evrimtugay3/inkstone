import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {headwords, lexicon} from '../public/lexicon.js'
import {legacy, levels, nextWords,wordKey} from '../public/levels.js'
import {words, patterns} from '../public/lessons.js'

const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const byHanzi = new Map(words.map(word => [wordKey(word), word]))

test('the 300 current entries match the 2025 syllabus in order and reading', () => {
  // SHA-256 of the UTF-8 JSON array of [headword, first reading] pairs
  // transcribed from pp. 77–84, omitting numerical homograph markers.
  assert.equal(digest(headwords), '30f30f951d7f9894c64dd3ff6bcb71ea80b31a3213842feb228af8768b602502')
  assert.equal(headwords.length, 300)
  assert.equal(lexicon.length, 300)
  assert.deepEqual(words.filter(word => levels[wordKey(word)] === 1), lexicon)
  for (const [hanzi, reading] of headwords) {
    assert.equal(levels[hanzi], 1, hanzi)
    assert.equal(byHanzi.get(hanzi)?.pinyin, reading, hanzi)
  }
})

test('the 2015 HSK 1 list resolves independently of current level tags', () => {
  // First 150 headwords in the 2015 workbook, removing the POS note from 喂.
  assert.equal(digest(legacy), '58dc5508fc4b07e63364255e37d359ff41780309827241cd569199122702048a')
  assert.equal(new Set(legacy).size, 150)
  assert.ok(legacy.every(hanzi => byHanzi.has(hanzi)))
  assert.deepEqual(legacy.filter(hanzi => levels[hanzi] !== 1), ['北京', '后面', '前面', '小姐'])
  assert.deepEqual(words.filter(word => levels[wordKey(word)] === 2), nextWords)
  assert.equal(levels['杯'], undefined)
  assert.equal(levels['杯子'], 1)
})

test('each card has a unique review key and a worked example', () => {
  assert.equal(byHanzi.size, words.length)
  assert.equal(patterns.filter(p=>p.course!=='HSK 2').length, 20)
  for (const word of words) {
    const {hanzi, traditional, example} = word
    assert.match(hanzi, /^\p{Script=Han}+$/u)
    assert.match(traditional, /^\p{Script=Han}+$/u)
    assert.ok(example.includes(hanzi), hanzi)
    for (const key of ['pinyin', 'english', 'translation', 'topic', 'pos']) {
      assert.ok(word[key]?.trim(), hanzi + ' ' + key)
    }
    assert.equal(typeof word.usage, 'string')
  }
  assert.equal(byHanzi.get('只').traditional, '隻')
  assert.equal(byHanzi.get('面条儿').traditional, '麵條兒')
  assert.equal(byHanzi.get('前面').traditional, '前面')
})
