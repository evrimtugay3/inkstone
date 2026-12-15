import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import { hasRecording, play } from '../public/audio.js'
import { listeningPapers } from '../public/exam-listening.js'
import { listeningTwo } from '../public/exam2-listening.js'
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

test('five HSK 2 papers have 125 distinct scripts, each linked to a different level two study word', () => {
  assert.equal(listeningTwo.length, 5)
  assert.equal(stems.length, 125)
  const prompts = [...listeningPapers.flat(), ...stems].map((q) =>
    q.prompt.replace(punctuation, '').replaceAll('\n', ''),
  )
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

test('each dialogue bank has six pictures, five distinct matches and one unused picture', () => {
  for (const paper of listeningTwo) {
    for (const offset of [5, 10]) {
      const bank = paper.slice(offset, offset + 5)
      for (const q of bank) assert.deepEqual(q.choices, bank[0].choices)
      assert.equal(new Set(bank.map((q) => q.answer)).size, 5)
    }
  }
})

test('HSK 2 listening keys test the intended details with balanced three-way answers', () => {
  const expected = [
    'taxi sun books3 clock830 dumplings cinema school hospital home bookshop water tea eggs2 noodles rice 学校 九点 白色 教室里 星期天 游泳 太累了 二十元 老师 坐地铁',
    'phone snow cups2 bread train chair tv phone table computer apple cat cup book dog 高老师 九月 十分钟 妻子 网上 没意思 门口 踢足球 考试 下周',
    'plane dog egg clock3 apples3 buns dumplings egg noodles bread rain plane taxi snow train 右边 爸爸的 三次 医生 跳舞 书包 画画 姐姐 药店 八点',
    'shirt apples2 rain tea cat cups3 books2 apples2 cup eggs3 shop home school hospital cinema 三楼 游泳 二楼 两个小时 第三题 酒店前面 慢一点儿 名字 奶奶 六点半',
    'books2 clock7 plane sun chair dumplings milk noodles water tea taxi phone computer tv train 老师 下雨了 第二名 两条 左边 同学 手 往右走 生日 去上课',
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

test('all spoken turns and questions match their transcript, pinyin and bundled MP3s', async (t) => {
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
