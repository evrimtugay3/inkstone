import { level2Headwords } from './level2-list.js'
import { rowsA } from './level2-a.js'
import { rowsB } from './level2-b.js'
import { headwords } from './lexicon.js'

// HSK 2.0, Level 1. Chinese Testing International, 2015 vocabulary list.
// https://admin.chinesetest.cn/userfiles/file/HSK/HSK-2015.xlsx
// First sheet, rows 2–151. 喂（叹词） is stored as 喂, with its POS on the card.
// This list is independent of the level numbers in the current syllabus.
export const legacy = [
  '爱', '八', '爸爸', '杯子', '北京', '本', '不', '不客气', '菜', '茶',
  '吃', '出租车', '打电话', '大', '的', '点', '电脑', '电视', '电影', '东西',
  '都', '读', '对不起', '多', '多少', '儿子', '二', '饭店', '飞机', '分钟',
  '高兴', '个', '工作', '狗', '汉语', '好', '号', '喝', '和', '很',
  '后面', '回', '会', '几', '家', '叫', '今天', '九', '开', '看',
  '看见', '块', '来', '老师', '了', '冷', '里', '六', '妈妈', '吗',
  '买', '猫', '没关系', '没有', '米饭', '名字', '明天', '哪', '哪儿', '那',
  '呢', '能', '你', '年', '女儿', '朋友', '漂亮', '苹果', '七', '前面',
  '钱', '请', '去', '热', '人', '认识', '三', '商店', '上', '上午',
  '少', '谁', '什么', '十', '时候', '是', '书', '水', '水果', '睡觉',
  '说', '四', '岁', '他', '她', '太', '天气', '听', '同学', '喂',
  '我', '我们', '五', '喜欢', '下', '下午', '下雨', '先生', '现在', '想',
  '小', '小姐', '些', '写', '谢谢', '星期', '学生', '学习', '学校', '一',
  '一点儿', '衣服', '医生', '医院', '椅子', '有', '月', '再见', '在', '怎么',
  '怎么样', '这', '中国', '中午', '住', '桌子', '字', '昨天', '坐', '做',
]

// Existing cards keep their character keys. Homographs need independent
// schedules, bookmarks and notes even though they look the same.
export function wordKey(word) {
  return word.entryKey || word.hanzi
}
export const senseKeys = { 336: '点~336', 351: '过~351', 358: '花~358' }
export const isSense = (h) => ['点', '花', '过'].includes(h)
const rows = [...rowsA, ...rowsB]
export const nextWords = level2Headwords.map(([hanzi, pinyin], i) => {
  const [word, traditional, pos, english, example, translation, usage, examplePy, topic] = rows[i]
  if (word !== hanzi) throw Error('HSK 2 row mismatch at ' + (301 + i))
  const entryKey = senseKeys[301 + i]
  return {
    hanzi, pinyin, traditional, pos, english, example, translation, usage, examplePy, topic,
    ...(entryKey ? { entryKey } : {}),
  }
})

// 杯 is a measure word in the grammar outline (p. 383). The vocabulary list
// includes 杯子 separately. 北京 and 小姐 complete the legacy deck.
export const extraWords = [
  { hanzi: '杯', pinyin: 'bēi', english: 'cupful, glassful', example: '请给我一杯水。', translation: 'Please give me a glass of water.', topic: 'Food & drink', traditional: '杯', pos: 'Measure word', usage: '一杯水' },
  { hanzi: '北京', pinyin: 'Běijīng', english: 'Beijing', example: '我在北京学汉语。', translation: 'I study Chinese in Beijing.', topic: 'Getting around', traditional: '北京', pos: 'Place name', usage: '去北京' },
  { hanzi: '小姐', pinyin: 'xiǎojiě', english: 'Miss (title)', example: '王小姐，您好！', translation: 'Hello, Miss Wang!', topic: 'People and titles', traditional: '小姐', pos: 'Title', usage: 'Use after a family name. 女士 is a more formal alternative.' },
]

/** @type {Record<string, number>} */
export const levels = Object.fromEntries([
  ...headwords.map(([hanzi]) => [hanzi, 1]),
  ...nextWords.map((w) => [wordKey(w), 2]),
])
