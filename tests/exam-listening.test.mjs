import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import test from 'node:test'
import { hasRecording } from '../public/audio.js'
import { listeningPapers } from '../public/exam-listening.js'
import { headwords } from '../public/lexicon.js'

const pronunciation = new Map(headwords)
const pictures = new Set(
  'apple apples2 apples3 book books2 books3 egg eggs2 eggs3 cup cups2 cups3 tea water milk rice noodles dumplings bread buns cat dog plane train taxi phone computer tv chair table shirt rain snow sun clock7 clock830 clock3 home school hospital cinema shop bookshop'.split(
    ' ',
  ),
)
const removePunctuation = (s) => s.replace(/\p{P}/gu, '')
// Allow neutral tones and tone changes in connected speech. Keep ü distinct.
const spelling = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/u\u0308/g, 'v')
    .replace(/[^a-z]/g, '')
const fields = [
  'prompt',
  'py',
  'english',
  'choices',
  'answer',
  'explanation',
  'focus',
  'audio',
].sort()

test('three distinct listening papers each follow the four five-item sections', () => {
  assert.equal(listeningPapers.length, 3)
  assert.equal(new Set(listeningPapers.flat().map((q) => q.prompt)).size, 60)
  for (const paper of listeningPapers) {
    assert.equal(paper.length, 20)
    paper.forEach((q, i) => {
      const picture = i < 5 || (i >= 10 && i < 15)
      assert.deepEqual(Object.keys(q).sort(), fields)
      assert.ok(q.explanation.length > 35 && /[a-z]/.test(q.explanation), q.prompt)
      assert.equal(q.choices.length, i >= 10 && i < 15 ? 6 : 3)
      assert.equal(new Set(q.choices.map((c) => c.text)).size, q.choices.length)
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length)
      for (const choice of q.choices) {
        assert.deepEqual(Object.keys(choice).sort(), ['py', 'text'])
        if (picture) {
          assert.equal(choice.py, '')
          assert.ok(pictures.has(choice.text), choice.text)
        } else {
          assert.match(choice.text, /\p{Script=Han}/u)
          assert.match(choice.py, /\p{Script=Latin}/u)
        }
      }
      if (i < 10) assert.equal(q.audio.length, 1)
      else if (i < 15) assert.equal(q.audio.length, 2)
      else assert.ok(q.audio.length === 2 || q.audio.length === 3)
      if ((i >= 5 && i < 10) || i >= 15) assert.match(q.prompt, /？$/)
      if (i >= 15)
        assert.ok(
          q.prompt
            .split('\n')
            .slice(0, -1)
            .every((s) => s.endsWith('。')),
        )
    })
  }
})

test('each line can play from bundled HSK 1 clips in transcript and pinyin order', () => {
  const checked = new Set()
  for (const q of listeningPapers.flat()) {
    assert.ok(pronunciation.has(q.focus), q.focus)
    assert.ok(q.audio.flat().includes(q.focus), q.prompt)
    const lines = q.prompt.split('\n'),
      py = q.py.split('\n'),
      en = q.english.split('\n')
    for (const list of [lines, py, en]) assert.equal(list.length, q.audio.length, q.prompt)
    q.audio.forEach((tokens, index) => {
      assert.ok(tokens.length)
      assert.equal(tokens.join(''), removePunctuation(lines[index]))
      assert.equal(py[index], py[index].normalize('NFC'))
      assert.match(py[index].normalize('NFD'), /[\u0300\u0301\u0304\u030c]/)
      assert.match(en[index], /[a-z]/)
      for (const token of tokens) {
        assert.ok(pronunciation.has(token), token)
        assert.ok(hasRecording(token), token)
        if (!checked.has(token)) {
          const file = [...token].map((c) => c.codePointAt(0).toString(16)).join('-')
          assert.ok(
            statSync(new URL('../public/audio/' + file + '.mp3', import.meta.url)).size > 0,
            token,
          )
          checked.add(token)
        }
      }
      assert.equal(
        spelling(py[index]),
        spelling(tokens.map((t) => pronunciation.get(t)).join('')),
        lines[index],
      )
    })
  }
})

test('all printed Chinese options and their pinyin can be read using level-one vocabulary', () => {
  const forms = headwords.map(([hanzi, py]) => [hanzi, spelling(py)])
  function matches(text, py) {
    if (!text) return !py
    return forms.some(
      ([w, p]) =>
        text.startsWith(w) && py.startsWith(p) && matches(text.slice(w.length), py.slice(p.length)),
    )
  }
  for (const { choices } of listeningPapers.flat()) {
    for (const { text, py } of choices) {
      if (py) assert.ok(matches(removePunctuation(text), spelling(py)), text + ' ' + py)
    }
  }
})

test('each dialogue bank has the same six pictures in order, five distinct answers and one distractor', () => {
  for (const paper of listeningPapers) {
    const bank = paper.slice(10, 15)
    for (const item of bank) assert.deepEqual(item.choices, bank[0].choices)
    const used = new Set(bank.map((q) => q.answer))
    assert.equal(used.size, 5)
    assert.equal(bank[0].choices.filter((_, i) => !used.has(i)).length, 1)
  }
})

test('answer keys preserve the intended detail even when an item mentions several numbers or people', () => {
  const expected = [
    'books2 apple train eggs3 clock7 我妈妈。 六点半。 十二块。 我想喝水。 可以，请坐。 milk noodles tea dumplings rice 七点 桌子下 一个 医院 明天',
    'cups2 books3 clock830 cat plane 我住在中国。 她六岁了。 今天星期五。 我坐出租车去。 会，我会写一些。 cinema school home hospital bookshop 看电影 两本 爸爸的 下雨了。 太贵了。',
    'apples2 shirt bread clock3 eggs2 三月八号。 是我的。 在桌子上。 很好吃。 四口人。 phone cup tv chair computer 三点 妹妹 椅子上 坐飞机 星期四',
  ]
  listeningPapers.forEach((paper, index) => {
    assert.deepEqual(
      paper.map((q) => q.choices[q.answer].text),
      expected[index].split(' '),
    )
    const three = paper.filter((q) => q.choices.length === 3)
    for (const answer of [0, 1, 2]) assert.equal(three.filter((q) => q.answer === answer).length, 5)
  })
})
