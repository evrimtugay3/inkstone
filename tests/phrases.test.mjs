import test from 'node:test'
import assert from 'node:assert/strict'
import { words, patterns } from '../public/lessons.js'
import { grammar } from '../public/material.js'
import { readings } from '../public/readings.js'
import { translatePhrase, grammarNotes } from '../public/phrases.js'

const textOnly = (s) => s.replace(/[\p{P}\s]/gu, '')
const zh = (s) => translatePhrase(s, 'zh')
const en = (s) => translatePhrase(s, 'en')

test('all course examples, correct grammar answers and story lines have tappable words and pinyin', () => {
  const examples = [
    ...words.map(({ example, translation }) => [example, translation]),
    ...patterns.map(({ tokens, end, en }) => [tokens.join('') + end, en]),
    ...grammar.flatMap((g) => [
      [g[4], g[6]],
      [g[8], g[7]],
    ]),
    ...readings.flatMap((story) => story.lines.map(({ tokens, en }) => [tokens.join(''), en])),
    ['我在家喝茶。', 'I drink tea at home.'],
    ['你是不是学生？', 'Are you a student or not?'],
  ]
  for (const [chinese, english] of examples) {
    const result = zh(chinese)
    assert.equal(result?.source, 'Example', chinese)
    assert.equal(result.tokens.join(''), textOnly(chinese), chinese)
    assert.ok(
      result.tokens.every((t) => t && !/[\p{P}\s]/u.test(t)),
      chinese,
    )
    assert.match(result.pinyin, /\p{Script=Latin}/u, chinese)
    assert.doesNotMatch(result.pinyin, /undefined|\p{Script=Han}/u, chinese)
    assert.ok(result.english.length, chinese)
    // Different examples may legitimately share the same English wording.
    assert.ok(en(english), english)
  }
})

test('full-phrase lookup handles casing, punctuation, contractions, and spelling variants', () => {
  for (const phrase of [
    "I'd like a cup of tea.",
    'I’d   like a cup of tea!',
    'I would like a cup of tea',
    'I WANT TO DRINK A CUP OF TEA',
  ]) {
    const match = en(phrase)
    assert.equal(match.hanzi, '我想喝一杯茶。')
    assert.equal(match.english, "I'd like a cup of tea.")
    assert.equal(match.pinyin, 'Wǒ xiǎng hē yì bēi chá.')
    assert.equal(match.source, 'Pattern')
    assert.deepEqual(match.tokens, ['我', '想', '喝', '一', '杯', '茶'])
    assert.ok(match.note && match.structure)
  }
  assert.deepEqual(zh('  我 想喝 一杯 茶！ '), zh('我想喝一杯茶。'))
  for (const phrase of [
    'Do you study Chinese too?',
    'Do you also study Chinese?',
    'Do you also learn Chinese?',
    'Do you study Chinese as well?',
  ]) {
    assert.equal(en(phrase)?.hanzi, '你也学中文吗？')
  }
  assert.equal(zh('你也学中文吗?')?.english, 'Do you study Chinese too?')
  assert.equal(en('What’s your name?')?.hanzi, '你叫什么名字？')
  assert.equal(en('I don’t drink tea.')?.hanzi, '我不喝茶。')
  assert.equal(en('Thank you!')?.hanzi, '谢谢！')
  assert.equal(en('How are you?')?.hanzi, '你好吗？')
})

test('bounded frames inflect verbs, preserve questions, and keep locations before actions', () => {
  for (const [input, chinese] of [
    ['She drinks coffee at home.', '她在家喝咖啡。'],
    ['He studies Chinese at school.', '他在学校学中文。'],
    ['Would you like a cup of tea?', '你想喝一杯茶吗？'],
    ['Do you also want to learn Chinese?', '你也想学中文吗？'],
    ['They all like coffee.', '他们都喜欢咖啡。'],
    ['He doesn’t have a cat.', '他没有猫。'],
    ['She is drinking tea.', '她正在喝茶。'],
    ['Can you write Chinese characters?', '你会写汉字吗？'],
    ['We would like two glasses of water.', '我们想喝两杯水。'],
    ['Are you also learning Chinese?', '你也在学中文吗？'],
    ['I am a Sinology student.', '我是汉学专业的学生。'],
    ['I study Chinese at Ankara University.', '我在安卡拉大学学中文。'],
  ]) {
    assert.equal(en(input)?.hanzi, chinese, input)
    assert.equal(zh(chinese)?.tokens.join(''), textOnly(chinese))
  }
  assert.equal(zh('她在家喝咖啡。').english, 'She drinks coffee at home.')
  assert.equal(zh('他没有猫。').english, 'He does not have a cat.')
  assert.equal(zh('她不是老师。').pinyin, 'Tā bú shì lǎoshī.')
  assert.equal(zh('你是不是学生？').pinyin, 'Nǐ shì bu shì xuéshēng?')
  const copy = zh('我喝茶。')
  copy.tokens.length = 0
  assert.equal(zh('我喝茶。').tokens.join(''), '我喝茶')
})

test('unvetted combinations and partial matches have no translation', () => {
  for (const input of [
    '',
    null,
    '\n',
    '茶我喝',
    '你吗喝茶',
    '我喝书',
    '我不有车',
    '我喜欢喝茶，也喜欢跳舞。',
    '你也学中文吗？ Some more',
    '今天天气很好但是我想去海边。',
  ])
    assert.equal(zh(input), null, input)
  for (const input of [
    'I drink a book.',
    'She drink tea.',
    'I would like a cup of mystery tea.',
    'I drink tea while I drive.',
    'Could you translate this?',
  ])
    assert.equal(en(input), null, input)
  assert.equal(translatePhrase('I drink tea.', 'other'), null)
})

test('grammar help remains available for unfamiliar sentences and distinguishes nearby constructions', () => {
  const tags = (s) =>
    grammarNotes(s)
      .map((entry) => {
        assert.ok(entry.note.length > 15)
        return entry.pattern
      })
      .join(' ')
  const unfamiliar = '你也喜欢喝珍珠奶茶吗？'
  assert.equal(zh(unfamiliar), null)
  assert.match(tags(unfamiliar), /也/)
  assert.match(tags(unfamiliar), /吗/)
  assert.match(tags('你 也 学 中文 吗？'), /也/)
  assert.match(tags('我想喝一杯茶。'), /想/)
  assert.match(tags("I'd like a cup of tea."), /杯/)
  assert.match(tags('他们正在看书呢。'), /正在/)
  assert.doesNotMatch(tags('他们在看书呢。'), /Topic/)
  assert.match(tags('我们在图书馆看书。'), /place \+ verb/)
  assert.match(tags('你是不是学生？'), /不/)
  assert.doesNotMatch(tags('你是不是学生？'), /吗/)
  assert.match(tags('我没有书。'), /有/)
  assert.match(tags('我没喝咖啡。'), /没/)
  assert.match(tags('你喜欢茶还是咖啡？'), /还是/)
  assert.match(tags('我有点儿累。'), /有点儿/)
  assert.doesNotMatch(tags('我有点儿累。'), /Owner/)
  for (const text of [
    '现在',
    '再见',
    '理想',
    '了解',
    '开会',
    '会议',
    '学生会',
    '可能',
    '不客气',
    '对不起',
    '世界和平',
    '也许',
    '有趣',
    '了不起',
    '',
  ])
    assert.deepEqual(grammarNotes(text), [], text)
})
