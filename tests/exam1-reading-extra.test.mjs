import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { headwords } from '../public/lexicon.js'
import { readingExtra } from '../public/exam1-reading-extra.js'
import { readingPapers } from '../public/exam-reading.js'
import { readingTwo } from '../public/exam2-reading.js'
import { listeningPapers } from '../public/exam-listening.js'
import { listeningExtra } from '../public/exam1-listening-extra.js'
import { listeningTwo } from '../public/exam2-listening.js'

const keys = [
  'cat chair dog tv phone 我也很好。 她在医院上班。 是我姐姐的男朋友。 不客气。 他叫小天。 和 做 们 见 很 去学校 姐姐和妹妹 桌子下 哥哥 妹妹',
  'clock830 books3 clock7 books2 clock3 下午两点半。 有，我有三十分钟。 明天见！ 八月。 我星期日休息。 年 后 了 再 天 七点半 九点和十点 星期六 六月二号 爸爸',
  'dumplings bread tea buns apples3 是那边的女士的。 我要一件。 谢谢，我不喝。 我想买苹果和鸡蛋。 我觉得太贵了。 有点儿 个 吧 元 什么 五个 两块钱 六个 面条儿 茶和面包',
  'school computer shirt book bookshop 老师好！ 我们都是大学生。 有三个问题。 对，是我的。 我也很高兴认识你！ 字 说 呢 是 学 妹妹 三个 星期三 老师 两个学生',
  'home plane hospital train taxi 我在那里住了三年。 请坐这边。 是中国人。 那儿有一家书店。 没关系。 在 边 来 点 不 书店 朋友 饭店 坐火车 三点半',
  'water egg tea eggs2 milk 没事，我很好。 我认识她。 是我爸爸。 没关系，我有两本。 能，我现在有时间。 好 开 岁 件 太 九岁 七点半 昨天 姐姐 下午',
  'cinema snow hospital bookshop rain 我坐飞机来的。 我会写，不会读。 九月十号。 听见了，谢谢！ 他在家看电视。 只 月 口 小时 两 二十块 桌子下 星期一 八十元 九点半',
]
const pictureNames = new Set(
  [
    ...readFileSync(new URL('../src/exam-art.tsx', import.meta.url), 'utf8')
      .split('const ink')[0]
      .matchAll(/^  (\w+): '/gm),
  ].map((m) => m[1]),
)
const compact = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
const entries = new Set(headwords.map(([h]) => h))
test('HSK 1 papers 04–10 add 140 distinct reading items with individual target words and explanations', () => {
  const previous = [readingPapers, readingTwo, listeningPapers, listeningTwo, listeningExtra].flat(2)
  const seen = new Set(previous.map((q) => compact(q.prompt)))
  assert.equal(readingExtra.length, 7)
  for (const [index, paper] of readingExtra.entries()) {
    assert.equal(paper.length, 20)
    for (const [i, q] of paper.entries()) {
      assert.ok(!seen.has(compact(q.prompt)), q.prompt)
      seen.add(compact(q.prompt))
      assert.ok(entries.has(q.focus), q.focus)
      const key = keys[index].split(' ')[i]
      assert.equal(q.choices[q.answer]?.text, key, q.prompt)
      assert.ok(q.prompt.includes(q.focus) || key.includes(q.focus), q.prompt)
      assert.match(q.explanation, /\p{Script=Han}/u)
      assert.match(q.explanation, /[a-z]{3}/i)
      assert.ok(q.explanation.length >= 35)
      assert.match(q.english, /[a-z]{3}/i)
      assert.doesNotMatch(q.english, /___|\p{Script=Han}/u)
      for (const field of [q.prompt, q.py, q.english]) {
        assert.equal(field.split('\n').length, i >= 15 ? 2 : 1, q.prompt)
        if (i >= 15) assert.match(field, /[?？]$/u)
      }
      for (const field of [q.prompt, q.py]) {
        assert.equal(field.split('___').length, i >= 10 && i < 15 ? 2 : 1, q.prompt)
      }
    }
  }
  assert.equal(new Set(readingExtra.flat().map((q) => q.focus)).size, 140)
  const covered = new Set(
    [readingPapers, listeningPapers, readingExtra, listeningExtra].flat(2).map((q) => q.focus),
  )
  assert.deepEqual(covered, entries)
})

test('reading groups use six real options, five unique answers and independent three-choice passages', () => {
  for (const paper of readingExtra) {
    for (const start of [0, 5, 10]) {
      const group = paper.slice(start, start + 5)
      const bank = group[0].choices
      assert.equal(bank.length, 6)
      assert.equal(new Set(group.map((q) => q.answer)).size, 5)
      for (const q of group) assert.deepEqual(q.choices, bank)
      for (const c of bank) {
        if (start === 0) {
          assert.ok(pictureNames.has(c.text), c.text)
          assert.equal(c.py, '')
        } else if (start === 5) assert.match(c.text, /[。！？]$/u)
        else assert.ok(entries.has(c.text), c.text)
      }
    }
    for (const [i, q] of paper.entries()) {
      assert.equal(new Set(q.choices.map((c) => c.text)).size, i < 15 ? 6 : 3, q.prompt)
      if (i >= 15) assert.equal(q.choices.length, 3)
    }
  }
})

// Check pinyin against the first 300 vocabulary entries with connected-speech
// tones for 一 and 不, the unstressed classifier 个 and unstressed locatives.
const pronunciations = new Map()
for (const [word, pinyin] of [
  ...headwords,
  ['一', 'yí'],
  ['一', 'yì'],
  ['不', 'bú'],
  ['个', 'ge'],
  ['里', 'li'],
  ['上', 'shang'],
]) {
  if (!pronunciations.has(word[0])) pronunciations.set(word[0], [])
  pronunciations.get(word[0]).push([word, compact(pinyin)])
}
function matches(h, py) {
  if (!h) return !py
  return pronunciations
    .get(h[0])
    ?.some(
      ([word, p]) =>
        h.startsWith(word) && py.startsWith(p) && matches(h.slice(word.length), py.slice(p.length)),
    )
}

function check(h, py) {
  assert.equal(py.normalize('NFC'), py)
  assert.ok(matches(compact(h), compact(py)), h + ' ' + py)
}
test('each reading line, completed blank and written option matches HSK 1 vocabulary and pinyin', () => {
  for (const paper of readingExtra) {
    for (const [i, q] of paper.entries()) {
      for (const [n, line] of q.prompt.split('\n').entries()) check(line, q.py.split('\n')[n])
      if (i >= 5) for (const c of q.choices) check(c.text, c.py)
      if (i >= 10 && i < 15) {
        const c = q.choices[q.answer]
        check(q.prompt.replace('___', c.text), q.py.replace('___', c.py))
      }
    }
  }
})
