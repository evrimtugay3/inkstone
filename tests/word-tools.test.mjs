import assert from 'node:assert/strict'
import test from 'node:test'
import { catalog } from '../public/glossary.js'
import { words } from '../public/lessons.js'
import { convertPinyin, wordInfo } from '../public/word-tools.js'

test('every course card keeps its example, English translation and part of speech', () => {
  for (const w of words) {
    const info = wordInfo(w.hanzi, w.pinyin)
    assert.ok(info.pos.includes(w.pos), w.hanzi)
    const sample = info.examples.find((e) => e.hanzi === w.example)
    assert.equal(sample?.english, w.translation, w.hanzi)
    assert.match(sample.pinyin, /[a-z]/i, w.hanzi)
    if (w.examplePy) assert.equal(sample.pinyin, w.examplePy, w.hanzi)
    assert.deepEqual(wordInfo(w.traditional, w.pinyin), info, w.hanzi)
  }
  assert.deepEqual(wordInfo('學生', 'xué sheng'), wordInfo('学生', 'xue2sheng1'))
  assert.deepEqual(wordInfo('一起', 'yī qǐ'), wordInfo('一起'))
  assert.deepEqual(wordInfo('谁', 'shuí'), wordInfo('谁'))
})

test('a different reading never inherits unrelated examples or classifiers', () => {
  assert.equal(wordInfo('只', 'zhi1').pos, 'Measure word')
  assert.equal(wordInfo('只', 'zhǐ').pos, 'Adverb')
  assert.equal(wordInfo('过', 'guò').pos, 'Verb')
  assert.equal(wordInfo('過', 'guo5').pos, 'Particle')
  assert.equal(wordInfo('点').examples.length, 2)
  assert.equal(wordInfo('花', 'huā').examples.length, 2)
  for (const [word, py] of [
    ['长', 'zhǎng'],
    ['苹果', 'Píng guǒ'],
    ['行', 'háng'],
    ['得', 'děi'],
    ['好', 'hào'],
    ['xyz', ''],
  ]) {
    assert.deepEqual(wordInfo(word, py), {
      pos: '',
      counters: [],
      related: [],
      opposites: [],
      examples: [],
    })
  }
})

test('classifiers have readings, nearby words and opposites link both ways in the catalog', () => {
  assert.ok(wordInfo('书').counters.includes('本 běn'))
  assert.ok(wordInfo('车').counters.includes('辆 liàng'))
  assert.ok(wordInfo('茶').counters.includes('杯 bēi'))
  assert.ok(wordInfo('高兴').related.includes('开心'))
  assert.ok(wordInfo('快').opposites.includes('慢'))
  const entries = new Set(catalog.map((w) => w.hanzi))
  for (const { hanzi, pinyin } of catalog) {
    const info = wordInfo(hanzi, pinyin)
    assert.ok(info.pos, hanzi)
    for (const classifier of info.counters)
      assert.match(classifier, /^\p{Script=Han} \p{Letter}+$/u)
    for (const field of ['related', 'opposites']) {
      assert.ok(!info[field].includes(hanzi))
      for (const target of info[field]) {
        if (entries.has(target)) assert.ok(wordInfo(target)[field].includes(hanzi), hanzi + target)
      }
    }
  }
})

test('tone placement, case, neutral endings, ü spellings and non-pinyin text', () => {
  for (const [source, marked, numbered] of [
    ['Ni3 hao3, ma0?', 'Nǐ hǎo, ma?', 'Ni3 hao3, ma5?'],
    ['nu:3’er2 lv4cha2 NÜ3', 'nǚ’ér lǜchá NǙ', 'nü3’er2 lü4cha2 NÜ3'],
    ['lüe4 ou3 shui3 liu2 gui4', 'lüè ǒu shuǐ liú guì', 'lüe4 ou3 shui3 liu2 gui4'],
    ['xièxie 朋友，péngyou!', 'xièxie 朋友，péngyou!', 'xie4xie5 朋友，peng2you5!'],
    ['nǚ'.normalize('NFD'), 'nǚ', 'nü3'],
    ['jiārén kěnéng suīrán', 'jiārén kěnéng suīrán', 'jia1ren2 ke3neng2 sui1ran2'],
    ['xi1’an1, huar1', 'xī’ān, huār', 'xi1’an1, huar1'],
    ['2026 🚲\n', '2026 🚲\n', '2026 🚲\n'],
    ['', '', ''],
  ]) {
    assert.deepEqual(convertPinyin(source), { marked, numbered })
    assert.deepEqual(convertPinyin(marked), { marked, numbered })
    assert.deepEqual(convertPinyin(numbered), { marked, numbered })
  }
})

test('joined course and reader words round-trip with one tone per syllable', () => {
  for (const { hanzi, pinyin } of catalog) {
    const { numbered } = convertPinyin(pinyin)
    const erhua = hanzi.endsWith('儿') && pinyin.endsWith('r') && !pinyin.endsWith('ér')
    assert.equal(numbered.match(/[1-5]/g)?.length, hanzi.length - Number(erhua), pinyin)
    assert.equal(convertPinyin(numbered).marked, pinyin, numbered)
  }
})
