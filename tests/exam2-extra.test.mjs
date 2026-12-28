import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { handwriting } from '../public/chars.js'
import { readingPapers } from '../public/exam-reading.js'
import { readingExtra } from '../public/exam1-reading-extra.js'
import { readingTwo } from '../public/exam2-reading.js'
import { readingTwoExtra } from '../public/exam2-reading-extra.js'
import { writingTwo } from '../public/exam2-writing.js'
import { writingTwoExtra } from '../public/exam2-writing-extra.js'
import { levels, wordKey } from '../public/levels.js'
import { words } from '../public/lessons.js'
import { strokes } from '../public/strokes.js'

const art = readFileSync(new URL('../src/exam-art.tsx', import.meta.url), 'utf8')
const pictures = new Set([...art.split('const ink')[0].matchAll(/^  (\w+): '/gm)].map((m) => m[1]))
const readingKeys = [
  'clock7 taxi bookshop water dog 间 但 里面 快 进 我走路去。 往左走就到了。 右手有点儿疼。 好，我现在就上去。 明天下午。 很不错，我还想再去。 要一个小时。 在你的床上。 是我女儿的。 因为我的车坏了。 爸爸妈妈 一只猫 一万名 走路 家里',
  'noodles eggs3 apples2 milk rice 地 裤子 动 意思 游 我也喜欢那样的。 在椅子下面。 好，给你。 三名男孩儿。 是我爷爷教的。 因为今天是她的生日。 比我高一点儿。 星期天上午。 我要绿茶。 已经洗了。 七点 包子 后面 洗衣服 看电视',
  'school computer books2 chair clock830 懂 错 比 次 位 我姓高。 是的，我们都在二班。 可以，请坐。 好，我说慢一点儿。 有三十个。 第五题。 男老师教写汉字，女老师教说汉语。 我想看一会儿书。 我在二楼，你上来吧。 那是我的，同学送的。 九点 我 老师 画画 八个',
  'snow rain sun tv cat 虽然 着 舒服 等 别 谢谢，花真漂亮！ 她去买菜了。 两点半就回来了。 现在好多了。 我来帮你拿吧。 在门口左边。 我想吃面条儿。 三岁的时候。 因为今天跑得太快了。 好啊，我们一起去吧！ 今天下午 奶奶 哥哥 画 唱歌',
  'train shop phone shirt cups3 离 花 往 忘 最 去过，我去年就去过。 我和妻子一起去。 我想打车，地铁站太远了。 明年三月。 两个人，我和我妻子。 我想要红茶。 有点儿贵，能便宜一点儿吗？ 请再等我十分钟。 九点就开门了。 对，就在饭馆的右边。 五百元 二十分钟 六点 我家 十五元',
]
const parts = [
  '学子 现见 朋月 回口 们门',
  '认人 服月 奶女 饺交 间日',
  '脑月 床木 杯不 时日 星生',
  '始女 知口 这文 介人 起己',
  '睡目 觉见 名口 孩子 桌木',
]
const blanks = ['人今下文这', '汉姐要月会', '工两岁间叫', '去是五书个', '以半字在也']

function sharedBank(section) {
  const bank = section[0].choices
  assert.equal(bank.length, 6)
  assert.equal(new Set(bank.map((c) => c.text)).size, 6)
  assert.equal(new Set(section.map((q) => q.answer)).size, 5)
  for (const q of section) assert.deepEqual(q.choices, bank)
  return bank
}

test('papers 06–10 have original prompts and separate review links for all 29 former gaps', () => {
  for (const [papers, previous, size] of [
    [readingTwoExtra, [...readingPapers, ...readingExtra, ...readingTwo], 25],
    [writingTwoExtra, writingTwo, 10],
  ]) {
    assert.equal(papers.length, 5)
    assert.equal(new Set(papers.flat().map((q) => q.focus)).size, 5 * size)
    const prompts = new Set(previous.flat().map((q) => q.prompt))
    for (const paper of papers) {
      assert.equal(paper.length, size)
      for (const q of paper) {
        assert.ok(!prompts.has(q.prompt), q.prompt)
        prompts.add(q.prompt)
        assert.ok([1, 2].includes(levels[q.focus]), q.focus)
        assert.match(q.english, /[a-z]{3}/i)
        assert.doesNotMatch(q.english, /___|＿|\p{Script=Han}/u)
        assert.ok(q.explanation.length >= 35 && /[a-z]+/i.test(q.explanation), q.explanation)
      }
    }
  }
  const focuses = new Set(readingTwoExtra.flat().map((q) => q.focus))
  for (const key of '不错 出 但 地 点~336 动 过 花~358 画 间 进 酒店 裤子 快 里面 门 那样 鸟 球 上去 时 头 万 药 意思 游 右 走 左'.split(
    ' ',
  ))
    assert.ok(focuses.has(key), key)
})

// Independently match tones against the course vocabulary, including both
// readings of 过, tone changes in connected speech and neutral syllables.
const compact = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
const terms = [
  ...words.filter((w) => levels[wordKey(w)]).map((w) => [w.hanzi, w.pinyin]),
  ['一', 'yì'],
  ['一', 'yí'],
  ['不', 'bú'],
  ['个', 'ge'],
  ['里', 'li'],
  ['上', 'shang'],
].map(([h, py]) => [h, compact(py)])
function matches(text, py) {
  if (!text) return !py
  return terms.some(
    ([h, s]) =>
      text.startsWith(h) && py.startsWith(s) && matches(text.slice(h.length), py.slice(s.length)),
  )
}
function checkReading(h, py) {
  assert.match(h, /\p{Script=Han}/u)
  assert.equal(py.normalize('NFC'), py)
  assert.ok(matches(compact(h), compact(py)), h + ' ' + py)
}

test('each new reading bank has a spare and each passage has three choices, with the expected answers and tones', () => {
  for (const [p, paper] of readingTwoExtra.entries()) {
    for (const start of [0, 5, 10, 15]) {
      const bank = sharedBank(paper.slice(start, start + 5))
      for (const { text, py } of bank) {
        if (!start) {
          assert.ok(pictures.has(text), text)
          assert.equal(py, '')
        } else {
          checkReading(text, py)
          if (start === 5) assert.ok(levels[text])
          else assert.match(text, /[。！？]$/u)
        }
      }
    }
    for (const [i, q] of paper.entries()) {
      const c = q.choices[q.answer]
      assert.equal(c?.text, readingKeys[p].split(' ')[i], q.prompt)
      assert.equal(levels[q.focus], 2)
      assert.ok((q.prompt + c.text).includes(q.focus.split('~')[0]), q.focus)
      for (const value of [q.prompt, q.py, q.english]) {
        assert.equal(value.split('\n').length, i < 20 ? 1 : 2, q.prompt)
        if (i >= 20) assert.match(value, /[?？]$/u)
      }
      for (const value of [q.prompt, q.py])
        assert.equal(value.split('___').length, i >= 5 && i < 10 ? 2 : 1)
      for (const [j, line] of q.prompt.split('\n').entries())
        checkReading(line.replace('___', c.text), q.py.split('\n')[j].replace('___', c.py))
      if (i >= 20) {
        assert.equal(q.choices.length, 3)
        assert.equal(new Set(q.choices.map((x) => x.text)).size, 3)
        for (const option of q.choices) checkReading(option.text, option.py)
      }
    }
  }
})

test('the missing components are complete stroke groups and each blank is a new writable character', () => {
  const used = new Set(writingTwo.flatMap((p) => p.slice(5).map((q) => q.choices[q.answer].text)))
  for (const [i, paper] of writingTwoExtra.entries()) {
    const section = paper.slice(0, 5)
    for (const { text, py } of sharedBank(section)) {
      assert.ok(strokes[text], text)
      assert.equal(py, '')
    }
    for (const [j, q] of section.entries()) {
      const glyph = q.prompt[q.targetIndex]
      const component = q.choices[q.answer].text
      assert.equal(q.focus, q.prompt)
      checkReading(q.prompt, q.py)
      assert.equal(glyph + component, parts[i].split(' ')[j])
      assert.ok(q.explanation.includes(component))
      const model = strokes[glyph]
      const missing = q.missingStrokes
      assert.equal(missing.length, strokes[component].strokes.length)
      assert.equal(new Set(missing).size, missing.length)
      for (const n of missing) assert.ok(Number.isInteger(n) && model.strokes[n], glyph)
      const radical = model.radStrokes
      if (radical) {
        const other = model.strokes.map((_, n) => n).filter((n) => !radical.includes(n))
        assert.deepEqual(missing, missing.includes(radical[0]) ? radical : other, glyph)
      }
    }
    for (const [j, q] of paper.slice(5).entries()) {
      const text = blanks[i][j]
      assert.ok(!used.has(text), text)
      used.add(text)
      assert.equal(q.answer, 0)
      assert.deepEqual(q.choices, [{ text, py: q.clue }])
      assert.ok(handwriting.includes(text) && strokes[text]?.strokes.length, text)
      assert.equal(q.prompt.split('＿').length, 2)
      const full = q.prompt.replace('＿', text)
      assert.ok(full.includes(q.focus) && q.focus.includes(text))
      assert.ok(q.explanation.includes(text))
      assert.ok(q.py.toLowerCase().includes(q.clue))
      checkReading(full, q.py)
    }
  }
})
