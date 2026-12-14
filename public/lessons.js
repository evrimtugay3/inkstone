import {patternsTwo} from './level2-grammar.js'
import { lexicon } from './lexicon.js';
import { nextWords, extraWords } from './levels.js';

export const words = [...lexicon, ...nextWords, ...extraWords];

export const patterns = [
  { en: 'Are you a student?', tokens: ['你', '是', '学生', '吗'], end: '？', hint: 'Place 吗 at the end of a statement to turn it into a yes-or-no question.', course: 'SIN 113' },
  { en: 'I study Chinese.', tokens: ['我', '学', '中文'], end: '。', hint: 'Start with the learner, then the action, then the language.', course: 'SIN 107' },
  { en: 'I study Chinese too.', tokens: ['我', '也', '学', '中文'], end: '。', hint: 'Put 也 after the subject and before the verb.', course: 'SIN 113' },
  { en: 'She drinks tea.', tokens: ['她', '喝', '茶'], end: '。', hint: 'Place the drink after the verb 喝.', course: 'SIN 107' },
  { en: 'They are all students.', tokens: ['他们', '都', '是', '学生'], end: '。', hint: 'Place 都 after the group it describes and before 是.', course: 'SIN 113' },
  { en: 'We have books.', tokens: ['我们', '有', '书'], end: '。', hint: 'Use 有 between the people and what they have.', course: 'SIN 107' },
  { en: 'He is not a teacher.', tokens: ['他', '不', '是', '老师'], end: '。', hint: 'Place 不 immediately before 是 to make the statement negative.', course: 'SIN 113' },
  { en: 'I like apples.', tokens: ['我', '喜欢', '苹果'], end: '。', hint: 'The thing you like comes after 喜欢.', course: 'SIN 107' },
  { en: 'What is your name?', tokens: ['你', '叫', '什么', '名字'], end: '？', hint: 'Ask what someone is called with 叫 followed by 什么名字.', course: 'SIN 113' },
  { en: 'He wants to drink water.', tokens: ['他', '想', '喝', '水'], end: '。', hint: 'Put 想 before the action he wants to do.', course: 'SIN 107' },
  { en: 'What do you like to drink?', tokens: ['你', '喜欢', '喝', '什么'], end: '？', hint: 'Keep 什么 where the name of the drink would go.', course: 'SIN 113' },
  { en: 'She is my classmate.', tokens: ['她', '是', '我的', '同学'], end: '。', hint: 'State who she is with 是, then put the owner before the noun.', course: 'SIN 107' },
  { en: 'Is the teacher at school?', tokens: ['老师', '在', '学校', '吗'], end: '？', hint: 'Use 在 before the place and end the question with 吗.', course: 'SIN 113' },
  { en: 'The teacher likes reading books.', tokens: ['老师', '喜欢', '看', '书'], end: '。', hint: 'Put the activity 看书 after 喜欢 to say what the teacher enjoys.', course: 'SIN 107' },
  { en: 'Is he a student or not?', tokens: ['他', '是不是', '学生'], end: '？', hint: 'Use the affirmative-negative form 是不是 between the person and the noun.', course: 'SIN 113' },
  { en: 'My friend drinks milk.', tokens: ['我', '的', '朋友', '喝', '牛奶'], end: '。', hint: 'Build the subject first by joining 我 to 朋友 with 的.', course: 'SIN 107' },
  { en: 'I do not drink tea.', tokens: ['我', '不', '喝', '茶'], end: '。', hint: 'Place 不 directly before the action you are negating.', course: 'SIN 113' },
  { en: 'The students learn Chinese characters.', tokens: ['学生', '学', '汉字'], end: '。', hint: 'Start with 学生 for the learners, then use 学 for the action.', course: 'SIN 107' },
  { en: 'How many people are in your family?', tokens: ['你家', '有', '几', '个', '人'], end: '？', hint: 'Begin with the family, then use 有 followed by 几, the measure word 个 and the noun.', course: 'SIN 113' },
  { en: 'We would like a cup of tea.', tokens: ['我们', '想', '喝', '一杯', '茶'], end: '。', hint: 'Put 想 before the verb and the quantity 一杯 before the drink.', course: 'SIN 107' },
  ...patternsTwo,
];

export const concepts = [
  { hanzi: '汉学', pinyin: 'Hànxué', english: 'Sinology', note: 'The study of China through its languages, texts, history and cultures. A single inscription can raise questions in all four areas.' },
  { hanzi: '汉字', pinyin: 'Hànzì', english: 'Chinese characters', note: 'A character is a unit of writing. A word can contain several characters, as in 学生, meaning “student”.' },
  { hanzi: '甲骨文', pinyin: 'jiǎgǔwén', english: 'Oracle bone script', note: 'Many surviving examples record questions put to ancestors or spirits during the late Shang dynasty. They were carved on animal bones and turtle shells.' },
  { hanzi: '金文', pinyin: 'jīnwén', english: 'Bronze inscriptions', note: 'Inscriptions on bronze vessels can record gifts, appointments and rituals. The vessel itself helps us understand the setting of the text.' },
  { hanzi: '文言文', pinyin: 'wényánwén', english: 'Literary Chinese', note: 'A written tradition based on the language of early Chinese texts. Writers continued to use it for centuries as spoken varieties changed.' },
  { hanzi: '白话文', pinyin: 'báihuàwén', english: 'Vernacular Chinese', note: 'Writing that draws on everyday speech. Vernacular stories and novels circulated long before this style became common in modern education.' },
  { hanzi: '孔子', pinyin: 'Kǒngzǐ', english: 'Confucius', note: 'A teacher and thinker from the state of Lu. His conversations with students explore learning, conduct and relationships.' },
  { hanzi: '论语', pinyin: 'Lúnyǔ', english: 'The Analects', note: 'A collection of short sayings and exchanges attributed to Confucius and his disciples. When reading a passage, notice who asks the question and who replies.' },
];
