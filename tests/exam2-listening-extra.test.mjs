import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import { hasRecording, play } from '../public/audio.js'
import { listeningPapers } from '../public/exam-listening.js'
import { listeningTwo as originalPapers } from '../public/exam2-listening.js'
import { listeningTwoExtra as listeningTwo } from '../public/exam2-listening-extra.js'
import { listeningExtra } from '../public/exam1-listening-extra.js'
import { words } from '../public/lessons.js'
import { levels, wordKey } from '../public/levels.js'

const lexicon = new Map(words.filter((w) => levels[wordKey(w)]).map((w) => [wordKey(w), w]))
const stems = listeningTwo.flat()
const art = readFileSync(new URL('../src/exam-art.tsx', import.meta.url), 'utf8')
const labels = new Set(Array.from(art.matchAll(/^  (\w+): '/gm), (m) => m[1]))
const punctuation = /\p{P}/gu
// Normalize connected-speech variants and spacing while preserving ü.
const sounds = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/u\u0308/g, 'v')
    .replace(/[^a-z]/g, '')
function spelled(text, py) {
  if (!text) return !py
  for (const { hanzi, pinyin } of lexicon.values()) {
    const first = sounds(pinyin)
    if (
      text.startsWith(hanzi) &&
      py.startsWith(first) &&
      spelled(text.slice(hanzi.length), py.slice(first.length))
    )
      return true
  }
  return false
}

test('HSK 2 papers 06–10 have 125 distinct scripts, each linked to a different level two study word', () => {
  assert.equal(listeningTwo.length, 5)
  assert.equal(stems.length, 125)
  assert.equal(stems.flatMap((q) => q.audio).length, 275)
  assert.deepEqual(
    new Set([...originalPapers.flat(), ...stems].map((q) => q.focus)),
    new Set(Object.keys(levels).filter((key) => levels[key] === 2)),
  )
  const prompts = [
    ...listeningPapers.flat(),
    ...listeningExtra.flat(),
    ...originalPapers.flat(),
    ...stems,
  ].map((q) => q.prompt.replace(punctuation, '').replaceAll('\n', ''))
  assert.equal(new Set(prompts).size, prompts.length)
  assert.equal(new Set(stems.map((q) => q.focus)).size, 125)
  for (const paper of listeningTwo) {
    assert.equal(paper.length, 25)
    paper.forEach((q, i) => {
      assert.equal(q.audio.length, i < 5 ? 1 : i < 15 ? 2 : 3)
      assert.equal(q.choices.length, i >= 5 && i < 15 ? 6 : 3)
      assert.equal(new Set(q.choices.map((o) => o.text)).size, q.choices.length)
      assert.ok(q.choices[q.answer])
      assert.equal(levels[q.focus], 2)
      assert.ok(q.audio.flat().includes(q.focus), q.prompt)
      assert.ok(q.explanation.length > 35 && /[a-z]/.test(q.explanation), q.prompt)
      if (i >= 15) assert.match(q.prompt, /？$/)
      for (const { text, py } of q.choices) {
        if (i < 15) {
          assert.equal(py, '')
          assert.ok(labels.has(text), text)
        } else {
          assert.match(text, /\p{Script=Han}/u)
          assert.ok(spelled(text, sounds(py)), text + ' ' + py)
        }
      }
    })
  }
})

test('HSK 2 papers 06–10: each dialogue bank has six pictures, five distinct matches and one unused picture', () => {
  for (const paper of listeningTwo) {
    for (const offset of [5, 10]) {
      const bank = paper.slice(offset, offset + 5)
      for (const q of bank) assert.deepEqual(q.choices, bank[0].choices)
      assert.equal(new Set(bank.map((q) => q.answer)).size, 5)
    }
  }
})

test('HSK 2 papers 06–10 listening keys test the intended details with balanced three-way answers', () => {
  const expected = [
    'clock7 train table cat books2 hospital school bookshop cinema shop dumplings rice bread milk tea 往右走 三楼 打篮球 八点 姓名 太快 教汉语 一只鸟 问老师 左边',
    'rain cups3 plane shirt clock830 hospital shop cinema home bookshop taxi plane computer train phone 十四时 五分钟 走路 下雪了 四楼 弟弟 两次 妈妈 六十元 一楼',
    'dog chair water apples3 snow dog book cat egg cup phone shirt computer tv chair 星期三 饭后 姐姐 四十分钟 桌子下面 下午 在家 哥哥 黑色 手',
    'eggs3 computer tea shirt taxi tea rice bread noodles buns cups2 books3 clock830 clock3 apples2 五元 同学 三条 绿色 多休息 热的 妻子 学校旁边 鱼 两个杯子',
    'snow cat milk book phone school hospital cinema home bookshop clock3 apples3 books2 eggs2 cups3 三次 星期六 做饭 女朋友 弟弟 第三题 很近 太忙了 打车 过年',
  ]
  listeningTwo.forEach((paper, p) => {
    assert.deepEqual(
      paper.map((q) => q.choices[q.answer].text),
      expected[p].split(' '),
    )
    for (const letter of [0, 1, 2])
      assert.equal(paper.filter((q) => q.choices.length === 3 && q.answer === letter).length, 5)
  })
})

test('HSK 2 papers 06–10: all spoken turns and questions match their transcript, pinyin and bundled MP3s', async (t) => {
  const used = new Set()
  for (const q of stems) {
    const lines = q.prompt.split('\n'),
      py = q.py.split('\n'),
      en = q.english.split('\n')
    for (const list of [lines, py, en]) assert.equal(list.length, q.audio.length)
    for (const [i, tokens] of q.audio.entries()) {
      const entries = tokens.map((k) => {
        const w = lexicon.get(k)
        assert.ok(w, k)
        used.add(k)
        return w
      })
      assert.equal(entries.map((w) => w.hanzi).join(''), lines[i].replace(punctuation, ''))
      assert.equal(sounds(entries.map((w) => w.pinyin).join('')), sounds(py[i]), lines[i])
      assert.match(py[i].normalize('NFD'), /[\u0300\u0301\u0304\u030c]/)
      assert.match(en[i], /[a-z]/)
    }
  }
  const original = globalThis.Audio
  t.after(() => {
    if (original) globalThis.Audio = original
    else delete globalThis.Audio
  })
  let url
  globalThis.Audio = class {
    constructor(src) {
      url = src
    }
    async play() {
      this.onended()
    }
  }
  for (const token of used) {
    assert.ok(hasRecording(token), token)
    assert.ok(await play(token), token)
    assert.match(url, /\/audio\/[a-z0-9-]+\.mp3$/)
    assert.ok(statSync(new URL(url)).size > 0, token)
  }
})
