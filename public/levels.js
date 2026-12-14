// HSK 3.0 syllabus, published November 2025, effective July 2026.
// Vocabulary, printed pages 77–84 and 86–88. Page references use the printed numbering.
// https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf
// 点 is the time measure in entry 33. 杯 alone is distinct from 杯子 and omitted.
export const levels = {
  '不': 1, '茶': 1, '吃': 1, '大学': 1, '的': 1, '点': 1, // p. 77
  '都': 1, '对不起': 1, '分钟': 1, '汉字': 1, '好': 1, '喝': 1, '很': 1, // p. 78
  '家': 1, '叫': 1, '今天': 1, '看': 1, '老师': 1, '吗': 1, '没关系': 1, // p. 79
  '米饭': 1, '名字': 1, '明天': 1, '呢': 1, '你': 1, '你好': 1, '牛奶': 1, '朋友': 1, '苹果': 1, // p. 80
  '请': 1, '人': 1, '上午': 1, '谁': 1, '什么': 1, '是': 1, '书': 1, '水': 1, '他': 1, // p. 81
  '他们': 1, '她': 1, '天': 1, '同学': 1, '我': 1, '我们': 1, '喜欢': 1, '下午': 1, '现在': 1, '想': 1, // p. 82
  '谢谢': 1, '星期': 1, '学': 1, '学生': 1, '学校': 1, '也': 1, '有': 1, '再见': 1, '在': 1, // p. 83
  '中文': 1, '昨天': 1, // p. 84
  '教室': 2, '介绍': 2, '咖啡': 2, '开始': 2, '考试': 2, '可能': 2, '快': 2, '快乐': 2, '累': 2, // p. 86
  '旁边': 2, '生日': 2, // p. 87
  '题': 2, // p. 88
};

export const nextWords = [
  { hanzi: '教室', pinyin: 'jiàoshì', english: 'classroom', example: '老师在教室里。', translation: 'The teacher is in the classroom.', topic: 'HSK 2' },
  { hanzi: '介绍', pinyin: 'jièshào', english: 'to introduce', example: '请介绍一下你的朋友。', translation: 'Please introduce your friend.', topic: 'HSK 2' },
  { hanzi: '咖啡', pinyin: 'kāfēi', english: 'coffee', example: '你喝茶还是咖啡？', translation: 'Would you like tea or coffee?', topic: 'HSK 2' },
  { hanzi: '开始', pinyin: 'kāishǐ', english: 'to begin', example: '我们现在开始吧。', translation: 'Let’s begin now.', topic: 'HSK 2' },
  { hanzi: '考试', pinyin: 'kǎoshì', english: 'exam', example: '明天有中文考试。', translation: 'There is a Chinese exam tomorrow.', topic: 'HSK 2' },
  { hanzi: '可能', pinyin: 'kěnéng', english: 'might, may', example: '他今天可能不来。', translation: 'He might not come today.', topic: 'HSK 2' },
  { hanzi: '快', pinyin: 'kuài', english: 'fast, quick', example: '你说得太快了。', translation: 'You are speaking too fast.', topic: 'HSK 2' },
  { hanzi: '快乐', pinyin: 'kuàilè', english: 'happy', example: '祝你生日快乐！', translation: 'Happy birthday to you!', topic: 'HSK 2' },
  { hanzi: '累', pinyin: 'lèi', english: 'tired', example: '你今天累吗？', translation: 'Are you tired today?', topic: 'HSK 2' },
  { hanzi: '旁边', pinyin: 'pángbiān', english: 'beside, next to', example: '她坐在我旁边。', translation: 'She is sitting next to me.', topic: 'HSK 2' },
  { hanzi: '生日', pinyin: 'shēngrì', english: 'birthday', example: '你的生日是几月几号？', translation: 'When is your birthday?', topic: 'HSK 2' },
  { hanzi: '题', pinyin: 'tí', english: 'question, problem', example: '这道题很难。', translation: 'This question is difficult.', topic: 'HSK 2' },
];
