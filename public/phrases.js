import { voiceSets } from './voices.js'
import { onlyAdverb } from './editions.js'
import { patterns, words } from './lessons.js'
import { isSense, senseKeys, wordKey } from './levels.js'
import { readings } from './readings.js'
import { grammar } from './material.js'
import { grammarBank } from './grammar-bank.js'
import { usageItems } from './usage.js'
import { lessons as sin107One } from './sin107-1.js'
import { lessons as sin107Two } from './sin107-2.js'
import { courseWords } from './course-words.js'

// This is a phrasebook. Match whole utterances only. Unknown words never turn
// into guesses by stitching together a string of dictionary glosses.
const zhKey = (s) => s.normalize('NFKC').replace(/[\s\p{P}]/gu, '')
function enKey(text) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’‘ʼ]/g, "'")
    .replace(/[“”".,!?;:—–]/g, ' ')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\b(we|you|they)'re\b/g, '$1 are')
    .replace(/\b(he|she|it|what|where|who|how|when|that|there)'s\b/g, '$1 is')
    .replace(/\b(i|you|he|she|we|they)'d\s+like\b/g, '$1 would like')
    .replace(/\b(i|you|we|they)'ve\b/g, '$1 have')
    .replace(/\b(i|you|he|she|we|they)'ll\b/g, '$1 will')
    .replace(/\b(can't|cannot)\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\b(do|does|did|is|are|was|were|have|has|could|would)n't\b/g, '$1 not')
    .replace(/\bthe closest\b/g, 'the nearest')
    .replace(/\s+/g, ' ')
    .trim()
}
const initial = (s) => s.slice(0, 1).toUpperCase() + s.slice(1)

// Keep the printed sentence and its stored tokens intact. Resolve only the
// study keys used for cards, the word breakdown and local pronunciation.
const examplesBySense = new Map(
  [...words.filter((w) => isSense(w.hanzi)), ...courseWords].map((w) => [zhKey(w.example), w]),
)
const courseReadings = new Map(courseWords.map((w) => [wordKey(w), w.pinyin]))
const experienceVerbs = new Set(
  '吃 去 来 看 听 说 读 学 学习 喝 买 坐 见 见面 到 住 玩 做 用 写 穿 打 开 旅游 游泳 参加 试 唱 上 见到 看见 听说'.split(
    ' ',
  ),
)
/** @param {string[]} tokens @returns {string[]} */
export function phraseWordKeys(tokens) {
  const example = examplesBySense.get(zhKey(tokens.join('')))
  return tokens.map((token, i) => {
    const word = token === '過' ? '过' : token === '點' ? '点' : token
    if (onlyAdverb(tokens, i)) return '只~only'
    if (example?.hanzi === word) return wordKey(example)
    const prev = tokens[i - 1] ?? ''
    const next = tokens[i + 1] ?? ''
    if (word === '地' && next === '上') return '地~ground'
    if (word === '种' && numbers.test(prev)) return '种~kind'
    if (word === '会' && ['下雨', '下雪'].includes(next)) return '会~will'
    if (word === '给' && (tokens.includes('打电话') || tokens.includes('电话'))) return '给~for'
    if (word === '还' && next === '不错') return '还~fairly'
    if (!isSense(word)) return token
    if (
      word === '过' &&
      (experienceVerbs.has(prev) || (prev === '游' && next === '泳')) &&
      !['生日', '年', '节'].includes(next)
    )
      return senseKeys[351]
    if (
      word === '点' &&
      !/[几一二三四五六七八九十两0-9]$/u.test(prev) &&
      ['菜', '咖啡', '茶', '饭', '了', '一', '两', '什么'].includes(next)
    )
      return senseKeys[336]
    if (
      word === '花' &&
      (['的', '这', '那', '这些', '那些', '买', '卖', '送', '画', '看', '种', '朵', '束'].includes(
        prev,
      ) ||
        ['漂亮', '好看', '开', '很', '真'].includes(next))
    )
      return senseKeys[358]
    return word
  })
}

// Keep these names and compounds together even when a dictionary would split
// them or give an unrelated sense (e.g. 小林 as a Japanese surname).
const phraseTerms = new Map(
  Object.entries({
    小林: ['Xiǎo Lín', 'Xiao Lin'],
    小李: ['Xiǎo Lǐ', 'Xiao Li'],
    小王: ['Xiǎo Wáng', 'Xiao Wang'],
    林安: ['Lín Ān', 'Lin An'],
    王: ['Wáng', 'Wang, a family name'],
    李: ['Lǐ', 'Li, a family name'],
    〇: ['líng', 'zero'],
    每天: ['měitiān', 'every day'],
    报纸: ['bàozhǐ', 'newspaper'],
    常: ['cháng', 'often'],
    常常: ['chángcháng', 'often'],
    以后: ['yǐhòu', 'after, later'],
    面条: ['miàntiáo', 'noodles'],
    自行车: ['zìxíngchē', 'bicycle'],
    个个: ['gègè', 'each and every one'],
    天天: ['tiāntiān', 'every day'],
    看看: ['kànkan', 'to take a look'],
    白: ['bái', 'white'],
    先: ['xiān', 'first'],
    问问: ['wènwen', 'to ask briefly'],
    下雪: ['xià xuě', 'to snow'],
    台: ['tái', 'measure word for machines'],
    支: ['zhī', 'measure word for pens and pencils'],
    铅笔: ['qiānbǐ', 'pencil'],
    路口: ['lùkǒu', 'intersection'],
    窗户: ['chuānghu', 'window'],
    上海: ['Shànghǎi', 'Shanghai'],
    上车: ['shàng chē', 'to get on board'],
    香蕉: ['xiāngjiāo', 'banana'],
    入: ['rù', 'to enter'],
    停: ['tíng', 'to stop'],
  }),
)

// A handful of names are missing from the ordinary vocabulary cards.
// Keep their standalone English lookups useful if the full worker is offline.
export function courseName(text) {
  for (const [hanzi, [pinyin, english]] of phraseTerms) {
    if (hanzi.length < 2 || !/^[A-Z]/.test(english)) continue
    if (text === hanzi || text.toLowerCase() === english.toLowerCase())
      return { hanzi, traditional: hanzi, pinyin, english, contextual: true }
  }
}

// Additional readings needed by the course examples. Each phrase with a known
// word boundary (e.g. a reader line) retains its author's own segmentation.
const sounds = new Map(
  words
    .slice()
    .reverse()
    .map((w) => [w.hanzi, w.pinyin]),
)
for (const [word, py] of Object.entries({
  小白: 'Xiǎobái',
  等: 'děng',
  甜: 'tián',
  得: 'de',
  难: 'nán',
  班: 'bān',
  女校: 'nǚxiào',
  教书: 'jiāo shū',
  办公室: 'bàngōngshì',
  跟: 'gēn',
  一起: 'yìqǐ',
  把: 'bǎ',
  一共: 'yígòng',
  部: 'bù',
  节: 'jié',
  桌: 'zhuō',
  走: 'zǒu',
  图书馆: 'túshūguǎn',
  门: 'mén',
  早点儿: 'zǎodiǎnr',
  所: 'suǒ',
  对面: 'duìmiàn',
  慢: 'màn',
  碗: 'wǎn',
  最: 'zuì',
  带: 'dài',
  书包: 'shūbāo',
  棵: 'kē',
  树: 'shù',
  床: 'chuáng',
  号码: 'hàomǎ',
  用: 'yòng',
  首: 'shǒu',
  出去: 'chūqù',
  没: 'méi',
  游戏: 'yóuxì',
  次: 'cì',
  祝: 'zhù',
  道: 'dào',
  还是: 'háishi',
  音乐: 'yīnyuè',
  英语: 'Yīngyǔ',
  安卡拉: 'Ānkǎlā',
  土耳其: 'Tǔ’ěrqí',
  来自: 'láizì',
  汉学: 'Hànxué',
  专业: 'zhuānyè',
  懂: 'dǒng',
  遍: 'biàn',
  意思: 'yìsi',
  晚安: 'wǎn’ān',
  一点: 'yìdiǎn',
  笔: 'bǐ',
  厕所: 'cèsuǒ',
  洗手间: 'xǐshǒujiān',
  新年: 'xīnnián',
  绿茶: 'lǜchá',
  红茶: 'hóngchá',
  果汁: 'guǒzhī',
  太太: 'tàitai',
  但是: 'dànshì',
  可是: 'kěshì',
  理想: 'lǐxiǎng',
  会议: 'huìyì',
  社会: 'shèhuì',
  了解: 'liǎojiě',
  有趣: 'yǒuqù',
  意见: 'yìjiàn',
  有意思: 'yǒu yìsi',
  应该: 'yīnggāi',
  已经: 'yǐjīng',
  多久: 'duōjiǔ',
  词典: 'cídiǎn',
  盒子: 'hézi',
  公园: 'gōngyuán',
  点儿: 'diǎnr',
  张: 'zhāng',
  饿: 'è',
  页: 'yè',
  衬衫: 'chènshān',
  照片: 'zhàopiàn',
  讨论: 'tǎolùn',
  耳朵: 'ěrduo',
  圆: 'yuán',
  脸: 'liǎn',
  步: 'bù',
  河: 'hé',
  饼干: 'bǐnggān',
  聊天: 'liáotiān',
  汽车: 'qìchē',
  关: 'guān',
  毛衣: 'máoyī',
  轻: 'qīng',
  烤鸭: 'kǎoyā',
  声: 'shēng',
  蓝色: 'lánsè',
  裙子: 'qúnzi',
  起飞: 'qǐfēi',
  泡: 'pào',
  骑: 'qí',
  厨房: 'chúfáng',
  聊: 'liáo',
  房: 'fáng',
  头发: 'tóufa',
  嘴: 'zuǐ',
  鞋: 'xié',
  外套: 'wàitào',
  辆: 'liàng',
  礼物: 'lǐwù',
  作业: 'zuòyè',
  员工: 'yuángōng',
  又: 'yòu',
  迟到: 'chídào',
  久: 'jiǔ',
  终于: 'zhōngyú',
  或者: 'huòzhě',
  银行: 'yínháng',
  附近: 'fùjìn',
  火车站: 'huǒchēzhàn',
  地铁站: 'dìtiězhàn',
  钥匙: 'yàoshi',
  钱包: 'qiánbāo',
  博物馆: 'bówùguǎn',
  咖啡店: 'kāfēidiàn',
  周末: 'zhōumò',
}))
  sounds.set(word, py)
for (const [word, [py]] of phraseTerms) sounds.set(word, py)
// Add base readings, never the supplemental sense of a polyphone.
for (const [hanzi, py] of Object.entries({
  种: 'zhòng',
  场: 'chǎng',
  中: 'zhōng',
  座: 'zuò',
  可: 'kě',
  准备: 'zhǔnbèi',
}))
  if (!sounds.has(hanzi)) sounds.set(hanzi, py)
const longest = Math.max(...Array.from(sounds.keys(), (s) => s.length))
function split(text) {
  const result = []
  for (let i = 0; i < text.length;) {
    // 有时 means “sometimes”, but 有时间 is “have time”.
    // In 十一点 the 一 belongs to eleven, not 一点 (a little).
    const separate = text.startsWith('有时间', i) || (text[i - 1] === '十' && text[i] === '一')
    let n = separate ? 1 : Math.min(text.length - i, longest)
    while (n > 1 && !sounds.has(text.slice(i, i + n))) n--
    result.push(text.slice(i, i + n))
    i += n
  }
  return result
}
const fourthTone = /^[^āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]*[àèìòùǜ]/i
function tokenReadings(tokens) {
  const keys = phraseWordKeys(tokens)
  return tokens.map((word, i) => {
    const next = tokens[i + 1]
    if (keys[i] === senseKeys[351]) return 'guo'
    if (courseReadings.has(keys[i])) return courseReadings.get(keys[i])
    const beforeFourth = fourthTone.test(sounds.get(next) ?? '')
    if (word === '一' && next === tokens[i - 1] && verbs.has(next)) return 'yi'
    if (
      word === '一' &&
      next &&
      tokens[i - 1] !== '第' &&
      !['星期', '月', '十'].includes(tokens[i - 1])
    )
      return beforeFourth ? 'yí' : 'yì'
    if (word === '不' && next) {
      if (tokens[i - 1] === next || (tokens[i - 1] === '听' && next === '懂')) return 'bu'
      if (beforeFourth) return 'bú'
    }
    if (word === '个' && i > 0) return 'ge'
    if (
      ['上', '下', '里'].includes(word) &&
      [
        '桌',
        '桌子',
        '椅子',
        '教室',
        '房间',
        '书包',
        '商店',
        '学校',
        '盒子',
        '家',
        '店',
        '河',
        '手',
        '地',
      ].includes(tokens[i - 1])
    )
      return { 上: 'shang', 下: 'xia', 里: 'li' }[word]
    return sounds.get(word)
  })
}
function pinyin(tokens, hanzi) {
  const endings = { '。': '.', '？': '?', '！': '!', '，': ',', '、': ',', '：': ':', '——': ' —' }
  let offset = 0
  let capitalize = true
  return tokenReadings(tokens)
    .map((syllables, i) => {
      offset += tokens[i].length
      const punctuation = hanzi.slice(offset).match(/^\p{P}+/u)?.[0] ?? ''
      offset += punctuation.length
      const text = capitalize ? initial(syllables) : syllables
      capitalize = /[。！？：]/u.test(punctuation)
      return text + punctuation.replace(/——|./gu, (c) => endings[c] ?? c)
    })
    .join(' ')
    .replace(/“ /gu, ' “')
}

function contextualGloss(tokens, i) {
  const word = tokens[i],
    before = tokens[i - 1],
    after = tokens[i + 1]
  if (word === '多' && before === '十') return 'a little over'
  if (word === '多' && ['大', '远', '高'].includes(after)) return 'how'
  if (word === '口' && after === '人') return 'measure word for family members'
  if (word === '件' && after === '事') return 'measure word for matters'
  if (word === '家' && after === '饭店') return 'measure word for businesses'
  if (word === '对' && ['身体', '我们'].includes(after)) return 'toward, for'
  if (word === '给' && tokens.includes('电话')) return 'to'
  if (word === '打' && tokens.includes('电话')) return 'to make a call'
  if (word === '在' && ['给', '看'].includes(after)) return 'action in progress'
  if (word === '会' && ['下雨', '下雪'].includes(after)) return 'will, likely to'
  if (word === '开' && tokens.includes('火车')) return 'to depart'
  if (word === '没') return 'did not, have not'
  if (word === '就' && after === '要') return 'soon'
  return phraseTerms.get(word)?.[1]
}

// Keep dictionary headword pronunciations intact. The chip shows the sound
// used in this sentence, e.g. the light 个 after a number or bú before 是.
export function phraseContext({ tokens, pinyin }) {
  const readings = tokenReadings(tokens)
  const compact = (text) => text.replace(/[^\p{L}]/gu, '').toLowerCase()
  const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '')
  const written = compact(pinyin)
  const aligned = plain(written) === plain(compact(readings.join('')))
  let start = 0
  return tokens.map((text, i) => {
    let reading = readings[i]
    if (aligned && reading) {
      // Authored readings can deviate from the general sandhi rules. Use
      // their accents when letter boundaries match, keeping name capitals.
      reading = reading.replace(/\p{L}/gu, (letter) => {
        const sound = written[start++]
        return letter === letter.toUpperCase() ? sound.toUpperCase() : sound
      })
    }
    return { text, reading, meaning: contextualGloss(tokens, i) }
  })
}
function makeEntry(hanzi, english, { tokens, py, structure, note, source = 'Example' } = {}) {
  tokens ??= split(zhKey(hanzi))
  if (!py) {
    if (tokens.some((t) => !sounds.has(t))) return null
    py = pinyin(tokens, hanzi)
  }
  return { hanzi, english, pinyin: py, tokens, source, structure, note }
}

// The syntax and sentence-pattern guides use these examples too. Keep this
// module DOM-free so the same matching code works offline and in unit tests.
const conversational = [
  ['我在家喝茶。', 'I drink tea at home.'],
  ['你是学生。', 'You are a student.'],
  ['你是不是学生？', 'Are you a student or not?'],
  ['你好！', 'Hello!', 'Hi!'],
  ['您好！', 'Hello!'],
  ['你好吗？', 'How are you?', 'How are you doing?'],
  ['你呢？', 'How about you?', 'What about you?', 'And you?'],
  ['我很好。', 'I am fine.', 'I am well.'],
  ['早上好！', 'Good morning!'],
  ['下午好！', 'Good afternoon!'],
  ['晚上好！', 'Good evening!'],
  ['晚安！', 'Good night!'],
  ['谢谢！', 'Thank you!', 'Thanks!'],
  ['谢谢你！', 'Thank you!'],
  ['不客气！', 'You’re welcome!'],
  ['对不起。', 'I’m sorry.', 'Sorry.'],
  ['没关系。', 'No problem.', 'That’s all right.'],
  ['再见！', 'Goodbye!', 'Bye!', 'See you!'],
  ['很高兴认识你。', 'Nice to meet you.', 'Pleased to meet you.'],
  ['生日快乐！', 'Happy birthday!'],
  ['新年快乐！', 'Happy New Year!'],
  ['我爱你。', 'I love you.'],
  ['我喜欢你。', 'I like you.'],
  ['你喜欢我吗？', 'Do you like me?'],
  ['你是谁？', 'Who are you?'],
  ['你在哪儿？', 'Where are you?'],
  ['你在哪里？', 'Where are you?'],
  ['你住在哪里？', 'Where do you live?'],
  ['你叫什么？', 'What’s your name?'],
  ['你几岁了？', 'How old are you?'],
  ['你多大了？', 'How old are you?'],
  ['你来自哪里？', 'Where are you from?', 'Where do you come from?'],
  ['我来自土耳其。', 'I’m from Türkiye.', 'I am from Turkey.', 'I come from Turkey.'],
  ['我是土耳其人。', 'I am Turkish.'],
  ['我住在安卡拉。', 'I live in Ankara.'],
  ['我在安卡拉大学学中文。', 'I study Chinese at Ankara University.'],
  ['我学汉学。', 'I study Sinology.'],
  ['我的专业是汉学。', 'My major is Sinology.'],
  ['我是汉学专业的学生。', 'I am a Sinology student.'],
  ['这是什么？', 'What is this?'],
  ['那是什么？', 'What is that?'],
  ['这是什么意思？', 'What does this mean?', 'What does it mean?'],
  ['这个用中文怎么说？', 'How do you say this in Chinese?', 'How do you say that in Chinese?'],
  ['我不知道。', 'I don’t know.'],
  ['我不懂。', 'I don’t understand.'],
  ['我听不懂。', 'I can’t understand what I hear.'],
  ['请再说一遍。', 'Please say that again.', 'Please repeat that.', 'Could you repeat that?'],
  ['请说慢一点儿。', 'Please speak more slowly.', 'Please speak slowly.'],
  ['请说慢一点。', 'Please speak more slowly.'],
  ['请慢一点。', 'Please slow down.'],
  ['请坐。', 'Please sit down.'],
  ['洗手间在哪儿？', 'Where is the restroom?', 'Where is the bathroom?'],
  ['厕所在哪里？', 'Where is the toilet?'],
  ['图书馆在哪儿？', 'Where is the library?'],
  ['图书馆在哪里？', 'Where is the library?'],
  ['教室在哪儿？', 'Where is the classroom?'],
  ['多少钱？', 'How much is it?'],
  ['这个多少钱？', 'How much is this?', 'How much does this cost?'],
  ['现在几点了？', 'What time is it?'],
  ['几点了？', 'What time is it?'],
  ['请给我一杯茶。', 'A cup of tea, please.', 'Can I have a cup of tea?'],
  ['你想喝茶吗？', 'Would you like some tea?', 'Would you like tea?'],
  ['我也想喝一杯茶。', 'I’d like a cup of tea too.'],
  ['你也学中文吗？', 'Do you also study Chinese?', 'Do you study Chinese as well?'],
  ['你会说中文吗？', 'Do you speak Chinese?'],
  ['你会说英语吗？', 'Do you speak English?'],
  ['我不会说中文。', 'I can’t speak Chinese.', 'I don’t speak Chinese.'],
  ['我不会说汉语。', 'I can’t speak Mandarin.', 'I don’t speak Mandarin.'],
  ['我会说一点儿中文。', 'I can speak a little Chinese.', 'I speak a little Chinese.'],
  ['我会说一点中文。', 'I can speak a little Chinese.'],
  ['我正在学中文。', 'I am learning Chinese.', 'I am studying Chinese.'],
  ['我每天学中文。', 'I study Chinese every day.', 'I learn Chinese every day.'],
  ['我每天学习中文。', 'I study Chinese every day.'],
  ['我每天学汉语。', 'I study Mandarin every day.'],
  ['我每天喝茶。', 'I drink tea every day.'],
  ['我想吃饺子。', 'I’d like some dumplings.', 'I want dumplings.'],
  ['他想吃饺子。', 'He wants dumplings.'],
  ['她想吃饺子。', 'She wants dumplings.'],
  ['你学中文多久了？', 'How long have you been studying Chinese?'],
  ['你今天怎么样？', 'How are you today?'],
  ['今天天气怎么样？', 'How is the weather today?'],
  ['你喝茶还是喝咖啡？', 'Do you drink tea or coffee?'],
  ['你想喝茶还是咖啡？', 'Would you like tea or coffee?'],
  ['我喜欢喝茶。', 'I like drinking tea.', 'I like to drink tea.'],
  ['我喜欢学习中文。', 'I like learning Chinese.', 'I like studying Chinese.'],
  ['你有时间吗？', 'Are you free?'],
  ['我今天很忙。', 'I am busy today.'],
  ['明天见！', 'See you tomorrow.'],
]
function phraseIndex() {
  const zh = new Map(),
    en = new Map()
  function add(hanzi, english, options, aliases = []) {
    const id = zhKey(hanzi)
    if (!zh.has(id)) {
      const item = makeEntry(hanzi, english, options)
      if (!item) return
      zh.set(id, item)
    }
    for (const englishText of [english, ...aliases]) {
      const key = enKey(englishText)
      if (!en.has(key)) en.set(key, zh.get(id))
    }
  }
  return { zh, en, add }
}
// Index the completed SIN 107 examples separately. Some share an English
// prompt with another lesson that teaches a different Chinese construction.
function index107() {
  const { zh, en, add } = phraseIndex()
  for (const [level, chapters] of [sin107One, sin107Two].entries()) {
    for (const { id, items } of chapters) {
      const structure = 'SIN 107 · HSK ' + (level + 1) + ' · Lesson ' + id
      for (const [cue, english, answer, , , note] of items) {
        const hanzi = cue.replace('□', answer)
        const tokens = hanzi.match(/\p{Script=Han}+/gu).flatMap(split)
        const casual = english.replace(/ \((informal|respectful)\)$/, '')
        add(hanzi, english, { tokens, note, structure }, [casual])
      }
    }
  }
  return { zh, en }
}
function indexExamples() {
  const { zh, en, add } = phraseIndex()
  for (const [, , structure, note, h, py, e, prompt, answer] of grammar) {
    add(h, e, { py, structure, note })
    const end = /[.?!]$/.test(prompt) ? { '.': '。', '?': '？', '!': '！' }[prompt.slice(-1)] : ''
    add(answer + end, prompt, { structure, note })
  }
  for (const { tokens, en: english, end, hint } of patterns)
    add(tokens.join('') + end, english, { note: hint })
  for (const w of words) add(w.example, w.translation, { py: w.examplePy })
  for (const w of courseWords) {
    if (/[。！？]$/u.test(w.example)) add(w.example, w.translation, {})
  }
  for (const [h, e, ...aliases] of conversational)
    add(h, e, h.endsWith('多少钱？') ? rules.get('price') : {}, aliases)
  for (const story of readings) {
    for (const { tokens, py, en: english } of story.lines) {
      const h = tokens.join('')
      add(h, english, {
        tokens: tokens.filter((t) => /\p{Script=Han}/u.test(t)),
        py,
        note: 'This line comes from “' + story.title + '”. Its English wording follows the story.',
      })
    }
  }
  for (const set of voiceSets)
    for (const item of set.items)
      for (const [, hanzi, py, english] of item.lines)
        if (zhKey(hanzi).length > 1) add(hanzi, english, { py, source: 'Listening' })
  // Only worked solutions have an English equivalent. A usage prompt is an
  // instruction, and the other options may be deliberately ungrammatical.
  for (const { id, examples, items } of grammarBank) {
    const [, { zh: line, py, en: meaning }] = examples
    add(line, meaning, { ...rules.get(id), py })
    for (const { type, solution, prompt } of items) {
      if (type !== 'correct' && type !== 'order') continue
      if (prompt.startsWith('Ask whether ')) continue
      const english = prompt.replace(
        /([.?!]) (?:Start|Begin|Put|Use|Repeat|End|Mention) .+$/u,
        '$1',
      )
      add(solution, english, rules.get(id))
    }
  }
  for (const { example, translation, sentence, prompt, note } of usageItems) {
    add(example, translation, { note })
    add(sentence, prompt, { note })
  }
  return { zh, en }
}

// Productive frames have explicit slot lists. Only conjugate verbs that occur
// here and only combine activities with a context in which they make sense.
const actors = [
  ['我们', 'we'],
  ['他们', 'they'],
  ['她们', 'they'],
  ['我的朋友', 'my friend'],
  ['老师', 'the teacher'],
  ['我', 'I'],
  ['你', 'you'],
  ['你们', 'you'],
  ['您', 'you'],
  ['他', 'he'],
  ['她', 'she'],
]
const actions = [
  ['学中文', 'study Chinese', 'learn Chinese'],
  ['学汉语', 'study Mandarin', 'learn Mandarin'],
  ['学习中文', 'study Chinese', 'learn Chinese'],
  ['学习汉语', 'study Mandarin', 'learn Mandarin'],
  ['学汉字', 'learn Chinese characters', 'study Chinese characters'],
  ['学英语', 'study English', 'learn English'],
  ['喝茶', 'drink tea'],
  ['喝咖啡', 'drink coffee'],
  ['喝水', 'drink water'],
  ['喝牛奶', 'drink milk'],
  ['吃苹果', 'eat apples'],
  ['吃香蕉', 'eat bananas'],
  ['吃饺子', 'eat dumplings'],
  ['吃米饭', 'eat rice'],
  ['吃早饭', 'eat breakfast', 'have breakfast'],
  ['吃午饭', 'eat lunch', 'have lunch'],
  ['吃晚饭', 'eat dinner', 'have dinner'],
  ['吃饭', 'eat', 'have a meal'],
  ['学习', 'study'],
  ['工作', 'work'],
  ['买书', 'buy books'],
  ['写汉字', 'write Chinese characters'],
  ['读书', 'read books'],
  ['看书', 'read', 'read books'],
  ['看电影', 'watch movies', 'watch films'],
  ['看电视', 'watch TV'],
  ['听音乐', 'listen to music'],
  ['唱歌', 'sing'],
  ['开车', 'drive'],
  ['说中文', 'speak Chinese'],
  ['说汉语', 'speak Mandarin'],
  ['说英语', 'speak English'],
  ['去学校', 'go to school'],
  ['去图书馆', 'go to the library'],
  ['去书店', 'go to the bookstore'],
  ['去中国', 'go to China'],
  ['去北京', 'go to Beijing'],
  ['回家', 'go home'],
]
const drinks = [
  ['茶', 'tea', 'cup'],
  ['咖啡', 'coffee', 'cup'],
  ['水', 'water', 'glass'],
  ['牛奶', 'milk', 'glass'],
  ['果汁', 'juice', 'glass'],
  ['红茶', 'black tea', 'cup'],
  ['绿茶', 'green tea', 'cup'],
]
const places = [
  ['家', 'at home'],
  ['学校', 'at school'],
  ['图书馆', 'in the library'],
  ['教室', 'in the classroom'],
  ['北京', 'in Beijing'],
  ['中国', 'in China'],
]
const third = { study: 'studies', go: 'goes', watch: 'watches', have: 'has' }
function conjugate(phrase, singular) {
  return singular ? phrase.replace(/^\w+/, (verb) => third[verb] ?? verb + 's') : phrase
}
function continuous(phrase) {
  return phrase.replace(/^\w+/, (verb) => verb.replace(/e$/, '') + 'ing')
}
function agreement(person) {
  const singular = ['he', 'she', 'the teacher', 'my friend'].includes(person)
  const be = person === 'I' ? 'am' : singular ? 'is' : 'are'
  return { singular, be, aux: singular ? 'does' : 'do' }
}
const rules = new Map(grammar.map(([id, , structure, note]) => [id, { structure, note }]))
rules.set('find', {
  structure: 'Person or thing + 在 + 哪儿 / 哪里',
  note: 'Put the person or thing first. Replace 哪儿 or 哪里 with the location to answer, as in 我的书在桌子上, “My book is on the table.”',
})
rules.set('nearest', {
  structure: '最 + adjective + 的 + noun',
  note: '最 marks the highest degree. 近 means “near”, so 最近的图书馆 means “the nearest library”. 的 links the description to the place.',
})
rules.set('price', {
  structure: 'Item + 多少钱',
  note: 'Name the item, then ask 多少钱, literally “how much money”. Give the price in the same position, as in 这个十块钱, “This costs ten yuan.”',
})
rules.set('schedule', {
  structure: 'Subject + time + action',
  note: 'Put the time before the action or at the start of the sentence. Give the day before the part of the day, as in 明天下午, “tomorrow afternoon”.',
})
rules.set('purpose', {
  structure: '去 + place + action',
  note: 'Say where you are going first. The next verb gives your purpose. 去图书馆学习 means “go to the library to study”.',
})

// These questions start with the topic in Mandarin and a question word in
// English. Keep them independent of the much larger per-subject verb tables.
function indexQuestions() {
  const { zh, en, add } = phraseIndex()
  function ask(h, e, lesson, ...aliases) {
    add(h + '？', e + '?', { source: 'Pattern', ...rules.get(lesson) }, aliases)
  }
  function locate(h, e, lesson = 'find') {
    for (const where of ['在哪儿', '在哪里']) ask(h + where, 'Where is ' + e, lesson)
  }
  for (const [owner, whose] of [
    ['我', 'my'],
    ['你', 'your'],
    ['他', 'his'],
    ['她', 'her'],
    ['我们', 'our'],
    ['他们', 'their'],
  ]) {
    for (const [item, name] of [
      ['书', 'book'],
      ['书包', 'schoolbag'],
      ['笔', 'pen'],
      ['手机', 'phone'],
      ['电脑', 'computer'],
      ['钥匙', 'key'],
      ['钱包', 'wallet'],
      ['杯子', 'cup'],
      ['手表', 'watch'],
      ['票', 'ticket'],
      ['车', 'car'],
      ['教室', 'classroom'],
    ])
      locate(owner + '的' + item, whose + ' ' + name)
  }
  for (const [place, name] of [
    ['图书馆', 'library'],
    ['书店', 'bookstore'],
    ['学校', 'school'],
    ['超市', 'supermarket'],
    ['商店', 'shop'],
    ['医院', 'hospital'],
    ['药店', 'pharmacy'],
    ['银行', 'bank'],
    ['地铁站', 'subway station'],
    ['火车站', 'train station'],
    ['车站', 'station'],
    ['机场', 'airport'],
    ['酒店', 'hotel'],
    ['饭馆', 'restaurant'],
    ['咖啡店', 'coffee shop'],
    ['洗手间', 'restroom'],
    ['公园', 'park'],
    ['博物馆', 'museum'],
    ['电影院', 'movie theater'],
  ]) {
    for (const near of [false, true]) {
      const h = (near ? '最近的' : '') + place
      const e = (near ? 'the nearest ' : 'the ') + name
      locate(h, e, near ? 'nearest' : 'find')
      ask('请问，' + h + '在哪儿', 'Excuse me, where is ' + e, 'find')
      ask('请问，' + h + '在哪里', 'Excuse me, where is ' + e, 'find')
      ask('去' + h + '怎么走', 'How do I get to ' + e, 'question', 'How can I get to ' + e)
    }
    const article = name === 'airport' ? 'an ' : 'a '
    ask('附近有' + place + '吗', 'Is there ' + article + name + ' nearby', 'exist')
  }
  for (const [h, e] of [
    ['这', 'this'],
    ['那', 'that'],
  ]) {
    for (const [item, name] of [
      ['个', ''],
      ['本书', ' book'],
      ['个苹果', ' apple'],
      ['件衣服', ' piece of clothing'],
      ['张票', ' ticket'],
      ['支笔', ' pen'],
      ['杯茶', ' cup of tea'],
      ['杯咖啡', ' cup of coffee'],
    ]) {
      const label = e + name
      ask(h + item + '多少钱', 'How much is ' + label, 'price', 'How much does ' + label + ' cost')
    }
  }
  for (const [h, e, unit] of drinks) {
    const serving = 'a ' + unit + ' of ' + e
    ask(
      '一杯' + h + '多少钱',
      'How much is ' + serving,
      'price',
      'How much does ' + serving + ' cost',
    )
    add(
      '请给我一杯' + h + '。',
      initial(serving) + ', please.',
      { source: 'Pattern', ...rules.get('give') },
      ['Can I have ' + serving, 'Could I have ' + serving, 'Please give me ' + serving],
    )
  }
  return { zh, en }
}

// Match the time and route separately. A destination has a closed list of
// purposes, so a valid activity elsewhere cannot produce a spurious match.
const journeys = [
  ['去图书馆学习', 'to the library to study'],
  ['去图书馆看书', 'to the library to read'],
  ['去图书馆学中文', 'to the library to study Chinese'],
  ['去图书馆', 'to the library'],
  ['去学校学习', 'to school to study'],
  ['去学校上课', 'to school for class'],
  ['去学校', 'to school'],
  ['去书店买书', 'to the bookstore to buy books'],
  ['去书店', 'to the bookstore'],
  ['去商店买水', 'to the shop to buy water'],
  ['去超市买东西', 'to the supermarket to shop'],
  ['去超市', 'to the supermarket'],
  ['去医院看病', 'to the hospital to see a doctor'],
  ['去药店买药', 'to the pharmacy to buy medicine'],
  ['去电影院看电影', 'to the movie theater to see a movie'],
  ['去公园跑步', 'to the park to run'],
  ['去公园', 'to the park'],
  ['去饭馆吃饭', 'to the restaurant to eat'],
  ['去中国', 'to China'],
  ['去北京', 'to Beijing'],
  ['回家', 'home'],
]
const times = [
  ['明天早上', 'tomorrow morning'],
  ['明天上午', 'tomorrow morning'],
  ['明天下午', 'tomorrow afternoon'],
  ['明天晚上', 'tomorrow evening'],
  ['今天早上', 'this morning'],
  ['今天上午', 'this morning'],
  ['今天下午', 'this afternoon'],
  ['今天晚上', 'tonight'],
  ['周末', 'this weekend'],
  ['明天', 'tomorrow'],
  ['今天', 'today'],
]
function matchJourney(key, from) {
  const zh = from === 'zh'
  const [time, when] = times.find(([h, e]) =>
    zh ? key.includes(h) : key.startsWith(e + ' ') || key.endsWith(' ' + e),
  ) ?? ['', '']
  if (!zh && when) key = key.replace(when, '').trim()
  const query = zh && key.endsWith('吗')
  const stem = query ? key.slice(0, -1) : key
  const route = journeys.find(([h, e]) => stem.endsWith(zh ? h : ' ' + e.toLowerCase()))
  if (!route) return null
  const [path, target] = route
  const prefix = stem.slice(0, zh ? -path.length : -target.length - 1)
  const start = zh ? prefix : prefix.replace(/^(?:am|is|are|will|would|do|does) /, '')
  for (const [cn, person] of actors) {
    if (
      zh
        ? !(prefix.startsWith(cn) || prefix.startsWith(time + cn))
        : !start.startsWith(person.toLowerCase() + ' ')
    )
      continue
    const subject = zh && time && prefix.startsWith(time) ? time + cn : cn + time
    const { singular, be, aux } = agreement(person)
    const ask = aux + ' ' + person
    const going = person + ' ' + be + ' going'
    const askGoing = be + ' ' + person + ' going'
    for (const [modal, question, english, ...aliases] of [
      [
        '要',
        false,
        going,
        person + ' will go',
        person + ' ' + conjugate('plan', singular) + ' to go',
        going + ' to go',
      ],
      ['要', true, askGoing, 'will ' + person + ' go', ask + ' plan to go'],
      [
        '想',
        false,
        person + ' would like to go',
        person + ' ' + conjugate('want', singular) + ' to go',
      ],
      ['想', true, 'would ' + person + ' like to go', ask + ' want to go'],
      ['', false, time ? going : person + ' ' + conjugate('go', singular)],
      ['', true, time ? askGoing : ask + ' go'],
    ]) {
      if (
        zh
          ? query !== question || prefix !== subject + modal
          : ![english, ...aliases].some((s) => s.toLowerCase() === prefix)
      )
        continue
      const hanzi = subject + modal + path + (question ? '吗？' : '。')
      const sentence = initial(
        english + ' ' + target + (when ? ' ' + when : '') + (question ? '?' : '.'),
      )
      const lesson = time ? 'schedule' : modal ? 'want' : question ? 'ma' : 'order'
      return makeEntry(hanzi, sentence, { source: 'Pattern', ...rules.get(lesson) })
    }
  }
  return null
}
function buildFrames([cn, person]) {
  const zh = new Map(),
    en = new Map()
  const plural = ['我们', '你们', '他们', '她们'].includes(cn)
  const { singular, be, aux } = agreement(person)
  const question = (tail) => aux + ' ' + person + ' ' + tail + '?'
  function add(tail, english, lesson = 'order') {
    const lines = Array.isArray(english) ? english : [english]
    const id = cn + tail
    const sentence = initial(lines[0])
    if (!zh.has(id)) zh.set(id, { sentence, lesson })
    for (const line of lines) {
      const key = enKey(line)
      if (!en.has(key)) en.set(key, id)
    }
  }
  function simple(tail, verbs) {
    const forms = verbs.map((v) => conjugate(v, singular))
    add(
      tail,
      forms.map((f) => person + ' ' + f + '.'),
    )
    add(tail + '吗', verbs.map(question), 'ma')
    add(
      '不' + tail,
      verbs.map((v) => person + ' ' + aux + ' not ' + v + '.'),
      'negative',
    )
    add(
      '也' + tail,
      forms.flatMap((f) => [
        person + ' ' + f + ' too.',
        person + ' also ' + f + '.',
        person + ' ' + f + ' as well.',
      ]),
      'scope',
    )
    add(
      '也' + tail + '吗',
      verbs.flatMap((v) => [question(v + ' too'), question('also ' + v), question(v + ' as well')]),
      'scope',
    )
    if (plural)
      add(
        '都' + tail,
        forms.map((f) => person + ' all ' + f + '.'),
        'scope',
      )
  }
  function want(tail, choices) {
    add(
      '想' + tail,
      choices.flatMap((choice) => [
        (person === 'I' ? "I'd" : person + ' would') + ' like ' + choice + '.',
        person + ' ' + conjugate('want', singular) + ' ' + choice + '.',
      ]),
      'want',
    )
    add(
      '想' + tail + '吗',
      choices.flatMap((choice) => [
        'would ' + person + ' like ' + choice + '?',
        question('want ' + choice),
      ]),
      'want',
    )
    add(
      '也想' + tail,
      choices.flatMap((choice) => [
        person + ' also ' + conjugate('want', singular) + ' ' + choice + '.',
        person + ' would also like ' + choice + '.',
      ]),
      'want',
    )
    add(
      '也想' + tail + '吗',
      choices.flatMap((choice) => [
        'would ' + person + ' also like ' + choice + '?',
        question('also want ' + choice),
        question('want ' + choice + ' too'),
      ]),
      'want',
    )
    add(
      '不想' + tail,
      choices.map((choice) => person + ' ' + aux + ' not want ' + choice + '.'),
      'negative',
    )
  }
  for (const [tail, ...verbs] of actions) {
    simple(tail, verbs)
    want(
      tail,
      verbs.map((v) => 'to ' + v),
    )
    if (!tail.startsWith('去') && tail !== '回家') {
      const reading = verbs.map((v) => person + ' ' + be + ' ' + continuous(v) + '.')
      add('正在' + tail, reading, 'progress')
      add('在' + tail, reading, 'progress')
      add(
        '正在' + tail + '呢',
        reading.map((s) => s.slice(0, -1) + ' right now.'),
        'progress',
      )
      add(
        '在' + tail + '吗',
        verbs.map((v) => be + ' ' + person + ' ' + continuous(v) + '?'),
        'progress',
      )
      add(
        '也在' + tail + '吗',
        verbs.flatMap((v) => [
          be + ' ' + person + ' also ' + continuous(v) + '?',
          be + ' ' + person + ' ' + continuous(v) + ' too?',
        ]),
        'progress',
      )
    }
    if (/^(学|喝|吃|看|听|读|唱|写)/.test(tail)) {
      simple(
        '喜欢' + tail,
        verbs.flatMap((v) => ['like ' + continuous(v), 'like to ' + v]),
      )
    }
    if (/^(说|写|唱|开车)/.test(tail)) {
      add(
        '会' + tail,
        verbs.map((v) => person + ' can ' + v + '.'),
        'ability',
      )
      add(
        '不会' + tail,
        verbs.map((v) => person + ' can’t ' + v + '.'),
        'ability',
      )
      add(
        '会' + tail + '吗',
        verbs.map((v) => 'can ' + person + ' ' + v + '?'),
        'ability',
      )
    }
  }
  for (const [noun, english] of [
    ['茶', 'tea'],
    ['咖啡', 'coffee'],
    ['苹果', 'apples'],
    ['香蕉', 'bananas'],
    ['牛奶', 'milk'],
    ['中文', 'Chinese'],
    ['汉语', 'Mandarin'],
    ['音乐', 'music'],
    ['中国', 'China'],
    ['这本书', 'this book'],
    ['这部电影', 'this movie'],
  ]) {
    simple('喜欢' + noun, ['like ' + english])
  }
  for (const [c, noun, unit] of drinks) {
    want('喝' + c, ['some ' + noun, noun, 'to drink ' + noun, 'to have some ' + noun])
    for (const [digit, count] of [
      ['一', 'one'],
      ['两', 'two'],
      ['三', 'three'],
    ]) {
      const name = unit + (digit === '一' ? '' : unit === 'glass' ? 'es' : 's') + ' of ' + noun
      const measures = digit === '一' ? ['a ' + name, 'one ' + name] : [count + ' ' + name]
      if (unit === 'glass')
        measures.push(
          ...measures.map((m) => m.replace('glasses ', 'cups ').replace('glass ', 'cup ')),
        )
      const object = digit + '杯' + c
      want(
        '喝' + object,
        measures.flatMap((m) => [m, 'to drink ' + m, 'to have ' + m]),
      )
      add('想要' + object, person + ' would like ' + measures[0] + '.', 'measure')
      add('要' + object, person + ' would like ' + measures[0] + '.', 'measure')
      add(
        '喝' + object,
        person + ' ' + conjugate('drink', singular) + ' ' + measures[0] + '.',
        'measure',
      )
    }
  }
  for (const [job, label] of [
    ['学生', 'student'],
    ['大学生', 'university student'],
    ['老师', 'teacher'],
    ['医生', 'doctor'],
  ]) {
    const noun = plural ? label + 's' : 'a ' + label
    add('是' + job, person + ' ' + be + ' ' + noun + '.', 'shi')
    add('不是' + job, person + ' ' + be + ' not ' + noun + '.', 'negative')
    add('是' + job + '吗', be + ' ' + person + ' ' + noun + '?', 'ma')
    add('是不是' + job, be + ' ' + person + ' ' + noun + ' or not?', 'choice')
    add(
      '也是' + job,
      [person + ' ' + be + ' also ' + noun + '.', person + ' ' + be + ' ' + noun + ' too.'],
      'scope',
    )
    if (plural) add('都是' + job, person + ' ' + be + ' all ' + noun + '.', 'scope')
  }
  for (const [place, where] of places) {
    add('在' + place, person + ' ' + be + ' ' + where + '.', 'where')
    add('在' + place + '吗', be + ' ' + person + ' ' + where + '?', 'ma')
    add('不在' + place, person + ' ' + be + ' not ' + where + '.', 'negative')
    for (const [activity, ...verbs] of actions) {
      if (!/^(学|看书|读书|写汉字|工作|喝)/.test(activity)) continue
      if (['图书馆', '教室'].includes(place) && activity.startsWith('喝')) continue
      add(
        '在' + place + activity,
        verbs.map((v) => person + ' ' + conjugate(v, singular) + ' ' + where + '.'),
        'place',
      )
      add(
        '在' + place + activity + '吗',
        verbs.map((v) => question(v + ' ' + where)),
        'place',
      )
    }
  }
  for (const [noun, label] of [
    ['书', 'a book'],
    ['猫', 'a cat'],
    ['狗', 'a dog'],
    ['车', 'a car'],
    ['时间', 'time'],
    ['钱', 'money'],
    ['课', 'class'],
  ]) {
    add('有' + noun, person + ' ' + conjugate('have', singular) + ' ' + label + '.', 'you')
    add('没有' + noun, person + ' ' + aux + ' not have ' + label + '.', 'you')
    add('有' + noun + '吗', question('have ' + label), 'ma')
    add('有没有' + noun, question('have ' + label), 'choice')
  }
  for (const [adj, label] of [
    ['好', 'well'],
    ['忙', 'busy'],
    ['累', 'tired'],
    ['高兴', 'happy'],
  ]) {
    add('很' + adj, person + ' ' + be + ' ' + label + '.', 'adj')
    add(adj + '吗', be + ' ' + person + ' ' + label + '?', 'ma')
    if (adj !== '好') add('不' + adj, person + ' ' + be + ' not ' + label + '.', 'negative')
  }
  return { zh, en }
}
const frames = new Map()
let examples, questions, course107
/** @param {string} text @param {'zh'|'en'} from */
export function translatePhrase(text, from) {
  if (typeof text !== 'string' || text.length > 500 || !['zh', 'en'].includes(from)) return null
  const key = from === 'zh' ? zhKey(text) : enKey(text)
  if (!key) return null
  course107 ??= index107()
  const sample = course107[from].get(key)
  if (sample) {
    // Keep the lesson pair intact, and expose distinct translations without
    // replacing the lesson's preferred answer or altering saved clips.
    const english = generalPhrase(zhKey(sample.hanzi), 'zh')?.english
    const hanzi = generalPhrase(enKey(sample.english), 'en')?.hanzi
    return {
      ...sample,
      tokens: [...sample.tokens],
      alternateEnglish: english && enKey(english) !== enKey(sample.english) ? english : undefined,
      alternateHanzi: hanzi && zhKey(hanzi) !== zhKey(sample.hanzi) ? hanzi : undefined,
    }
  }
  return generalPhrase(key, from)
}

function generalPhrase(key, from) {
  examples ??= indexExamples()
  let match = examples[from].get(key)
  if (!match) {
    questions ??= indexQuestions()
    match = questions[from].get(key)
  }
  if (!match && (from === 'zh' ? /去|回家/u.test(key) : /\b(?:go|goes|going)\b/u.test(key)))
    match = matchJourney(key, from)
  // An English alias can refer to a line with an authored reading.
  if (match && from === 'en') match = examples.zh.get(zhKey(match.hanzi)) ?? match
  if (!match) {
    const start = key.replace(/^(?:do|does|is|are|am|would|can) /, '')
    for (const actor of actors) {
      const [cn, person] = actor
      if (from === 'zh' ? !key.startsWith(cn) : !start.startsWith(person.toLowerCase() + ' '))
        continue
      if (!frames.has(cn)) frames.set(cn, buildFrames(actor))
      const compiled = frames.get(cn)
      const id = from === 'zh' ? key : compiled.en.get(key)
      const frame = compiled.zh.get(id)
      if (!frame) continue
      const { sentence, lesson } = frame
      const hanzi = id + (sentence.endsWith('?') ? '？' : '。')
      match =
        examples.zh.get(id) ??
        makeEntry(hanzi, sentence, { source: 'Pattern', ...rules.get(lesson) })
      break
    }
  }
  return match ? { ...match, tokens: [...match.tokens] } : null
}

// Unknown sentences can still contain a familiar construction. Look for its
// surrounding words, rather than counting characters inside unrelated words.
const subjects = new Set([
  '我',
  '你',
  '他',
  '她',
  '您',
  '我们',
  '他们',
  '她们',
  '你们',
  '老师',
  '同学',
  '朋友',
  '学生',
  '医生',
  '爸爸',
  '妈妈',
  '哥哥',
  '姐姐',
  '弟弟',
  '妹妹',
  '大家',
  '孩子',
  '猫',
  '狗',
  '书',
  '人',
  '这',
  '那',
  '它',
  '它们',
])
const verbs = new Set([
  '学',
  '学习',
  '喝',
  '吃',
  '说',
  '读',
  '读书',
  '写',
  '听',
  '看',
  '买',
  '卖',
  '去',
  '来',
  '回',
  '做',
  '工作',
  '住',
  '上课',
  '上学',
  '开车',
  '看见',
  '打电话',
  '唱',
  '问',
  '介绍',
  '睡觉',
  '休息',
  '坐',
  '找',
  '穿',
  '玩',
  '认识',
  '懂',
  '知道',
  '下雨',
  '想',
  '喜欢',
  '会',
  '能',
  '可以',
  '要',
  '开始',
  '跑步',
  '上班',
  '看病',
  '跑',
  '走',
  '给',
  '游泳',
  '打',
  '笑',
  '到',
])
const adjectives = new Set([
  '好',
  '贵',
  '冷',
  '热',
  '高兴',
  '漂亮',
  '忙',
  '累',
  '便宜',
  '大',
  '小',
  '新',
  '好看',
  '好吃',
  '好听',
  '好玩儿',
  '多',
  '少',
  '早',
  '晚',
  '慢',
  '快',
  '难',
  '甜',
  '近',
  '远',
  '高',
  '长',
  '低',
  '矮',
  '清楚',
])
const modifiers = new Set([
  '也',
  '都',
  '还',
  '再',
  '很',
  '非常',
  '真',
  '不',
  '没',
  '没有',
  '想',
  '可以',
  '会',
  '可能',
  '每天',
  '今天',
  '现在',
  '明天',
  '昨天',
  '早上',
  '晚上',
  '上午',
  '下午',
  '一起',
  '已经',
  '周末',
  '经常',
  '有时',
  '常',
])
const locations = new Set([
  '家',
  '学校',
  '大学',
  '教室',
  '北京',
  '中国',
  '医院',
  '书店',
  '图书馆',
  '商店',
  '公司',
  '房间',
  '办公室',
  '这里',
  '那里',
  '这儿',
  '那儿',
  '哪儿',
  '哪里',
  '外边',
  '桌子',
  '椅子',
  '家人',
  '安卡拉',
  '饭馆',
  '药店',
  '超市',
  '银行',
  '地铁站',
  '火车站',
  '机场',
  '酒店',
  '咖啡店',
  '洗手间',
  '公园',
  '博物馆',
  '电影院',
  '附近',
])
const counters = new Set([
  '杯',
  '本',
  '个',
  '件',
  '只',
  '口',
  '支',
  '位',
  '棵',
  '首',
  '道',
  '节',
  '部',
  '碗',
  '把',
  '所',
  '张',
  '条',
  '辆',
  '间',
  '名',
])
const numbers = /^[一二两三四五六七八九十几]$/
const predicate = (word) =>
  verbs.has(word) ||
  adjectives.has(word) ||
  ['是', '在', '有', '很', '不', '都', '没', '没有', '正在', '不要', '非常'].includes(word)

/** @param {string} text @returns {{pattern:string, note:string}[]} */
export function grammarNotes(text) {
  if (typeof text !== 'string' || text.length > 500) return []
  if (!/\p{Script=Han}/u.test(text)) text = translatePhrase(text, 'en')?.hanzi ?? ''
  const notes = new Map()
  const add = (pattern, note) => notes.set(pattern, note)
  function lesson(id) {
    const item = rules.get(id)
    add(item.structure, item.note)
  }
  const normalized = text.normalize('NFKC').replace(/\s/g, '')
  for (const sentence of normalized.split(/[。.!?]/u)) {
    if (/因为\p{Script=Han}+,?所以\p{Script=Han}/u.test(sentence)) lesson('l2-reason')
    if (/虽然\p{Script=Han}+,?但(?:是)?\p{Script=Han}/u.test(sentence)) lesson('l2-contrast')
  }
  for (const clause of normalized.match(/\p{Script=Han}+/gu) ?? []) {
    const t = split(clause)
    if (t.length < 2) continue
    if (/^(?:请问)?附近有/u.test(clause)) lesson('exist')
    if (t.includes('过') && phraseWordKeys(t).includes(senseKeys[351])) lesson('l2-experience')
    const final = t.at(-1)
    const either =
      t.some((w, i) => w === '不' && i > 0 && t[i - 1] === t[i + 1] && predicate(t[i - 1])) ||
      /有没有|要不要|喜不喜欢/u.test(clause)
    if (either) lesson('choice')
    if (final === '吗' && !either && !clause.endsWith('干吗')) lesson('ma')
    if (final === '吧' && t.some((w) => verbs.has(w)))
      add(
        'Verb phrase + 吧',
        'Put 吧 after a proposed action to invite someone along or soften a suggestion.',
      )
    if (final === '呢' && subjects.has(t.at(-2)) && !t.some(predicate)) lesson('ne')
    if (t[0] === '请' && (verbs.has(t[1]) || t[1] === '不要'))
      add('请 + verb', 'Start a polite request with 请. Put the action immediately after it.')
    if (clause.includes('为什么'))
      add(
        '为什么 + verb',
        '为什么 asks for a reason. It often goes before the action or before the subject.',
      )
    else if (clause.includes('什么时候'))
      add(
        '什么时候 + verb',
        'Put 什么时候 in the time slot before the action. Replace it with a time when answering.',
      )
    else if (clause.endsWith('多少钱')) lesson('price')
    else if (/在(?:哪儿|哪里)$/u.test(clause)) lesson('find')
    else if (/去.+怎么走$/u.test(clause))
      add(
        '去 + place + 怎么走',
        'Name the destination after 去. 怎么走 asks which way to go to get there.',
      )
    else if (
      t.some((w) =>
        ['谁', '什么', '怎么', '怎么样', '哪儿', '哪里', '哪个', '哪些', '多少'].includes(w),
      ) ||
      t.some(
        (w, i) =>
          ['哪', '几'].includes(w) &&
          (counters.has(t[i + 1]) || ['岁', '点', '月', '号', '国'].includes(t[i + 1])),
      )
    )
      lesson('question')
    if (
      t.includes('还是') &&
      t.indexOf('还是') > 0 &&
      t.at(-1) !== '还是' &&
      !predicate(t[t.indexOf('还是') + 1])
    )
      add(
        'A + 还是 + B',
        'Put 还是 between the options in a choice question. Answer with the option you prefer.',
      )
    for (let i = 0; i < t.length; i++) {
      const [prev, w, next, after] = [t[i - 1], t[i], t[i + 1], t[i + 2]]
      const head = i === 0 || subjects.has(prev) || modifiers.has(prev)
      if (
        head &&
        ['今天', '明天', '昨天', '早上', '上午', '下午', '晚上', '周末'].includes(w) &&
        (verbs.has(next) || (subjects.has(next) && verbs.has(after)))
      )
        lesson('schedule')
      if (w === '去' && locations.has(next) && verbs.has(after)) lesson('purpose')
      if (w === '最' && adjectives.has(next)) {
        if (next === '近' && after === '的' && locations.has(t[i + 3])) lesson('nearest')
        else if (next !== '近' || locations.has(t[i + 3])) lesson('l2-degree')
      }
      if (
        w === '比' &&
        prev &&
        next &&
        !['较', '赛', '如', '方'].includes(next) &&
        t.slice(i + 2).some((a) => adjectives.has(a))
      )
        lesson(t.includes('得') ? 'l2-skills' : 'l2-compare')
      if (w === '一起' && verbs.has(next))
        add(
          '一起 + action',
          'Place 一起 before the action people do together. Name a companion with 跟 or 和 before 一起.',
        )
      if (['经常', '常', '有时'].includes(w) && head && (next === '在' || verbs.has(next)))
        lesson('l2-frequency')
      if (w === '别' && head && (next === '再' || verbs.has(next))) lesson('l2-dont')
      if (w === '可能' && head && predicate(next)) lesson('l2-maybe')
      if (w === '着' && verbs.has(prev)) lesson('l2-continuing')
      if (
        ['完', '懂', '错', '会'].includes(w) &&
        ['学', '看', '听', '读', '写', '说', '喝', '吃', '做', '买', '卖'].includes(prev)
      )
        lesson('l2-result')
      if (
        w === '就' &&
        i > 1 &&
        t.some((v, j) => j < i && v === '一' && verbs.has(t[j + 1])) &&
        verbs.has(next)
      )
        lesson('l2-immediate')
      if (w === '的' && subjects.has(prev) && next && !['确', '士', '话', '吗'].includes(next))
        lesson('de')
      if (
        w === '是' &&
        !either &&
        subjects.has(prev) &&
        next &&
        !['否', '不', '的', '吗'].includes(next) &&
        sounds.has(next)
      )
        lesson('shi')
      if (w === '也' && i > 0 && head && predicate(next))
        add(
          'Subject + 也 + verb',
          'Put 也 before the verb. It means “also” or “too”, even when English puts “too” at the end.',
        )
      if (w === '都' && i > 0 && head && predicate(next))
        add(
          'Group + 都 + verb',
          '都 includes everyone or everything in the group before it. It usually comes before the verb.',
        )
      if (w === '想' && head && verbs.has(next))
        add(
          '想 + verb',
          '想 before an action means “would like to” or “want to”. Keep the action and its object together after 想.',
        )
      if (w === '要' && head && (verbs.has(next) || numbers.test(next))) lesson('want')
      if (w === '喜欢' && next && (verbs.has(next) || subjects.has(next) || sounds.has(next)))
        add(
          '喜欢 + noun or activity',
          'Put what you like directly after 喜欢. It can be a thing or a whole activity, such as 看书.',
        )
      if (['会', '能', '可以'].includes(w) && head && verbs.has(next) && prev !== '可能')
        lesson('ability')
      if (!either && w === '不' && head && predicate(next) && next !== '有') lesson('negative')
      if (!either && (w === '没' || w === '没有') && head && verbs.has(next))
        add(
          '没（有）+ verb',
          'Put 没 or 没有 before a verb for an action that did not happen. Leave off the completed-action 了.',
        )
      if (!either && ['有', '没有'].includes(w) && next && !predicate(next) && sounds.has(next)) {
        if (
          [
            '上',
            '下',
            '里',
            '外',
            '旁边',
            '前面',
            '后面',
            '这里',
            '那里',
            '这儿',
            '那儿',
            '家',
          ].includes(prev)
        )
          lesson('exist')
        else if (subjects.has(prev)) lesson('you')
      }
      if (
        ['在', '正在'].includes(w) &&
        verbs.has(next) &&
        (head || w === '正在' || locations.has(prev))
      )
        lesson('progress')
      if (w === '在' && head && locations.has(next) && !['哪儿', '哪里'].includes(next)) {
        if (verbs.has(after) || (['里', '上', '下', '外'].includes(after) && verbs.has(t[i + 3])))
          lesson('place')
        else lesson('where')
      }
      if (w === '很' && adjectives.has(next)) lesson('adj')
      if (w === '太' && adjectives.has(next) && final === '了')
        add(
          '太 + adjective + 了',
          'Wrap a description in 太 and 了 to express a strong reaction. 太好了 means “That’s great!” and 太贵了 means “It’s too expensive!”',
        )
      if (w === '有点儿' && adjectives.has(next))
        add(
          '有点儿 + adjective',
          'Place 有点儿 before a description to say “a little”. It often softens a complaint.',
        )
      if (['一点儿', '一点'].includes(w) && verbs.has(prev)) lesson('quantity')
      if (
        w === '得' &&
        verbs.has(prev) &&
        (adjectives.has(next) || ['很', '太', '非常'].includes(next))
      )
        add(
          'Verb + 得 + description',
          'Use 得 after the verb to describe how the action is done, as in 说得很慢, “speak slowly”.',
        )
      if (w === '了' && verbs.has(prev) && numbers.test(next)) lesson('aspect')
      if (
        w === '了' &&
        !next &&
        ['下雨', '生病', '病', '冷', '热', '晚'].includes(prev) &&
        !t.includes('太')
      )
        lesson('change')
      if (numbers.test(w) && counters.has(next) && after) lesson('measure')
      if (['这', '那'].includes(w) && counters.has(next) && after) lesson('this')
      if (w === '点' && numbers.test(prev)) lesson('time')
      if (w === '第' && numbers.test(next)) lesson('ordinal')
      if (w === '一下' && verbs.has(prev)) lesson('quantity')
      if (w === '再' && verbs.has(next) && (head || prev === '请')) lesson('again')
      if (w === '和' && subjects.has(prev) && subjects.has(next)) lesson('and')
    }
  }
  if (!notes.size) {
    const match = translatePhrase(text, 'zh')
    if (match?.structure && match.note) add(match.structure, match.note)
  }
  return Array.from(notes, ([pattern, note]) => ({ pattern, note }))
}
