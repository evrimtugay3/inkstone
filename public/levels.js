import {headwords} from './lexicon.js'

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

// HSK 3.0, Level 2, selected entries on printed pp. 85–88.
// See lexicon.js for the syllabus source and the full Level 1 vocabulary.
export const nextWords = [
  { hanzi: '教室', pinyin: 'jiàoshì', english: 'classroom', example: '老师在教室里。', translation: 'The teacher is in the classroom.', topic: 'HSK 2', traditional: '教室', pos: 'Noun', usage: '一间教室' },
  { hanzi: '介绍', pinyin: 'jièshào', english: 'to introduce', example: '请介绍一下你的朋友。', translation: 'Please introduce your friend.', topic: 'HSK 2', traditional: '介紹', pos: 'Verb', usage: '介绍一下' },
  { hanzi: '咖啡', pinyin: 'kāfēi', english: 'coffee', example: '你喝茶还是咖啡？', translation: 'Would you like tea or coffee?', topic: 'HSK 2', traditional: '咖啡', pos: 'Noun', usage: '一杯咖啡' },
  { hanzi: '开始', pinyin: 'kāishǐ', english: 'to begin', example: '我们现在开始吧。', translation: 'Let’s begin now.', topic: 'HSK 2', traditional: '開始', pos: 'Verb', usage: '开始上课' },
  { hanzi: '考试', pinyin: 'kǎoshì', english: 'exam', example: '明天有中文考试。', translation: 'There is a Chinese exam tomorrow.', topic: 'HSK 2', traditional: '考試', pos: 'Noun', usage: '一次考试' },
  { hanzi: '可能', pinyin: 'kěnéng', english: 'might, may', example: '他今天可能不来。', translation: 'He might not come today.', topic: 'HSK 2', traditional: '可能', pos: 'Modal verb', usage: 'Place 可能 before a verb or its negative.' },
  { hanzi: '快', pinyin: 'kuài', english: 'fast, quick', example: '你说得太快了。', translation: 'You are speaking too fast.', topic: 'HSK 2', traditional: '快', pos: 'Adjective / adverb', usage: '说得快 means “speak fast”.' },
  { hanzi: '快乐', pinyin: 'kuàilè', english: 'happy', example: '祝你生日快乐！', translation: 'Happy birthday to you!', topic: 'HSK 2', traditional: '快樂', pos: 'Adjective', usage: '生日快乐' },
  { hanzi: '累', pinyin: 'lèi', english: 'tired', example: '你今天累吗？', translation: 'Are you tired today?', topic: 'HSK 2', traditional: '累', pos: 'Adjective', usage: '有点儿累' },
  { hanzi: '旁边', pinyin: 'pángbiān', english: 'beside, next to', example: '她坐在我旁边。', translation: 'She is sitting next to me.', topic: 'HSK 2', traditional: '旁邊', pos: 'Location', usage: '学校旁边 means “next to the school”.' },
  { hanzi: '生日', pinyin: 'shēngrì', english: 'birthday', example: '你的生日是几月几号？', translation: 'When is your birthday?', topic: 'HSK 2', traditional: '生日', pos: 'Noun', usage: '我的生日' },
  { hanzi: '题', pinyin: 'tí', english: 'question, problem', example: '这道题很难。', translation: 'This question is difficult.', topic: 'HSK 2', traditional: '題', pos: 'Noun', usage: '一道题' },
  { hanzi: '后面', pinyin: 'hòumiàn', english: 'behind, at the back', example: '学校后面有一家书店。', translation: 'There is a bookshop behind the school.', topic: 'Position', traditional: '後面', pos: 'Location', usage: 'Place 后面 after the reference point.' },
  { hanzi: '前面', pinyin: 'qiánmiàn', english: 'in front, ahead', example: '我在书店前面等你。', translation: 'I’ll wait for you in front of the bookshop.', topic: 'Position', traditional: '前面', pos: 'Location', usage: 'Place 前面 after the reference point.' },
]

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
  ...nextWords.map(({hanzi}) => [hanzi, 2]),
])
