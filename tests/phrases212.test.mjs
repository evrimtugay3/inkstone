import test from 'node:test'
import assert from 'node:assert/strict'
import { translatePhrase, grammarNotes } from '../public/phrases.js'
import { grammarBank } from '../public/grammar-bank.js'
import { usageItems } from '../public/usage.js'

const zh = (s) => translatePhrase(s, 'zh')
const en = (s) => translatePhrase(s, 'en')
const tags = (s) =>
  grammarNotes(s)
    .map(({ pattern }) => pattern)
    .join(' · ')
const plain = (s) => s.replace(/[\s\p{P}]/gu, '')

test('everyday requests and plans work both ways with readings and relevant notes', () => {
  for (const [h, e, py, patterns] of [
    ['我想喝一杯茶。', "I'd like a cup of tea.", 'Wǒ xiǎng hē yì bēi chá.', [/想/, /杯/]],
    ['这个多少钱？', 'How much is this?', 'Zhège duōshao qián?', [/多少钱/]],
    ['我的书在哪儿？', 'Where is my book?', 'Wǒ de shū zài nǎr?', [/的/, /在.*哪儿/]],
    [
      '我明天下午要去图书馆学习。',
      'I am going to the library to study tomorrow afternoon.',
      'Wǒ míngtiān xiàwǔ yào qù túshūguǎn xuéxí.',
      [/time/, /要/, /去.*place.*action/],
    ],
    [
      '最近的图书馆在哪儿？',
      'Where is the nearest library?',
      'Zuì jìn de túshūguǎn zài nǎr?',
      [/最.*的/, /在.*哪儿/],
    ],
  ]) {
    const phrase = zh(h)
    assert.equal(phrase.english, e)
    assert.equal(phrase.pinyin, py)
    assert.equal(phrase.tokens.join(''), plain(h))
    assert.deepEqual(en(e), phrase)
    assert.deepEqual(grammarNotes(h), grammarNotes(e))
    for (const pattern of patterns) assert.match(tags(h), pattern)
  }
})

test('route and question variants keep agreement, time and purpose intact', () => {
  for (const [input, expected] of [
    ["Tomorrow afternoon, I'll go to the library to study.", '我明天下午要去图书馆学习。'],
    ['I plan to go to the library to study tomorrow afternoon.', '我明天下午要去图书馆学习。'],
    ['She wants to go to the bookstore to buy books tomorrow.', '她明天想去书店买书。'],
    ['Are you going to school tomorrow?', '你明天要去学校吗？'],
    ['Is he going home tonight?', '他今天晚上要回家吗？'],
    ['How much does that ticket cost?', '那张票多少钱？'],
    ['Could I have a cup of coffee?', '请给我一杯咖啡。'],
    ['Where’s her phone?', '她的手机在哪儿？'],
    ['Where is the closest pharmacy?', '最近的药店在哪儿？'],
    ['How do I get to the nearest bank?', '去最近的银行怎么走？'],
    ['Is there a subway station nearby?', '附近有地铁站吗？'],
    ['Excuse me, where is the library?', '请问，图书馆在哪儿？'],
  ]) {
    const phrase = en(input)
    assert.equal(phrase?.hanzi, expected, input)
    assert.deepEqual(zh(expected), phrase)
    assert.match(phrase.pinyin, expected.endsWith('？') ? /\?$/u : /\.$/u)
  }
  assert.equal(zh('我的书在哪里').english, 'Where is my book?')
  assert.equal(zh('最近的图书馆在哪里').english, 'Where is the nearest library?')
  assert.equal(
    zh('明天下午我要去图书馆学习').english,
    'I am going to the library to study tomorrow afternoon.',
  )
  const copy = en('Where is your book?')
  copy.tokens.pop()
  assert.equal(zh('你的书在哪儿？').tokens.join(''), '你的书在哪儿')
})

test('worked course solutions are searchable without disclosing exercise instructions as English', () => {
  const answers = [
    ...grammarBank.flatMap(({ items }) =>
      items.filter((q) => q.type !== 'usage').map((q) => q.solution),
    ),
    ...usageItems.flatMap((q) => [q.example, q.sentence]),
  ]
  for (const answer of answers) {
    const phrase = zh(answer)
    assert.equal(phrase?.tokens.join(''), plain(answer), answer)
    assert.doesNotMatch(phrase.pinyin, /undefined|\p{Script=Han}/u, answer)
    assert.doesNotMatch(
      phrase.english,
      /\p{Script=Han}|Ask whether|\. (?:Start|Use|Repeat|Mention) /u,
      answer,
    )
    assert.ok(en(phrase.english), phrase.english)
  }
  assert.equal(en('The puppy has little ears.').hanzi, '小狗有小小的耳朵。')
  assert.equal(en('Have you ever been to Shanghai?').pinyin, 'Nǐ qù guo Shànghǎi ma?')
  assert.equal(en('Ask whether the person is a student using both alternatives.'), null)
  assert.equal(en('Please take a quick look at this picture. Use 看一看.'), null)
})

test('unknown clauses get relevant grammar help without a fabricated translation', () => {
  for (const [input, pattern] of [
    ['我的铅笔在哪儿？', /在.*哪儿/],
    ['这个蓝色的背包多少钱？', /多少钱/],
    ['因为今天刮风，所以我在家看书。', /因为.*所以/],
    ['虽然这本书很贵，但是内容很好。', /虽然.*但是/],
    ['我的哥哥比我高。', /比/],
    ['明天我们一起去学校。', /一起/],
    ['你要不要去公园？', /不/],
  ]) {
    assert.equal(zh(input), null)
    assert.match(tags(input), pattern)
  }
  for (const input of [
    '我明天下午要去图书馆看病',
    '我去明天图书馆',
    '我喜欢我的书在哪儿',
    '明天我明天回家',
  ])
    assert.equal(zh(input), null, input)
  for (const input of [
    'She are going home tomorrow.',
    'Where is the nearest mystery library?',
    'I will go to the library to run.',
    'I am going tomorrow home.',
    'Tomorrow I will go home today.',
    'a'.repeat(501),
  ])
    assert.equal(en(input), null, input)
  for (const input of ['最近', '特别', '比赛', '可能', '比较', '随便', '下次见', '我'.repeat(501)])
    assert.deepEqual(grammarNotes(input), [], input)
})
