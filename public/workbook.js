import { characterIndex, units } from './sin123.js'

/**
 * @typedef {{
 *   char:string, unit:number, kind:string, prompt:string, cue:string,
 *   choices:string[], answer:string, explain:string, page:number
 * }} Question
 */

// The examples only use characters introduced by the end of the target unit.
// Each key marks the single character hidden in its phrase. Readings are
// written out so neutral tones and changes of reading can be checked in context.
/** @type {Record<string, [string,string,string]>} */
const phrases = {
  // 1
  人: ['三人', 'sān rén', 'three people'],
  你: ['你好', 'nǐ hǎo', 'hello to one person'],
  他: ['他们', 'tāmen', 'they, a group of men'],
  们: ['你们', 'nǐmen', 'you, a group of people'],
  什: ['什么人', 'shénme rén', 'what kind of person'],
  女: ['女人', 'nǚrén', 'woman'],
  好: ['你们好', 'nǐmen hǎo', 'hello, everyone'],
  她: ['她们', 'tāmen', 'they, a group of women'],
  也: ['他也好', 'tā yě hǎo', 'he is fine too'],
  么: ['什么', 'shénme', 'what'],
  // 2
  字: ['学字', 'xué zì', 'learn characters'],
  家: ['一家人', 'yì jiā rén', 'one family'],
  炒: ['炒饭', 'chǎofàn', 'fried rice'],
  食: ['少食', 'shǎo shí', 'eat less'],
  饭: ['炒饭', 'chǎofàn', 'fried rice'],
  子: ['女子', 'nǚzǐ', 'woman'],
  学: ['学好', 'xué hǎo', 'learn well'],
  少: ['人少', 'rén shǎo', 'there are few people'],
  多: ['人多', 'rén duō', 'there are many people'],
  不: ['不好', 'bù hǎo', 'not good'],
  // 3
  口: ['一口饭', 'yì kǒu fàn', 'a mouthful of rice'],
  吃: ['吃饭', 'chī fàn', 'have a meal'],
  吗: ['你在家吗？', 'nǐ zài jiā ma', 'are you at home?'],
  呢: ['你呢？', 'nǐ ne', 'how about you?'],
  名: ['名字', 'míngzi', 'name'],
  右: ['左右', 'zuǒyòu', 'left and right'],
  土: ['土地', 'tǔdì', 'land'],
  块: ['一块', 'yí kuài', 'one piece'],
  地: ['地名', 'dìmíng', 'place name'],
  在: ['她在家', 'tā zài jiā', 'she is at home'],
  坐: ['你坐', 'nǐ zuò', 'take a seat'],
  左: ['左右', 'zuǒyòu', 'left and right'],
  公: ['公子', 'gōngzǐ', 'young gentleman'],
  // 4
  田: ['田地', 'tiándì', 'farmland'],
  里: ['家里', 'jiā lǐ', 'at home'],
  男: ['男人', 'nánrén', 'man'],
  和: ['你和他', 'nǐ hé tā', 'you and him'],
  香: ['饭香', 'fàn xiāng', 'the aroma of rice'],
  种: ['一种', 'yì zhǒng', 'one kind'],
  大: ['大学', 'dàxué', 'university'],
  太: ['太多', 'tài duō', 'too many'],
  中: ['中学', 'zhōngxué', 'secondary school'],
  白: ['白饭', 'báifàn', 'plain white rice'],
  百: ['三百', 'sān bǎi', 'three hundred'],
  的: ['她的家', 'tā de jiā', 'her home'],
  便: ['不便', 'búbiàn', 'inconvenient'],
  // 5
  水: ['冰水', 'bīngshuǐ', 'ice water'],
  汁: ['汁水', 'zhīshuǐ', 'juice or liquid in food'],
  汉: ['汉字', 'Hànzì', 'Chinese character'],
  没: ['没人', 'méi rén', 'nobody'],
  冰: ['冰块', 'bīngkuài', 'ice cube'],
  冷: ['冷水', 'lěngshuǐ', 'cold water'],
  天: ['三天', 'sān tiān', 'three days'],
  了: ['天冷了', 'tiān lěng le', 'it has turned cold'],
  小: ['小学', 'xiǎoxué', 'primary school'],
  儿: ['女儿', 'nǚ’ér', 'daughter'],
  个: ['五个人', 'wǔ ge rén', 'five people'],
  馆: ['饭馆', 'fànguǎn', 'restaurant'],
  // 6
  金: ['金子', 'jīnzi', 'gold'],
  钱: ['多少钱？', 'duōshao qián', 'how much money?'],
  银: ['银子', 'yínzi', 'silver'],
  钟: ['大钟', 'dàzhōng', 'large bell'],
  心: ['小心', 'xiǎoxīn', 'be careful'],
  快: ['太快了', 'tài kuài le', 'too fast'],
  慢: ['太慢了', 'tài màn le', 'too slow'],
  忙: ['不忙', 'bù máng', 'not busy'],
  上: ['地上', 'dì shang', 'on the ground'],
  下: ['地下', 'dìxià', 'underground'],
  卡: ['饭卡', 'fànkǎ', 'meal card'],
  先: ['你先吃', 'nǐ xiān chī', 'you eat first'],
  灯: ['灯火', 'dēnghuǒ', 'lights'],
  洗: ['洗一下', 'xǐ yíxià', 'give it a quick wash'],
  // 7
  日: ['生日', 'shēngrì', 'birthday'],
  明: ['明天', 'míngtiān', 'tomorrow'],
  昨: ['昨天', 'zuótiān', 'yesterday'],
  时: ['小时', 'xiǎoshí', 'hour'],
  间: ['时间', 'shíjiān', 'time'],
  星: ['火星', 'Huǒxīng', 'Mars'],
  早: ['早饭', 'zǎofàn', 'breakfast'],
  远: ['太远了', 'tài yuǎn le', 'too far'],
  近: ['远近', 'yuǎnjìn', 'distance, far and near'],
  还: ['还在家', 'hái zài jiā', 'still at home'],
  这: ['这个人', 'zhè ge rén', 'this person'],
  生: ['学生', 'xuésheng', 'student'],
  元: ['十元', 'shí yuán', 'ten yuan'],
  斤: ['三斤', 'sān jīn', 'one and a half kilograms'],
  文: ['中文', 'Zhōngwén', 'Chinese language'],
  见: ['明天见', 'míngtiān jiàn', 'see you tomorrow'],
  现: ['现在', 'xiànzài', 'now'],
  // 8
  木: ['木板', 'mùbǎn', 'wooden board'],
  杯: ['一杯水', 'yì bēi shuǐ', 'a glass of water'],
  机: ['手机', 'shǒujī', 'mobile phone'],
  板: ['板子', 'bǎnzi', 'a plank'],
  果: ['水果', 'shuǐguǒ', 'fruit'],
  手: ['洗手', 'xǐ shǒu', 'wash your hands'],
  打: ['打字', 'dǎ zì', 'type characters'],
  找: ['找人', 'zhǎo rén', 'look for someone'],
  提: ['提水', 'tí shuǐ', 'carry water'],
  几: ['几天？', 'jǐ tiān', 'how many days?'],
  是: ['我是学生', 'wǒ shì xuésheng', 'I am a student'],
  题: ['题字', 'tí zì', 'write an inscription'],
  我: ['我们', 'wǒmen', 'we'],
  // 9
  月: ['三月', 'sānyuè', 'March'],
  期: ['星期三', 'xīngqīsān', 'Wednesday'],
  园: ['公园', 'gōngyuán', 'public park'],
  国: ['中国', 'Zhōngguó', 'China'],
  因: ['因果', 'yīnguǒ', 'cause and effect'],
  山: ['山上', 'shān shang', 'on the mountain'],
  出: ['出去', 'chūqu', 'go out'],
  千: ['五千', 'wǔ qiān', 'five thousand'],
  年: ['明年', 'míngnián', 'next year'],
  来: ['出来', 'chūlai', 'come out'],
  去: ['去年', 'qùnián', 'last year'],
  铁: ['地铁', 'dìtiě', 'subway'],
  错: ['错了', 'cuò le', 'that is wrong'],
  楼: ['楼下', 'lóuxià', 'downstairs'],
  桌: ['桌子', 'zhuōzi', 'table'],
  // 10
  丝: ['红丝', 'hóng sī', 'red silk thread'],
  红: ['红灯', 'hóngdēng', 'red light'],
  给: ['给我', 'gěi wǒ', 'give it to me'],
  点: ['三点', 'sān diǎn', 'three o’clock'],
  黑: ['黑板', 'hēibǎn', 'blackboard'],
  热: ['热水', 'rèshuǐ', 'hot water'],
  工: ['工人', 'gōngrén', 'worker'],
  合: ['合上', 'hé shang', 'close together'],
  高: ['高山', 'gāoshān', 'high mountain'],
  丁: ['丁香', 'dīngxiāng', 'lilac'],
  订: ['订饭', 'dìng fàn', 'order a meal'],
  午: ['中午', 'zhōngwǔ', 'noon'],
  牛: ['水牛', 'shuǐniú', 'water buffalo'],
  搞: ['搞错', 'gǎo cuò', 'make a mistake'],
  换: ['换钱', 'huàn qián', 'exchange money'],
  // 11
  怎: ['怎么', 'zěnme', 'how'],
  想: ['我想家', 'wǒ xiǎng jiā', 'I miss home'],
  您: ['您好', 'nín hǎo', 'a polite hello'],
  思: ['心思', 'xīnsi', 'thoughts on one’s mind'],
  肉: ['牛肉', 'niúròu', 'beef'],
  肚: ['肚子', 'dùzi', 'belly'],
  有: ['没有', 'méiyǒu', 'do not have'],
  相: ['相见', 'xiāngjiàn', 'see each other'],
  开: ['开心', 'kāixīn', 'happy'],
  关: ['关灯', 'guān dēng', 'turn off the light'],
  从: ['从小', 'cóngxiǎo', 'since childhood'],
  以: ['以上', 'yǐshàng', 'and above'],
  玩: ['好玩', 'hǎowán', 'fun'],
  阳: ['太阳', 'tàiyáng', 'sun'],
  晒: ['晒太阳', 'shài tàiyáng', 'bask in the sun'],
  晚: ['晚上', 'wǎnshang', 'evening'],
  // 12
  言: ['语言', 'yǔyán', 'language'],
  语: ['汉语', 'Hànyǔ', 'spoken Chinese'],
  认: ['认识', 'rènshi', 'be acquainted with'],
  识: ['识字', 'shí zì', 'recognize written characters'],
  记: ['日记', 'rìjì', 'diary'],
  课: ['上课', 'shàng kè', 'attend class'],
  说: ['说中文', 'shuō Zhōngwén', 'speak Chinese'],
  话: ['说话', 'shuō huà', 'speak'],
  只: ['只有', 'zhǐyǒu', 'only have'],
  回: ['回家', 'huí jiā', 'return home'],
  同: ['同学', 'tóngxué', 'classmate'],
  司: ['公司', 'gōngsī', 'company'],
  迎: ['迎上去', 'yíng shang qu', 'go forward to meet someone'],
  迟: ['迟早', 'chízǎo', 'sooner or later'],
  道: ['一道题', 'yí dào tí', 'one exercise question'],
  汤: ['热汤', 'rè tāng', 'hot soup'],
  池: ['水池', 'shuǐchí', 'pool of water'],
  // 13
  广: ['广大', 'guǎngdà', 'vast'],
  店: ['饭店', 'fàndiàn', 'a restaurant or hotel'],
  座: ['一座山', 'yí zuò shān', 'one mountain'],
  厂: ['工厂', 'gōngchǎng', 'factory'],
  厅: ['大厅', 'dàtīng', 'main hall'],
  川: ['四川', 'Sìchuān', 'Sichuan'],
  州: ['广州', 'Guǎngzhōu', 'Guangzhou'],
  觉: ['不觉', 'bùjué', 'without realizing it'],
  东: ['东北', 'dōngběi', 'northeast'],
  南: ['东南', 'dōngnán', 'southeast'],
  西: ['西北', 'xīběi', 'northwest'],
  北: ['北上', 'běishàng', 'head north'],
  比: ['比我高', 'bǐ wǒ gāo', 'taller than me'],
  谈: ['谈话', 'tánhuà', 'have a conversation'],
  该: ['该上课了', 'gāi shàng kè le', 'it is time for class'],
  // 14
  走: ['走开', 'zǒu kāi', 'step away'],
  赶: ['赶车', 'gǎn chē', 'hurry to catch a bus'],
  起: ['起来', 'qǐlai', 'stand up'],
  车: ['火车', 'huǒchē', 'train'],
  辆: ['一辆车', 'yí liàng chē', 'one vehicle'],
  轮: ['车轮', 'chēlún', 'wheel of a vehicle'],
  软: ['心软', 'xīn ruǎn', 'soft-hearted'],
  干: ['晒干', 'shài gān', 'dry in the sun'],
  两: ['两个人', 'liǎng ge rén', 'two people'],
  可: ['可以', 'kěyǐ', 'may, can'],
  句: ['一句话', 'yí jù huà', 'a sentence'],
  够: ['不够', 'bú gòu', 'not enough'],
  宜: ['合宜', 'héyí', 'appropriate'],
  室: ['一室一厅', 'yí shì yì tīng', 'one bedroom and one living room'],
  宾: ['宾馆', 'bīnguǎn', 'hotel'],
  场: ['广场', 'guǎngchǎng', 'public square'],
  城: ['城里', 'chéng lǐ', 'in town'],
  // 15
  耳: ['耳机', 'ěrjī', 'earphones'],
  闻: ['听闻', 'tīngwén', 'hear about'],
  取: ['取钱', 'qǔ qián', 'withdraw money'],
  门: ['开门', 'kāi mén', 'open the door'],
  又: ['又来了', 'yòu lái le', 'came again'],
  友: ['友好', 'yǒuhǎo', 'friendly'],
  双: ['一双手', 'yì shuāng shǒu', 'a pair of hands'],
  叫: ['叫我', 'jiào wǒ', 'call me'],
  吵: ['太吵了', 'tài chǎo le', 'too noisy'],
  听: ['听说', 'tīngshuō', 'hear that someone said'],
  唱: ['他唱', 'tā chàng', 'he sings'],
  味: ['味道', 'wèidao', 'taste or smell'],
  知: ['知道', 'zhīdao', 'know'],
  问: ['问好', 'wèn hǎo', 'send greetings'],
  价: ['价钱', 'jiàqian', 'price'],
  烟: ['香烟', 'xiāngyān', 'cigarette'],
}

// Parts are indexed by position, not etymology. Only the visible part is tested.
// For example, 月 on the left of 肚 represents flesh, not the moon.
/** @type {[string, string, string][]} */
const forms = [
  ['on the left', '亻', '你他们什付便价'],
  ['on the left', '女', '好她'],
  ['on the left', '火', '炒灯烟'],
  ['on the left', '饣', '饭馆'],
  ['on the left', '口', '吃吗呢叫吵听唱味'],
  ['on the left', '土', '块地场城'],
  ['on the left', '禾', '和种'],
  ['on the left', '氵', '汁汉没洗汤池'],
  ['on the left', '冫', '冰冷'],
  ['on the left', '钅', '钱银钟铁错'],
  ['on the left', '忄', '快慢忙'],
  ['on the left', '日', '明昨时晒晚'],
  ['on the left', '木', '杯机板楼相'],
  ['on the left', '扌', '打找提搞换'],
  ['on the left', '月', '朋肚'],
  ['on the left', '纟', '红给'],
  ['on the left', '讠', '订语认识记课说话谈该'],
  ['on the left', '走', '赶起'],
  ['on the left', '车', '辆轮软'],
  ['on the left', '耳', '取'],
  ['at the top', '宀', '字家宜室宾'],
  ['at the top', '田', '男'],
  ['at the top', '禾', '香'],
  ['at the top', '日', '星早'],
  ['at the bottom', '口', '名右合'],
  ['at the bottom', '土', '坐在'],
  ['at the bottom', '木', '桌'],
  ['at the bottom', '灬', '点黑热'],
  ['at the bottom', '心', '怎想您思'],
  ['at the lower left', '辶', '远近还这迎迟道'],
  ['around the outside', '囗', '园国因回'],
  ['at the upper left', '广', '店座'],
  ['at the upper left', '厂', '厅厢'],
  ['around the top and sides', '门', '闻问'],
]

/** @type {Record<string,string>} */
const glosses = {
  什: 'first syllable of “what”',
  么: 'last syllable of “what”',
  介: 'first syllable of “introduce”',
  你: 'you, informal',
  您: 'you, polite',
  子: 'child',
}

/** @type {Record<string,string>} */
const tips = {
  他: 'Both 他 and 她 sound like tā. Read the left side to tell them apart.',
  她: 'The 女 on the left distinguishes 她 from 他.',
  火: 'Find 火 on the left of 炒, the character for stir-frying.',
  禾: 'The short sloping stroke at the top of 禾 also appears in 香.',
  白: 'Start 白 with a short sloping stroke. 百 begins with a horizontal stroke.',
  百: 'The horizontal stroke above 白 turns it into 百.',
  介: 'Look for two downward strokes under the 人 shape.',
  冰: 'Count two strokes in 冫 on the left and four in 水 on the right.',
  快: 'Compare 快 and 块. They sound alike but only 快 has the heart form 忄.',
  提: 'Both 提 and 题 sound like tí. Find the hand 扌 in 提.',
  朋: 'Write two 月 shapes side by side to make 朋.',
  午: 'The vertical stroke reaches the top line in 午 and crosses it in 牛.',
  肚: 'The 月 shape on the left of 肚 represents flesh.',
  座: 'Put 坐 under 广 to form 座.',
  厢: 'Look for 相 under the sloping roof 厂.',
  闻: 'The 耳 inside the door 门 is a clue to hearing.',
  问: 'Find 口 inside 门. A mouth can ask a question.',
}

/** @type {Record<string,string>} */
const wordParts = {
  什: 'starts the word for “what”',
  么: 'ends the word for “what”',
  介: 'starts the word for “introduce”',
}

/** @param {string} ch */
const gloss = (ch) => glosses[ch] || characterIndex[ch][1]

// Same-sound characters, similar silhouettes and semantic neighbors receive
// priority over random alternatives. The pool is cut off at the current unit.
const contrasts = [
  '人个介从',
  '他她地也池',
  '你您他们',
  '好女子字学',
  '什们么',
  '多少小大太天',
  '火炒少吵',
  '饭板馆店',
  '左右在',
  '口日田白回',
  '口吗呢吃名',
  '土工午牛',
  '坐座',
  '公司工',
  '禾木手',
  '男田里',
  '和种钟中',
  '白百日',
  '的地',
  '水冰汁没冷汉',
  '儿几九',
  '块快',
  '金钱银钟铁错',
  '心思怎想您',
  '忙慢快',
  '上下卡',
  '灯丁订厅打',
  '洗先',
  '日早明昨星时',
  '远元园近还',
  '名明朋',
  '天日月年',
  '文闻问',
  '木杯机板桌楼',
  '找我打手提',
  '题提是',
  '几机斤金',
  '朋明月肉肚',
  '园国因回',
  '千午牛干',
  '来去出',
  '红给丝',
  '黑热点',
  '合和禾',
  '高搞',
  '想相思',
  '有友又右',
  '开关',
  '晚玩',
  '语话言说',
  '认识只记课',
  '同司回',
  '池迟吃',
  '广厂厅店厢',
  '川州',
  '西东南北',
  '比北',
  '赶起走',
  '车东轮辆软',
  '两肉',
  '室宾宜字家',
  '场厂城',
  '耳取闻问门',
  '双又友',
  '知只识',
]

// Some English entries overlap when shown without a sentence.
const overlaps = [
  '什么',
  '你您',
  '子儿',
  '知认识',
  '打玩',
  '迟晚',
  '想思',
  '言话语文',
  '日天阳',
  '室间',
  '斤千',
  '厅馆',
  '听闻',
  '给付',
  '从以',
  '迟慢',
  '国州',
  '字文',
  '快忙',
  '右又',
  '了的',
]

/** @type {Map<string, number>} */
const lessons = new Map()
for (const u of units) for (const c of u.chars) lessons.set(c, u.id)

/** @param {number} seed */
function shuffle(seed) {
  let n = seed >>> 0
  return (/** @type {string[]} */ source) => {
    const list = [...source]
    for (let i = list.length - 1; i > 0; i--) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0
      const j = Math.floor((n / 4294967296) * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
}

const vowels = ['aāáǎà', 'eēéěè', 'iīíǐì', 'oōóǒò', 'uūúǔù', 'üǖǘǚǜ']
const toneNames = [
  'a neutral tone',
  'a high, level first tone',
  'a rising second tone',
  'a low third tone',
  'a falling fourth tone',
]
/** @param {string} py */
function tones(py) {
  const group = vowels.find((row) => [...row.slice(1)].some((mark) => py.includes(mark)))
  // The unmarked syllables in this index are de, le, ma, me, men and ne.
  const row = group || (py.includes('a') ? vowels[0] : vowels[1])
  const at = [...py].findIndex((c) => row.includes(c))
  const tone = row.indexOf(py[at])
  const variants = [...row].map((c) => py.slice(0, at) + c + py.slice(at + 1))
  return { variants, tone }
}

/**
 * One deterministic task per target, in caller order. A different seed rotates
 * each target through its available kinds without changing its lesson or page.
 * @param {string[]} chars
 * @param {number} seed
 * @returns {Question[]}
 */
export function questionsFor(chars, seed) {
  const turn = Number.isFinite(seed) ? Math.trunc(seed) : 0
  return chars.map((char, i) => {
    const unit = lessons.get(char)
    if (!unit) throw new RangeError('Expected a character from SIN 123 units 1–15.')
    const [py, , page] = characterIndex[char]
    const meaning = gloss(char)
    const example = phrases[char]
    const form = forms.find(
      ([, part, letters]) =>
        letters.includes(char) &&
        units.slice(0, unit).some((u) => u.radicals.includes(part) || u.chars.includes(part)),
    )
    const order = shuffle(
      Math.imul(turn + 1, 2654435761) ^ Math.imul(i + 1, 2246822519) ^ char.charCodeAt(0),
    )
    const modes = ['Recognition', 'Pinyin', 'Meaning']
    if (example) modes.push('In context')
    if (form) modes.push('Components')
    const kind = modes[(((turn + i) % modes.length) + modes.length) % modes.length]
    const intro = char + ' (' + py + ') · ' + meaning + '.'
    const usage = example ? example[0] + ' (' + example[1] + ') means “' + example[2] + '”.' : ''
    const structure = form ? 'Look for ' + form[1] + ' ' + form[0] + ' of ' + char + '.' : ''
    const tip = tips[char] || structure
    let explain = intro + ' ' + (tip || usage)
    let answer = char,
      cue = py,
      prompt = wordParts[char]
        ? 'Which character ' + wordParts[char] + '?'
        : 'Which character means “' + meaning + '”?'
    /** @type {string[]} */
    let decoys = []
    if (kind === 'Pinyin') {
      cue = char
      answer = py
      prompt = wordParts[char]
        ? 'Which syllable ' + wordParts[char] + '?'
        : 'Which reading means “' + meaning + '”?'
      const { variants, tone } = tones(py)
      decoys = order(variants.filter((v) => v !== py))
      explain = char + ' is read ' + py + ' with ' + toneNames[tone] + '. ' + (usage || tip)
    } else if (kind === 'Components' && form) {
      const [location, part] = form
      prompt = 'Which component is ' + location + '?'
      cue = char
      answer = part
      const taught = units.slice(0, unit).flatMap((u) => u.radicals.split(' '))
      // Some fonts make the enclosure and mouth indistinguishable in isolation.
      decoys = [...order([...new Set(taught)]), ...order([...units[unit - 1].chars])].filter(
        (c) => c !== char && c !== (part === '囗' ? '口' : '囗'),
      )
      explain = [structure, intro].join(' ')
    } else {
      const confused = order(
        contrasts.filter((group) => group.includes(char)).flatMap((group) => [...group]),
      )
      const pool = [...new Set([...confused, ...order([...units[unit - 1].chars])])].filter(
        (other) => other !== char && (lessons.get(other) ?? Infinity) <= unit,
      )
      if (kind === 'Meaning') {
        prompt = 'What does this character mean when read as ' + py + '?'
        cue = char
        answer = meaning
        decoys = pool
          .filter((other) => !overlaps.some((row) => row.includes(char) && row.includes(other)))
          .map(gloss)
        explain = intro + ' ' + (usage || tip)
      } else {
        decoys = pool
        if (kind === 'In context' && example) {
          prompt = 'Complete the phrase for “' + example[2] + '”.'
          cue = example[0].replace(char, '□')
          explain = usage + ' ' + intro
        }
      }
    }
    const choices = order([answer, ...[...new Set(decoys)].filter((d) => d !== answer).slice(0, 3)])
    return { char, unit, kind, prompt, cue, choices, answer, explain, page }
  })
}
