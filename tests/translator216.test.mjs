import test from 'node:test'
import assert from 'node:assert/strict'
import { lookup } from '../public/dictionary.js'
import { wordKey } from '../public/levels.js'
import { phraseWordKeys, translatePhrase } from '../public/phrases.js'
import { lessons } from '../public/sin107.js'
import { interpret, remember } from '../public/translate-tools.js'

const letters = (s) => s.toLowerCase().replace(/[^\p{L}]/gu, '')
const examples = lessons.flatMap(({ items, id, level }) =>
  items.map(([cue, english, answer, , , note]) => ({
    hanzi: cue.replace('□', answer),
    english,
    note,
    id,
    level,
  })),
)

test('the first result and direction agree for English, pinyin and ambiguous names', async () => {
  for (const [input, expected] of [
    ['taxi', '出租车'],
    ['Shanghai', '上海'],
    ['Beijing', '北京'],
    ['you', '你'],
    ['he', '他'],
  ]) {
    assert.equal((await lookup(input, 1))[0].hanzi, expected, input)
    for (const source of ['auto', 'en']) {
      const result = await interpret('  ' + input.toUpperCase() + '!  ', source)
      assert.equal(result.source, 'en', input)
      assert.equal(result.matches[0].hanzi, expected, input)
      assert.equal(result.alternate, 'zh', input)
    }
    const sounds = await interpret(input, 'zh')
    assert.equal(sounds.source, 'zh', input)
    assert.equal(sounds.alternate, 'en', input)
    assert.ok(sounds.matches.length, input)
    assert.ok(
      sounds.matches.every(
        ({ pinyin }) => letters(pinyin.normalize('NFD')) === input.toLowerCase(),
      ),
      input,
    )
  }
  for (const [input, hanzi] of [
    ['ta4 xi2', '踏袭'],
    ['shànghǎi', '上海'],
    ['shang1hai4', '伤害'],
    ['nǐ hǎo', '你好'],
    ['nu:3', '女'],
    ['laoshi', '老师'],
    ['guo5', '过'],
  ]) {
    const result = await interpret(input)
    assert.equal(result.source, 'zh', input)
    assert.equal(result.matches[0].hanzi, hanzi, input)
  }
  assert.equal((await interpret('shànghǎi', 'en')).matches.length, 0)
  assert.equal((await interpret('我想喝茶。', 'en')).phrase, null)
  assert.equal((await interpret('I came by taxi.', 'zh')).phrase, null)
  const row = { text: 'taxi', preview: '出租车', from: 'auto', pinyin: false }
  assert.deepEqual(remember([], row), [row])
})

test('all 150 completed SIN 107 pairs preserve lessons, word boundaries and readings both ways', async () => {
  assert.equal(examples.length, 150)
  for (const { hanzi, english, note, id, level } of examples) {
    assert.deepEqual(translatePhrase(english, 'en'), translatePhrase(hanzi, 'zh'))
    for (const [input, source] of [
      [hanzi, 'zh'],
      [english, 'en'],
    ]) {
      const { phrase, pieces, failed } = await interpret(input, source)
      assert.equal(failed, false, input)
      assert.equal(phrase?.hanzi, hanzi, input)
      assert.equal(phrase.english, english, input)
      assert.equal(phrase.structure, 'SIN 107 · HSK ' + level + ' · Lesson ' + id)
      assert.equal(phrase.note, note)
      assert.doesNotMatch(phrase.pinyin, /undefined|□|\p{Script=Han}/u)
      assert.equal(phrase.tokens.join(''), hanzi.replace(/[\p{P}\s]/gu, ''), input)
      assert.deepEqual(
        pieces.map((p) => p.text),
        phrase.tokens,
        input,
      )
      assert.ok(
        pieces.every((p) => p.reading && p.entries[0]?.english),
        input,
      )
      assert.equal(letters(pieces.map((p) => p.reading).join('')), letters(phrase.pinyin), input)
    }
  }
})

test('dialogue, dates, tone changes, proper names and shared prompts retain their context', async () => {
  for (const [hanzi, expected] of [
    ['对不起！——没关系。', 'Duìbuqǐ! — Méi guānxi.'],
    ['他笑着说：“没问题！”', 'Tā xiào zhe shuō: “Méi wèntí!”'],
    ['我没去过上海。', 'Wǒ méi qù guo Shànghǎi.'],
    ['小李不是学生。', 'Xiǎo Lǐ bú shì xuéshēng.'],
    ['你弟弟跑得快不快？', 'Nǐ dìdi pǎo de kuài bu kuài?'],
    ['椅子上有一本书。', 'Yǐzi shang yǒu yì běn shū.'],
    ['我们是二〇二四年五月六号认识的。', 'Wǒmen shì èr líng èr sì nián wǔ yuè liù hào rènshi de.'],
  ])
    assert.equal(translatePhrase(hanzi, 'zh').pinyin, expected)
  assert.match(translatePhrase('都晚上十一点了，你怎么还没睡？', 'zh').pinyin, /shí yī diǎn/)
  const family = translatePhrase('How many people are in your family?', 'en')
  assert.equal(family.hanzi, '你家有几口人？')
  assert.equal(family.alternateHanzi, '你家有几个人？')
  assert.equal(translatePhrase('Hello, Xiao Lin!', 'en').hanzi, '小林，你好！')
  const traditional = await interpret('我沒去過上海。')
  assert.deepEqual(
    traditional.pieces.map((p) => wordKey(p.entries[0])),
    ['我', '没', '去', '过~351', '上海'],
  )
  assert.equal(traditional.pieces[3].reading, 'guo')
  const name = (await interpret('小林，你好！')).pieces[0]
  assert.equal(name.entries[0].english, 'Xiao Lin')
  assert.equal((await interpret('I like bananas.')).phrase.hanzi, '我喜欢香蕉。')
  assert.equal(translatePhrase('我喜欢香蕉。', 'zh').english, 'I like bananas.')
  assert.equal(translatePhrase('I drink bananas.', 'en'), null)
})

test('the new textbook senses leave ordinary cards and particle readings intact', async () => {
  const standalone = (await interpret('地')).matches
  assert.deepEqual(standalone.slice(0, 2).map(wordKey), ['地', '地~ground'])
  assert.equal(standalone[0].pinyin, 'de')
  const noun = (await interpret('ground')).matches[0]
  assert.equal(wordKey(noun), '地~ground')
  assert.equal(noun.pinyin, 'dì')
  for (const [input, key, reading] of [
    ['地上有水。', '地~ground', 'dì'],
    ['孩子们高兴地笑了。', '地', 'de'],
    ['明天下午会下雨吗？', '会~will', 'huì'],
    ['我会写她的名字。', '会', 'huì'],
  ]) {
    const part = (await interpret(input)).pieces.find((p) => p.text === key[0])
    assert.equal(wordKey(part.entries[0]), key)
    assert.equal(part.reading, reading)
  }
  assert.equal(phraseWordKeys(['两', '种', '茶'])[1], '种~kind')
  assert.equal(phraseWordKeys(['她', '种', '花'])[1], '种')
})

test('a missing dictionary worker leaves course matches and all SIN 107 word cards available', async () => {
  const worker = globalThis.Worker
  globalThis.Worker = class {
    constructor() {
      throw new Error('offline')
    }
  }
  try {
    for (const { hanzi } of examples) {
      const { phrase, pieces, failed } = await interpret(hanzi)
      assert.equal(failed, true)
      assert.deepEqual(
        pieces.map((p) => p.text),
        phrase.tokens,
        hanzi,
      )
      assert.ok(
        pieces.every((p) => p.reading && p.entries[0]?.english),
        hanzi,
      )
    }
    assert.equal((await interpret('taxi')).matches[0].hanzi, '出租车')
    assert.equal((await interpret('Shanghai')).matches[0].hanzi, '上海')
  } finally {
    if (worker === undefined) delete globalThis.Worker
    else globalThis.Worker = worker
  }
})
