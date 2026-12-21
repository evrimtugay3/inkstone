import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { hasRecording, play } from '../public/audio.js'
import { listeningExtra } from '../public/exam1-listening-extra.js'
import { listeningPapers } from '../public/exam-listening.js'
import { listeningTwo } from '../public/exam2-listening.js'
import { headwords } from '../public/lexicon.js'

const vocabulary = new Map(headwords)
const questions = listeningExtra.flat()
const pictures = new Set(
  Array.from(
    readFileSync(new URL('../src/exam-art.tsx', import.meta.url), 'utf8').matchAll(/^  (\w+): '/gm),
    (m) => m[1],
  ),
)
const strip = (s) => s.replace(/[\s\p{P}]+/gu, '')
// Check connected-speech pinyin independently of tone sandhi and word spacing.
const sounds = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/u\u0308/g, 'v')
    .replace(/[^a-z]/g, '')
function canSpell(text, syllables) {
  if (!text) return syllables.length === 0
  for (const [word, py] of headwords) {
    if (!text.startsWith(word)) continue
    const pattern = sounds(py)
    if (
      syllables.startsWith(pattern) &&
      canSpell(text.slice(word.length), syllables.slice(pattern.length))
    )
      return true
  }
  return false
}

test('seven additional HSK 1 listening papers have 140 unique scripts and 140 distinct focus words', () => {
  assert.equal(listeningExtra.length, 7)
  assert.equal(questions.length, 140)
  const previous = new Set([...listeningPapers, ...listeningTwo].flat().map((q) => strip(q.prompt)))
  const seen = new Set()
  for (const q of questions) {
    const key = strip(q.prompt)
    assert.ok(!previous.has(key), q.prompt)
    assert.ok(!seen.has(key), q.prompt)
    seen.add(key)
    assert.ok(vocabulary.has(q.focus), q.focus)
    assert.ok(q.audio.flat().includes(q.focus), q.focus)
    assert.match(q.explanation, /[A-Za-z]{3}/)
    assert.ok(q.explanation.length > 35, q.prompt)
  }
  assert.equal(new Set(questions.map((q) => q.focus)).size, 140)
})

test('HSK 1 tests 04–10 keep picture banks together and give one unambiguous key per item', () => {
  const keys = [
    'tea computer books3 cat eggs2 在医院。 我叫小雨。 在中国。 她喜欢唱歌。 今天不忙。 tv phone dog apples3 milk 晚上 爸爸 弟弟的 两个人 儿子',
    'clock7 clock830 cups3 egg dumplings 下午有时间。 二十分钟。 星期三。 十二月。 明年七岁。 eggs2 rice train clock3 cat 四点 七点十分 八岁 九月 星期六',
    'buns apple apples2 tea shirt 三块钱。 十元。 我想买茶。 有，五元。 这个便宜。 dumplings bread noodles water buns 一百元 一千元 面包 衣服 妹妹的',
    'school book clock830 table books2 是，我们是同学。 我弟弟。 我坐车去。 听见了。 十点半。 phone chair school bookshop computer 十个 学校 上午 五个 两本',
    'taxi bookshop rain plane cinema 在学校前边。 会，我会开。 我去了中国。 坐飞机。 三个人。 train hospital shop taxi home 下雨 学校外 二月 医院前边 坐飞机',
    'chair snow dog milk bread 是我的。 对，九点零五分。 在学校后边。 给我爸爸。 认识，他是我老师。 hospital tv bread cinema milk 小雨 老师 车上 书店 哥哥和弟弟',
    'books2 eggs3 tea snow cat 可以，您坐吧。 给我妈妈。 很好看。 好，我来读。 我要喝水。 cup shirt chair dog apples2 在家 一个 同学 吃饭 明天',
  ]
  listeningExtra.forEach((paper, i) => {
    assert.equal(paper.length, 20)
    assert.deepEqual(
      paper.map((q) => q.choices[q.answer].text),
      keys[i].split(' '),
    )
    const bank = paper.slice(10, 15)
    for (const q of bank) assert.deepEqual(q.choices, bank[0].choices)
    assert.equal(new Set(bank.map((q) => q.answer)).size, 5)
    for (const letter of [0, 1, 2]) {
      assert.equal(paper.filter((q) => q.choices.length === 3 && q.answer === letter).length, 5)
    }
    paper.forEach((q, j) => {
      assert.equal(q.audio.length, j < 10 ? 1 : j < 15 ? 2 : 3)
      assert.equal(q.choices.length, j >= 10 && j < 15 ? 6 : 3)
      assert.equal(new Set(q.choices.map((c) => c.text)).size, q.choices.length)
      if ((j >= 5 && j < 10) || j >= 15) assert.match(q.prompt, /？$/)
      for (const { text, py } of q.choices) {
        if (j < 5 || (j >= 10 && j < 15)) {
          assert.equal(py, '')
          assert.ok(pictures.has(text), text)
        } else {
          assert.ok(canSpell(strip(text), sounds(py)), text + ' ' + py)
        }
      }
    })
  })
})

test('new listening transcripts, pinyin, translations and bundled recordings agree', async (t) => {
  const tokens = new Set()
  for (const q of questions) {
    const lines = q.prompt.split('\n'),
      py = q.py.split('\n'),
      en = q.english.split('\n')
    for (const list of [lines, py, en]) assert.equal(list.length, q.audio.length)
    q.audio.forEach((words, i) => {
      const spoken = words.map((token) => {
        tokens.add(token)
        assert.ok(vocabulary.has(token), token + ' in ' + q.prompt)
        return vocabulary.get(token)
      })
      assert.equal(words.join(''), strip(lines[i]))
      assert.equal(sounds(spoken.join('')), sounds(py[i]), lines[i])
      assert.match(py[i].normalize('NFD'), /[\u0300\u0301\u0304\u030c]/)
      assert.match(en[i], /[a-z]/)
    })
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
  for (const token of tokens) {
    assert.ok(hasRecording(token), token)
    assert.ok(await play(token), token)
    assert.match(url, /\/audio\/[a-z0-9-]+\.mp3$/)
    assert.ok(statSync(new URL(url)).size > 0, token)
  }
})
