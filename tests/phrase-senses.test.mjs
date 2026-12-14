import test from 'node:test'
import assert from 'node:assert/strict'
import { hasRecording } from '../public/audio.js'
import { words } from '../public/lessons.js'
import { wordKey } from '../public/levels.js'
import { grammarNotes, translatePhrase, phraseWordKeys } from '../public/phrases.js'

test('course examples preserve display text and select the correct study and recording keys', () => {
  for (const [text, token, expected, meaning] of [
    ['现在三点。', '点', '点', 'o’clock'],
    ['我们点了两个菜。', '点', '点~336', 'to order food or drinks'],
    ['你想在哪儿过生日？', '过', '过', 'to spend time, to celebrate'],
    ['你吃过中国菜吗？', '过', '过~351', 'past experience marker'],
    ['我买书花了三十元。', '花', '花', 'to spend money or time'],
    ['桌子上的花真漂亮。', '花', '花~358', 'flower'],
  ]) {
    const phrase = translatePhrase(text, 'zh')
    const original = [...phrase.tokens]
    const keys = phraseWordKeys(phrase.tokens)
    const key = keys[phrase.tokens.indexOf(token)]
    assert.equal(key, expected, text)
    assert.equal(words.find(w => wordKey(w) === key)?.english, meaning)
    assert.ok(keys.every(hasRecording), text)
    assert.deepEqual(phrase.tokens, original)
    assert.equal(phrase.tokens.join(''), text.replace(/[。？]/gu, ''))
    assert.deepEqual(phraseWordKeys(translatePhrase(phrase.english, 'en').tokens), keys)
  }
})

test('neutral 过 survives grammar generation and a saved sentence round trip', () => {
  for (const text of ['你吃过这个菜吗？', '我没有去过中国', '我去过中国两次。']) {
    const phrase = translatePhrase(text, 'zh')
    assert.match(phrase.pinyin, /\bguo\b/u)
    const saved = JSON.parse(JSON.stringify(phrase.tokens))
    assert.equal(phraseWordKeys(saved)[saved.indexOf('过')], '过~351')
  }
  assert.equal(phraseWordKeys(['你', '去', '过', '生日'])[2], '过')
  assert.deepEqual(phraseWordKeys(['你', '看', '過', '吗', '？']), ['你', '看', '过~351', '吗', '？'])
  assert.deepEqual(phraseWordKeys(['八', '点', '了']), ['八', '点', '了'])
  assert.equal(phraseWordKeys(['这', '花', '多', '漂亮', '啊'])[1], '花~358')
  assert.deepEqual(phraseWordKeys(['过来', '过去', '过年', '一点儿']), ['过来', '过去', '过年', '一点儿'])
})

test('experience notes distinguish the particle from birthdays and direction', () => {
  const experience = (s) => grammarNotes(s).some(({ pattern }) => pattern === 'Verb + 过 + object')
  assert.equal(experience('我去过中国两次。'), true)
  assert.equal(experience('你吃过这个菜吗？'), true)
  assert.equal(experience('你想在哪儿过生日？'), false)
  assert.equal(experience('他走过那座桥。'), false)
})
