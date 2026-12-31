// Textbooks sometimes introduce a different sense from the syllabus or
// library. Preserve the old keys for those cards and their review history.
const senses = [
  ['地', '地', 'dì', 'ground', 'Noun', 'ground', '地上有水。', 'There is water on the ground.'],
  ['种', '種', 'zhǒng', 'kind, type', 'Measure word', 'kind', '两种茶', 'two kinds of tea'],
  ['名', '名', 'míng', 'name', 'Noun', 'name', '中文名', 'Chinese name'],
  ['块', '塊', 'kuài', 'piece, chunk', 'Measure word', 'piece', '一块蛋糕', 'a piece of cake'],
  ['中', '中', 'zhōng', 'middle', 'Noun', 'middle', '中间', 'the middle'],
  ['天', '天', 'tiān', 'sky, day', 'Noun', 'sky', '蓝天', 'blue sky'],
  ['日', '日', 'rì', 'sun, day', 'Noun', 'sun', '日出', 'sunrise'],
  ['月', '月', 'yuè', 'moon, month', 'Noun', 'moon', '月光', 'moonlight'],
  ['想', '想', 'xiǎng', 'to think, to miss', 'Verb', 'miss', '我想家了。', 'I miss home.'],
  ['座', '座', 'zuò', 'seat', 'Noun', 'seat', '请入座。', 'Please take your seat.'],
  ['可', '可', 'kě', 'can, may', 'Modal verb', 'can', '不可停车。', 'Parking is not allowed.'],
  ['场', '場', 'chǎng', 'open space, field', 'Noun', 'field', '运动场', 'sports field'],
  [
    '会',
    '會',
    'huì',
    'likely to, will',
    'Modal verb',
    'will',
    '明天会下雨。',
    'It will rain tomorrow.',
  ],
  [
    '给',
    '給',
    'gěi',
    'to or for someone',
    'Preposition',
    'for',
    '给妈妈买花',
    'buy flowers for Mom',
  ],
  ['还', '還', 'hái', 'fairly', 'Adverb', 'fairly', '还不错。', 'Fairly good.'],
  [
    '准备',
    '準備',
    'zhǔnbèi',
    'to plan to',
    'Verb',
    'plan',
    '你准备去哪儿？',
    'Where do you plan to go?',
  ],
]

export const courseWords = senses.map(
  ([hanzi, traditional, pinyin, english, pos, sense, example, translation]) => ({
    hanzi,
    traditional,
    pinyin,
    english,
    pos,
    example,
    translation,
    topic: 'Course vocabulary',
    entryKey: hanzi + '~' + sense,
    usage: '',
  }),
)
const courseKeys = new Map(courseWords.map((w) => [w.hanzi + ':' + w.english, w.entryKey]))
courseKeys.set('给:to, for', '给~for')
const split = new Set(courseWords.map((w) => w.hanzi))
export const isCourseHomograph = (hanzi) => split.has(hanzi)
export function courseWordKey(hanzi, pinyin, english) {
  if (hanzi === '过' && pinyin === 'guo') return '过~351'
  if (hanzi === '只' && pinyin === 'zhǐ') return '只~only'
  return courseKeys.get(hanzi + ':' + english) ?? hanzi
}
