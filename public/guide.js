import { btn, esc, icon, modal, sound, zh } from './ui.js'

const guides = {
  121: {
    name: 'Chinese phonetics',
    title: 'One syllable, four tones',
    intro:
      'Play each recording and follow the pitch with your hand. Keep the vowel the same as you repeat it.',
    examples: [
      ['妈', 'mā', 'mother · high and level', 'ma1'],
      ['麻', 'má', 'hemp · rising', 'ma2'],
      ['马', 'mǎ', 'horse · low, then rising in isolation', 'ma3'],
      ['骂', 'mà', 'to scold · sharply falling', 'ma4'],
    ],
    tip: 'Compare má and mǎ. The second tone rises right away. The third starts lower and dips first.',
    action: 'tones',
    label: 'Practice tones',
  },
  123: {
    name: 'Chinese writing',
    title: 'Build a character stroke by stroke',
    intro:
      'Think of each character inside a square. Watch where each stroke begins and where it meets the others.',
    examples: [
      ['一', 'yī', 'one · draw from left to right', '一'],
      ['人', 'rén', 'person · sweep down to the left, then down to the right', '人'],
      ['大', 'dà', 'big · start with a horizontal stroke, then add the two sloping strokes', '大'],
    ],
    tip: 'Choose 大 and watch the three strokes. Trace it once, then try writing it from memory.',
    action: 'write',
    label: 'Choose a character',
  },
  107: {
    name: 'Chinese syntax',
    title: 'Who does what?',
    intro: 'Start with the person, add the action, then name the thing the action affects.',
    examples: [
      ['喝', 'hē', 'to drink', '喝'],
      ['我喝茶。', 'Wǒ hē chá.', 'I drink tea.'],
      ['我在家喝茶。', 'Wǒ zài jiā hē chá.', 'I drink tea at home.'],
    ],
    tip: 'In the last sentence, 在家 (zài jiā) tells you where. Put it before the action 喝茶 (hē chá). Try swapping tea for 水 (shuǐ), water.',
    action: 'sentence:107',
    label: 'Practice word order',
  },
  113: {
    name: 'Sentence patterns I',
    title: 'Ask a yes-or-no question',
    intro:
      'Keep the word order of a statement. Add the light, neutral-tone particle 吗 at the end.',
    examples: [
      ['吗', 'ma', 'question particle', '吗'],
      ['你是学生。', 'Nǐ shì xuéshēng.', 'You are a student.'],
      ['你是学生吗？', 'Nǐ shì xuéshēng ma?', 'Are you a student?'],
      ['你是不是学生？', 'Nǐ shì bu shì xuéshēng?', 'Are you a student or not?'],
    ],
    tip: 'The last example gives both choices inside the question. When you use 是不是, leave off 吗.',
    action: 'sentence:113',
    label: 'Practice sentence patterns',
  },
  115: {
    name: 'Introduction to Sinology',
    title: 'A person and a text',
    intro:
      'When a name appears in a reading, ask whether it refers to a person or a work. Chinese book titles often appear inside 《 》.',
    examples: [
      ['汉学', 'Hànxué', 'Sinology · the study of China', '汉学'],
      ['孔子', 'Kǒngzǐ', 'Confucius, a teacher and thinker'],
      ['《论语》', 'Lúnyǔ', 'The Analects, a collection of sayings and conversations'],
    ],
    tip: 'The Analects includes exchanges between Confucius and his students. As you read a passage, mark who asks the question and who replies.',
    action: 'concepts',
    label: 'Explore Sinology terms',
  },
}

function example([hanzi, pinyin, meaning, audio]) {
  return `<div class="result">
    ${audio ? zh(hanzi) : ''}
    <div class="grow">
      ${audio ? '' : '<div>' + zh(hanzi) + '</div>'}
      <span class="py">${esc(pinyin)}</span>
      <small>${esc(meaning)}</small>
    </div>
    ${audio ? sound(audio) : ''}
  </div>`
}

export function showGuide(code) {
  if (!Object.hasOwn(guides, code)) return
  const guide = guides[code]
  modal(
    guide.name,
    `
    <div class="left">
      <h2>${esc(guide.title)}</h2>
      <p>${esc(guide.intro)}</p>
      ${guide.examples.map(example).join('')}
    </div>
    <p class="help left">${esc(guide.tip)}</p>
    ${String(code) === '107' ? '<a class="secondary" href="#notebook/classes/sin107">Open textbooks &amp; study plan</a>' : ''}
    ${String(code) === '123' ? '<a class="secondary" href="#notebook/classes/books">Open textbook &amp; study plan</a>' : ''}
    <div class="control">${btn(guide.action, esc(guide.label) + icon('ArrowRight', 18))}</div>`,
  )
}
