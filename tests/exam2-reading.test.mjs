import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { readingTwo } from '../public/exam2-reading.js'
import { readingPapers } from '../public/exam-reading.js'
import { levels, wordKey } from '../public/levels.js'
import { words } from '../public/lessons.js'

const all = readingTwo.flat()
const keys = [
  'hospital bookshop cinema home school 离 次 疼 条 但是 是我妻子。 我坐公交车来的。 在书包里面。 好，我再说一次。 我姓高。 我想学游泳。 她在教室里等你。 两件一百元。 因为我的手表坏了。 我最喜欢绿茶。 八点 爸爸 星期天 书 三十元',
  'dumplings bread tea rice milk 得 因为 忘 近 一起 我觉得白色的好看。 坐地铁快一点儿。 好，请进来吧！ 这儿的鱼很好吃。 我学了两年了。 我在网上买的。 他在外面跑步。 我也很高兴认识你。 我的眼睛有点儿疼。 是三号楼。 女儿 九月 饭馆 三次 打篮球',
  'clock830 taxi train clock3 plane 还是 完 颜色 最 让 因为题太多了。 我想喝奶茶。 上个月认识的。 是我爷爷教的。 在桌子下面。 吃过两次。 往左走，再往右走。 我有三天时间。 我经常看中文电影。 我觉得有点儿累。 右边 在家 七十元 中午 买笔',
  'chair shirt tv table computer 从 送 跟 着 等 他是我丈夫。 不远，走路十分钟。 因为今天不上班。 可以，给你。 我要大的。 我觉得很有意思。 不客气！ 九月一号。 我头疼，想去买药。 她在洗衣服。 女孩儿 三月 去跑步 门后面 两个',
  'rain apple dog sun snow 记得 比 帮 站 因为 在二楼左边。 五百元。 我也很想他们。 我喜欢黑色的。 好，我这就下来。 好啊，几点见？ 我最喜欢画画。 没关系，进来吧。 她是我的汉语老师。 我想去中国。 坐地铁 医生 半个小时 买衣服 五本',
]
const pictures = new Set(
  [
    ...readFileSync(new URL('../src/exam-art.tsx', import.meta.url), 'utf8')
      .split('const ink')[0]
      .matchAll(/^  (\w+): '/gm),
  ].map((m) => m[1]),
)

test('HSK 2 has five different reading papers with 125 distinct prompts and HSK 2 focus keys', () => {
  assert.equal(readingTwo.length, 5)
  const prompts = readingPapers
    .flat()
    .concat(all)
    .map((q) => q.prompt)
  assert.equal(new Set(prompts).size, prompts.length)
  assert.equal(new Set(all.map((q) => q.focus)).size, 125)
  for (const [p, paper] of readingTwo.entries()) {
    assert.equal(paper.length, 25)
    for (const [i, q] of paper.entries()) {
      assert.equal(levels[q.focus], 2, q.focus)
      assert.equal(q.choices[q.answer]?.text, keys[p].split(' ')[i], q.prompt)
      assert.ok((q.prompt + q.choices[q.answer].text).includes(q.focus.split('~')[0]), q.prompt)
      assert.equal(new Set(q.choices.map((c) => c.text)).size, q.choices.length)
      assert.match(q.english, /[a-z]{3}/i)
      assert.doesNotMatch(q.english, /___|\p{Script=Han}/u)
      assert.ok(q.explanation.length >= 35 && /[a-z]+/i.test(q.explanation))
      const lines = i < 20 ? 1 : 2
      for (const text of [q.prompt, q.py, q.english]) {
        assert.equal(text.split('\n').length, lines, q.prompt)
        if (i >= 20) assert.match(text, /[?？]$/u)
      }
      for (const text of [q.prompt, q.py]) {
        assert.equal(text.split('___').length, i >= 5 && i < 10 ? 2 : 1)
      }
    }
  }
})

test('each paper uses one picture bank, one cloze bank, two reply banks and five independent passages', () => {
  for (const paper of readingTwo) {
    for (const start of [0, 5, 10, 15]) {
      const section = paper.slice(start, start + 5)
      const bank = section[0].choices
      assert.equal(bank.length, 6)
      assert.equal(new Set(section.map((q) => q.answer)).size, 5)
      for (const q of section) assert.deepEqual(q.choices, bank)
      for (const { text, py } of bank) {
        if (start === 0) {
          assert.ok(pictures.has(text), text)
          assert.equal(py, '')
        } else if (start === 5) {
          assert.ok(levels[text])
        } else assert.match(text, /[。！？]$/u)
      }
    }
    for (const q of paper.slice(20)) assert.equal(q.choices.length, 3)
  }
})

// Check exact tones, including the experience particle 过. Allow only the
// connected forms and neutral syllables actually needed by the papers.
const compact = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
const starts = new Map()
for (const [h, py] of [
  ...words.filter((w) => levels[wordKey(w)]).map((w) => [w.hanzi, w.pinyin]),
  ['一', 'yì'],
  ['一', 'yí'],
  ['一', 'yi'],
  ['不', 'bú'],
  ['个', 'ge'],
  ['里', 'li'],
  ['上', 'shang'],
]) {
  if (!starts.has(h[0])) starts.set(h[0], [])
  starts.get(h[0]).push([h, compact(py)])
}
function matches(text, py) {
  if (!text) return !py
  return starts
    .get(text[0])
    ?.some(
      ([word, sound]) =>
        text.startsWith(word) &&
        py.startsWith(sound) &&
        matches(text.slice(word.length), py.slice(sound.length)),
    )
}
function check(text, py) {
  assert.match(text, /\p{Script=Han}/u)
  assert.equal(py.normalize('NFC'), py)
  assert.ok(matches(compact(text), compact(py)), text + ' ' + py)
}

test('every HSK 2 reading line and answer fits the first 500 entries, including complete cloze sentences', () => {
  for (const paper of readingTwo) {
    for (const [index, q] of paper.entries()) {
      for (const [i, line] of q.prompt.split('\n').entries()) check(line, q.py.split('\n')[i])
      if (index >= 5) for (const c of q.choices) check(c.text, c.py)
      if (index >= 5 && index < 10) {
        const c = q.choices[q.answer]
        check(q.prompt.replace('___', c.text), q.py.replace('___', c.py))
      }
    }
  }
})
