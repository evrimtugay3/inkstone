import assert from 'node:assert/strict'
import test from 'node:test'
import { readingPapers } from '../public/exam-reading.js'
import { headwords } from '../public/lexicon.js'

const words = new Map(headwords)
const all = readingPapers.flat()
const pictureKeys = new Set(
  (
    'apple apples2 apples3 book books2 books3 egg eggs2 eggs3 cup cups2 cups3 tea water milk ' +
    'rice noodles dumplings bread buns cat dog plane train taxi phone computer tv chair table ' +
    'shirt rain snow sun clock7 clock830 clock3 home school hospital cinema shop bookshop'
  ).split(' '),
)

test('three distinct papers have the expected answers and a linked focus for each item', () => {
  const solutions = [
    [
      'milk apples2 book bread eggs2',
      '三口人。 二十块钱。 她是我姐姐。 七点半。 我想喝茶。',
      '件 本 点 岁 只',
      '椅子上 哥哥 八点 面包 星期天',
    ],
    [
      'train clock3 taxi clock830 plane',
      '明天星期五。 我觉得很好听。 我在超市上班。 我坐火车回去。 他今年十岁。',
      '写 穿 坐 喝 听',
      '五块钱 医院 两只猫 写汉字 看电视',
    ],
    [
      'phone dog rain cat snow',
      '我要小的。 我会说一点儿。 他在睡觉。 请坐。 她是医生。',
      '几 哪儿 怎么样 吗 什么',
      '坐出租车 三月十一号 二十元 妈妈和我 两点半',
    ],
  ]
  assert.equal(readingPapers.length, 3)
  assert.equal(new Set(all.map((q) => q.prompt)).size, 60)
  assert.equal(new Set(all.map((q) => q.focus)).size, 60)
  for (const [i, paper] of readingPapers.entries()) {
    assert.equal(paper.length, 20)
    const expected = solutions[i].join(' ').split(' ')
    for (const [j, item] of paper.entries()) {
      const { prompt, english, choices, answer, explanation, focus } = item
      assert.deepEqual(Object.keys(item).sort(), [
        'answer',
        'choices',
        'english',
        'explanation',
        'focus',
        'prompt',
        'py',
      ])
      assert.ok(Number.isInteger(answer) && answer >= 0 && answer < choices.length, prompt)
      assert.equal(choices[answer].text, expected[j], prompt)
      assert.ok(words.has(focus) && (prompt.includes(focus) || expected[j].includes(focus)), prompt)
      assert.match(english, /[a-z]/i, prompt)
      assert.doesNotMatch(english, /___|\p{Script=Han}/u, prompt)
      assert.match(explanation, /[a-z]{3}/i, prompt)
    }
  }
})

test('each matching section has one shared six-choice bank with exactly one unused option', () => {
  for (const paper of readingPapers) {
    for (const start of [0, 5, 10]) {
      const section = paper.slice(start, start + 5)
      const bank = section[0].choices
      assert.equal(bank.length, 6)
      assert.equal(new Set(section.map((q) => q.answer)).size, 5)
      for (const q of section) assert.deepEqual(q.choices, bank, q.prompt)
      for (const { text, py } of bank) {
        if (start === 0) {
          assert.ok(pictureKeys.has(text), text)
          assert.equal(py, '')
        } else if (start === 5) {
          assert.match(text, /[。！]$/u)
        } else {
          assert.equal(words.get(text), py, text)
        }
      }
    }
    for (const [i, { prompt, py, english, choices }] of paper.entries()) {
      const cloze = i >= 10 && i < 15
      const passage = i >= 15
      assert.equal(choices.length, passage ? 3 : 6, prompt)
      assert.equal(new Set(choices.map((c) => c.text)).size, choices.length, prompt)
      for (const s of [prompt, py]) assert.equal(s.split('___').length, cloze ? 2 : 1, prompt)
      for (const s of [prompt, py, english]) {
        const lines = s.split('\n')
        assert.equal(lines.length, passage ? 2 : 1, prompt)
        assert.ok(
          lines.every((line) => line.trim()),
          prompt,
        )
      }
      if ((i >= 5 && i < 10) || passage) {
        assert.ok(prompt.endsWith('？') && py.endsWith('?') && english.endsWith('?'), prompt)
      }
    }
  }
})

// Try every segmentation, keeping the tones. 一 and 不 change tone in speech,
// and these measure words and localizers can lose their lexical tone.
const spoken = [
  ['一', 'yí'],
  ['一', 'yì'],
  ['不', 'bú'],
  ['个', 'ge'],
  ['里', 'li'],
  ['上', 'shang'],
]
const compact = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
const byInitial = new Map()
for (const [word, py] of [...headwords, ...spoken]) {
  if (!byInitial.has(word[0])) byInitial.set(word[0], [])
  byInitial.get(word[0]).push([word, compact(py)])
}
function matches(hanzi, pinyin) {
  if (hanzi === '') return pinyin === ''
  return byInitial
    .get(hanzi[0])
    ?.some(
      ([word, py]) =>
        hanzi.startsWith(word) &&
        pinyin.startsWith(py) &&
        matches(hanzi.slice(word.length), pinyin.slice(py.length)),
    )
}
function check(text, py) {
  assert.match(text, /\p{Script=Han}/u)
  assert.equal(py.normalize('NFC'), py, text)
  assert.ok(matches(compact(text), compact(py)), text + ' ' + py)
}

test('every prompt, completed blank and Chinese option matches HSK 1 words and pinyin', () => {
  for (const paper of readingPapers) {
    for (const [i, { prompt, py, choices, answer }] of paper.entries()) {
      for (const [n, line] of prompt.split('\n').entries()) check(line, py.split('\n')[n])
      if (prompt.includes('___')) {
        const key = choices[answer]
        check(prompt.replace('___', key.text), py.replace('___', key.py))
      }
      for (const option of choices) {
        assert.deepEqual(Object.keys(option).sort(), ['py', 'text'])
        if (i >= 5) check(option.text, option.py)
      }
    }
  }
})
