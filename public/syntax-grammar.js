import { lessons, related, lessonLabel } from './sin107.js'
import { normalize } from './textbook.js'

// Original study notes. Each pair follows the same cross-volume path as the
// topic-based study plan. Brackets indicate the parts to notice in each line.
/** @typedef {[string, string, string]} Example */
/** @typedef {{title:string, formula:string, use:string, model:Example, extra:Example, tip:string}} Note */
/** @type {Array<{topic:string, title:string, contrast:string, first:Note, second:Note}>} */
const pairs = [
  {
    topic: 'Conversation',
    title: 'Greetings and invitations',
    contrast:
      'In 您好, 好 is part of the greeting. After a suggestion, 好吗 asks if the plan works for the other person.',
    first: {
      title: 'Greet the right person',
      formula: '你 / 您 / 你们 + 好',
      use: 'Choose 您 for one person you are addressing respectfully. When greeting a group, put 们 after 你.',
      model: ['李老师，[您好]！', 'Lǐ lǎoshī, nín hǎo!', 'Hello, Teacher Li!'],
      extra: ['同学们，[你们好]！', 'Tóngxuémen, nǐmen hǎo!', 'Hello, everyone!'],
      tip: 'In 你好 (nǐ hǎo), the first of the two third tones sounds like a rising tone. The neutral 们 in 你们好 separates them.',
    },
    second: {
      title: 'Suggest a plan',
      formula: 'proposal + 好吗？',
      use: 'Make a complete suggestion, then add 好吗 to ask for agreement. An answer can be as short as 好.',
      model: ['我们明天去，[好吗]？', 'Wǒmen míngtiān qù, hǎo ma?', 'Shall we go tomorrow?'],
      extra: [
        '我们先喝茶，[再]看书，[好吗]？',
        'Wǒmen xiān hē chá, zài kàn shū, hǎo ma?',
        'Shall we have tea first and then read?',
      ],
      tip: 'Use 先 for the first step and 再 for the next one. With 让, name the person who acts before the action, as in 让我想想.',
    },
  },
  {
    topic: 'Conversation',
    title: 'Polite responses and requests',
    contrast:
      '不 in 不客气 is part of a polite response. To ask someone to stop doing something, switch to 别 or 不要 before the action.',
    first: {
      title: 'Thank someone',
      formula: '谢谢 + person',
      use: 'Put the person being thanked after 谢谢. Use 不客气 to reply to thanks.',
      model: ['[谢谢您]，张老师！', 'Xièxie nín, Zhāng lǎoshī!', 'Thank you, Teacher Zhang!'],
      extra: ['[不客气]，明天见！', 'Bú kèqi, míngtiān jiàn!', 'You’re welcome. See you tomorrow!'],
      tip: 'The second syllable of 谢谢 is light. In 不客气, 不 sounds like bú before the fourth tone of 客.',
    },
    second: {
      title: 'Ask someone to stop',
      formula: '别 / 不要 + action + 了',
      use: 'Put 别 or 不要 before an action you want someone to avoid. Final 了 often signals that something needs to change now.',
      model: [
        '[别]看手机[了]，吃饭吧！',
        'Bié kàn shǒujī le, chīfàn ba!',
        'Put your phone away and eat!',
      ],
      extra: [
        '太晚了，[不要]再喝茶[了]。',
        'Tài wǎn le, bú yào zài hē chá le.',
        'It’s too late. Don’t have any more tea.',
      ],
      tip: 'The phrase 对身体好 means “good for your health.” Use 对 before the person or thing that benefits.',
    },
  },
  {
    topic: 'Conversation',
    title: 'Asking what and why',
    contrast:
      '什么 stands where a name or object would go. 怎么 before an unexpected action asks what explains it. Both questions work without 吗.',
    first: {
      title: 'Find out a name',
      formula: 'person + 叫 + 什么名字？',
      use: 'Use 叫 to give a name. Replace the name with 什么名字 to ask for it, keeping the same word order.',
      model: ['她叫[什么名字]？', 'Tā jiào shénme míngzi?', 'What is her name?'],
      extra: ['她[是]你们的老师[吗]？', 'Tā shì nǐmen de lǎoshī ma?', 'Is she your teacher?'],
      tip: 'Use 是 before a role such as 老师. Add 吗 to check a statement when you expect a yes or no answer.',
    },
    second: {
      title: 'Ask about a surprise',
      formula: 'person + 怎么 + action？',
      use: 'When an action is unexpected, 怎么 can mean “how come?” The situation tells you whether the speaker wants a reason or a method.',
      model: [
        '你今天[怎么]没去学校？',
        'Nǐ jīntiān zěnme méi qù xuéxiào?',
        'How come you didn’t go to school today?',
      ],
      extra: [
        '[因为]我生病了，[所以]我没去。',
        'Yīnwèi wǒ shēngbìng le, suǒyǐ wǒ méi qù.',
        'I didn’t go because I was sick.',
      ],
      tip: '因为 introduces the cause and 所以 introduces the result. For a repeated routine, 天天 means “every day.”',
    },
  },
  {
    topic: 'People and things',
    title: 'Keeping or dropping a noun',
    contrast:
      '的 links a description to a noun. When both speakers know the noun, the description can stand alone with 的.',
    first: {
      title: 'Show who owns something',
      formula: 'owner + 的 + noun',
      use: 'Start with the owner. Put 的 between the owner and the thing that belongs to them.',
      model: ['这是[我朋友的]杯子。', 'Zhè shì wǒ péngyou de bēizi.', 'This is my friend’s cup.'],
      extra: ['那是[谁的]书？', 'Nà shì shéi de shū?', 'Whose book is that?'],
      tip: '谁 replaces the owner. To ask the other person the same question, try 你呢 after giving your own answer.',
    },
    second: {
      title: 'Identify one of several',
      formula: 'description + 的',
      use: 'Use a color, position or owner followed by 的 when the listener already knows which kind of thing you are talking about.',
      model: [
        '这两个杯子，我要[左边的]。',
        'Zhè liǎng ge bēizi, wǒ yào zuǒbian de.',
        'Of these two cups, I want the one on the left.',
      ],
      extra: [
        '请让我看[一下][红色的]。',
        'Qǐng ràng wǒ kàn yíxià hóngsè de.',
        'Please let me take a look at the red one.',
      ],
      tip: '一下 after a verb makes the action brief and can soften a request. 真 before an adjective adds emphasis, as in 真漂亮.',
    },
  },
  {
    topic: 'People and things',
    title: 'Ages and differences',
    contrast:
      'An age tells you how old one person is. A comparison with 比 gives the difference between two people. The number follows 大 or 小.',
    first: {
      title: 'Give an age',
      formula: 'person + number + 岁',
      use: 'Put the age directly after the person or a time word such as 今年. 几岁 usually asks about a small child.',
      model: [
        '我妹妹今年[八岁]。',
        'Wǒ mèimei jīnnián bā suì.',
        'My younger sister is eight this year.',
      ],
      extra: ['你家有[几口人]？', 'Nǐ jiā yǒu jǐ kǒu rén?', 'How many people are in your family?'],
      tip: 'Use 口 to count people in a household. For an older person, 多大 asks about age without suggesting a small number.',
    },
    second: {
      title: 'Measure a difference',
      formula: 'A + 比 + B + adjective + amount',
      use: 'Start with the person you are describing and put the reference person after 比. 大 and 小 can mean older and younger.',
      model: [
        '我[比]妹妹[大五岁]。',
        'Wǒ bǐ mèimei dà wǔ suì.',
        'I am five years older than my sister.',
      ],
      extra: [
        '[唱歌的]女孩[可能]比我小。',
        'Chànggē de nǚhái kěnéng bǐ wǒ xiǎo.',
        'The girl singing might be younger than me.',
      ],
      tip: 'Put 可能 before the comparison to express uncertainty. A verb phrase with 的 can identify the person being compared.',
    },
  },
  {
    topic: 'Actions',
    title: 'Knowing how and doing well',
    contrast:
      '会 before a verb describes a learned skill. 得 after the verb tells the listener how well the action is performed.',
    first: {
      title: 'Talk about a skill',
      formula: 'person + 会 + action',
      use: 'Put 会 before an action someone has learned to do. To say you cannot do it yet, use 还不会.',
      model: ['我[会写]汉字。', 'Wǒ huì xiě hànzì.', 'I can write Chinese characters.'],
      extra: ['这个字[怎么写]？', 'Zhège zì zěnme xiě?', 'How do you write this character?'],
      tip: '怎么 before the verb can ask about a method. To describe something directly, use 很 and an adjective, as in 这个字很难.',
    },
    second: {
      title: 'Describe performance',
      formula: 'verb + 得 + description',
      use: 'Follow the action with 得 and a description. When you also name the object, one option is to repeat the verb before 得.',
      model: [
        '她写汉字[写得很好]。',
        'Tā xiě hànzì xiě de hěn hǎo.',
        'She writes Chinese characters very well.',
      ],
      extra: ['她[写得比我快]。', 'Tā xiě de bǐ wǒ kuài.', 'She writes faster than I do.'],
      tip: 'In this comparison, the phrase 比我 follows 得, and 快 comes last. Read 得 lightly as de.',
    },
  },
  {
    topic: 'Time',
    title: 'Dates and approaching events',
    contrast:
      'A date locates an event on the calendar. 就要…了 and 快要…了 tell the listener that the event is close.',
    first: {
      title: 'Read a calendar date',
      formula: 'month + 月 + day + 号',
      use: 'Say the larger time unit first. 月 marks the month, and 号 marks the day of the month in speech.',
      model: ['明天[六月八号]。', 'Míngtiān liù yuè bā hào.', 'Tomorrow is June eighth.'],
      extra: [
        '我[星期五]去学校看书。',
        'Wǒ xīngqīwǔ qù xuéxiào kàn shū.',
        'I’m going to school to read on Friday.',
      ],
      tip: 'Use 星期几 to ask for the day of the week. After 去 and a place, another verb can explain why you are going.',
    },
    second: {
      title: 'Announce something soon',
      formula: '就要 / 快要 + action + 了',
      use: 'Use 就要 with a specific near-future time. 快要 is useful when the event is about to happen and the exact time is left open.',
      model: [
        '我们明天[就要]回家[了]。',
        'Wǒmen míngtiān jiù yào huí jiā le.',
        'We’re heading home tomorrow!',
      ],
      extra: [
        '电影[快要]开始[了]！',
        'Diànyǐng kuài yào kāishǐ le!',
        'The movie is about to start!',
      ],
      tip: 'Final 了 signals a new situation here. With a clock time, 都…了 can express surprise, as in 都十点了！',
    },
  },
  {
    topic: 'Conversation',
    title: 'From preference to decision',
    contrast:
      '想 leaves room for a choice. 就 signals that the speaker has settled on something, often with 吧 to invite agreement.',
    first: {
      title: 'Say what you want',
      formula: 'person + 想 + action',
      use: 'Put 想 before a verb to say what you would like to do. Keep the thing you want to buy, eat or drink after the verb.',
      model: [
        '我[想买]两个苹果。',
        'Wǒ xiǎng mǎi liǎng ge píngguǒ.',
        'I’d like to buy two apples.',
      ],
      extra: ['两个苹果[多少钱]？', 'Liǎng ge píngguǒ duōshao qián?', 'How much are two apples?'],
      tip: '个 sits between the number and 苹果. For two of something, use 两 before this measure word. A price of 五块 means five yuan.',
    },
    second: {
      title: 'Settle on a choice',
      formula: '就 + choice + 吧',
      use: 'Put 就 before the action or item you have decided on. Here 吧 makes the choice sound like a suggestion.',
      model: ['我们[就买这件吧]。', 'Wǒmen jiù mǎi zhè jiàn ba.', 'Let’s go with this one.'],
      extra: [
        '这件衣服[还不错]，就是[有点儿贵]。',
        'Zhè jiàn yīfu hái búcuò, jiùshì yǒudiǎnr guì.',
        'This piece of clothing is pretty good, just a little expensive.',
      ],
      tip: '还不错 gives a mildly positive opinion. Use 有点儿 before an adjective to voice a small reservation.',
    },
  },
  {
    topic: 'Place',
    title: 'Location and distance',
    contrast:
      '在 places something at a location. 离 introduces a reference point for measuring distance or time.',
    first: {
      title: 'Locate an action',
      formula: 'person + 在 + place + verb',
      use: 'Put 在 and the place before the main action to say where it happens. If location is all you want to give, you can stop after the place.',
      model: [
        '姐姐[在医院]工作。',
        'Jiějie zài yīyuàn gōngzuò.',
        'My older sister works at a hospital.',
      ],
      extra: ['小猫[在椅子下面]。', 'Xiǎomāo zài yǐzi xiàmian.', 'The kitten is under the chair.'],
      tip: 'Place words such as 下面 come after the object. Replace the whole location with 哪儿 to ask where.',
    },
    second: {
      title: 'Describe distance',
      formula: 'A + 离 + B + distance',
      use: 'Start with the place you are describing. Put the reference point after 离, then give a distance or use 近 or 远.',
      model: [
        '医院[离我家很近]。',
        'Yīyuàn lí wǒ jiā hěn jìn.',
        'The hospital is very close to my home.',
      ],
      extra: [
        '坐车十分钟[就到]了。',
        'Zuò chē shí fēnzhōng jiù dào le.',
        'It only took ten minutes to get there by car.',
      ],
      tip: '就 can present the travel time as short. If the person is still on the way, 还没到 means “hasn’t arrived yet.”',
    },
  },
  {
    topic: 'Place',
    title: 'What is there and how it is placed',
    contrast:
      '有 tells us something exists at a location. A verb with 着 adds detail about the state we can observe there.',
    first: {
      title: 'Describe what is there',
      formula: 'place + 有 + thing',
      use: 'Lead with a location and introduce what you can find there with 有. To say something is absent, use 没有.',
      model: [
        '桌子上[有一本书]。',
        'Zhuōzi shang yǒu yì běn shū.',
        'There is a book on the table.',
      ],
      extra: ['我[能]坐这儿[吗]？', 'Wǒ néng zuò zhèr ma?', 'May I sit here?'],
      tip: '本 counts books. In requests about using a place, 能 before the action and 吗 at the end can ask permission.',
    },
    second: {
      title: 'Describe a continuing state',
      formula: 'verb + 着',
      use: 'Put 着 after a verb to describe a state that holds while you look at the scene. 放着 describes something resting in a place.',
      model: [
        '桌子上[放着]一本书。',
        'Zhuōzi shang fàngzhe yì běn shū.',
        'A book is lying on the table.',
      ],
      extra: [
        '他[笑着]说：“请[往左]走。”',
        'Tā xiàozhe shuō, “Qǐng wǎng zuǒ zǒu.”',
        'He said with a smile, “Please go left.”',
      ],
      tip: '笑着 gives the way he speaks, and 往 introduces a direction. 不是…吗 can check a fact that you thought was already true.',
    },
  },
  {
    topic: 'Time',
    title: 'A time and a routine',
    contrast:
      'A clock time can describe one event. Put 每天 before the time and 都 before the verb to make the routine explicit.',
    first: {
      title: 'Say when something happens',
      formula: 'person + time (点 / 分) + action',
      use: 'Put the clock time before the action. 点 marks the hour, and 分 marks the minutes.',
      model: [
        '我[七点十分]吃早饭。',
        'Wǒ qī diǎn shí fēn chī zǎofàn.',
        'I have breakfast at 7:10.',
      ],
      extra: ['我们[六点前]回家。', 'Wǒmen liù diǎn qián huí jiā.', 'We’ll be home before six.'],
      tip: 'Put 前 after the reference time to mean “before.” 什么时候 can replace a time phrase to ask when.',
    },
    second: {
      title: 'Describe a habit',
      formula: '每天 + time + 都 + action',
      use: '每 means “every.” Combine it with a period of time and use 都 before the action to emphasize the repeated routine.',
      model: [
        '我[每天]七点[都]吃早饭。',
        'Wǒ měitiān qī diǎn dōu chī zǎofàn.',
        'I have breakfast at seven every day.',
      ],
      extra: [
        '你[是不是]每天都跑步？',
        'Nǐ shì bu shì měitiān dōu pǎobù?',
        'Do you run every day?',
      ],
      tip: '是不是 checks a guess. Skip 吗 when you use it this way. To ask about height, 多 before 高 means “how tall.”',
    },
  },
  {
    topic: 'Descriptions',
    title: 'Intensity and ranking',
    contrast:
      '太…了 describes how strongly something strikes the speaker. 最 ranks it against other choices in a group.',
    first: {
      title: 'React to a description',
      formula: '太 + adjective + 了',
      use: 'Frame an adjective with 太 and 了 to express a strong reaction. Depending on context, it can convey delight or excess.',
      model: ['今天[太热了]！', 'Jīntiān tài rè le!', 'It’s too hot today!'],
      extra: ['明天[会]下雨[吗]？', 'Míngtiān huì xià yǔ ma?', 'Will it rain tomorrow?'],
      tip: 'Here 会 predicts a future event. For a general question about the weather, use 天气怎么样？',
    },
    second: {
      title: 'Choose the most suitable',
      formula: '最 + adjective',
      use: 'Place 最 before an adjective when choosing the highest degree among alternatives. The group may come from the conversation.',
      model: [
        '这三天，今天[最热]。',
        'Zhè sān tiān, jīntiān zuì rè.',
        'Today is the hottest of these three days.',
      ],
      extra: [
        '我[要]和[几个]朋友一起去。',
        'Wǒ yào hé jǐ ge péngyou yìqǐ qù.',
        'I plan to go with a few friends.',
      ],
      tip: '要 can express a plan. Here 几个 means “a few.” In 十多个, 多 means a little over ten.',
    },
  },
  {
    topic: 'Actions',
    title: 'In progress or experienced before',
    contrast:
      '在 goes before an action happening at a particular moment. 过 goes after a verb and says the experience happened before.',
    first: {
      title: 'Describe an action in progress',
      formula: '在 + verb + 呢',
      use: 'Put 在 before the verb to say what someone is doing right then. A final 呢 can make the ongoing action more vivid.',
      model: [
        '我[在]看这部电影[呢]。',
        'Wǒ zài kàn zhè bù diànyǐng ne.',
        'I’m watching this movie right now.',
      ],
      extra: [
        '她在[给爸爸打电话]呢。',
        'Tā zài gěi bàba dǎ diànhuà ne.',
        'She’s talking to her dad on the phone.',
      ],
      tip: 'Use 给 before the person receiving the call. To suggest calling later, add 吧 to the suggestion.',
    },
    second: {
      title: 'Describe an experience',
      formula: 'verb + 过 + object',
      use: 'Put 过 immediately after the action to say someone has had that experience. Use 没 before the verb to say it has never happened.',
      model: ['我[看过]这部电影。', 'Wǒ kànguo zhè bù diànyǐng.', 'I’ve seen this movie.'],
      extra: [
        '[虽然]我去过[两次]，[但是]还想去。',
        'Suīrán wǒ qùguo liǎng cì, dànshì hái xiǎng qù.',
        'Although I’ve been twice, I still want to go.',
      ],
      tip: 'Use 次 to count occasions. 虽然 introduces a fact and 但是 brings in a contrasting point.',
    },
  },
  {
    topic: 'Actions',
    title: 'An action and its result',
    contrast:
      '了 can report that an action took place. 完 explicitly says the whole task was finished. The two can appear together.',
    first: {
      title: 'Report what happened',
      formula: 'verb + 了 + quantity + noun',
      use: 'Place 了 after the verb and before a counted object to report an event. The time can come from context or a word such as 昨天.',
      model: [
        '我昨天[看了]三页书。',
        'Wǒ zuótiān kànle sān yè shū.',
        'I read three pages yesterday.',
      ],
      extra: [
        '我们[都没买]那本书。',
        'Wǒmen dōu méi mǎi nà běn shū.',
        'None of us bought that book.',
      ],
      tip: 'To deny that an action took place, put 没 before the verb and leave out the verb’s 了. 都 before 没 applies the negative to everyone.',
    },
    second: {
      title: 'Name the result',
      formula: 'verb + 完 / 懂 / 错',
      use: 'Put the result directly after the action. 完 indicates finishing, 懂 understanding and 错 doing something incorrectly.',
      model: [
        '我昨天[看完了]那本书。',
        'Wǒ zuótiān kànwán le nà běn shū.',
        'I finished reading that book yesterday.',
      ],
      extra: [
        '我[从第二题]开始就[写错]了。',
        'Wǒ cóng dì èr tí kāishǐ jiù xiěcuò le.',
        'I started making mistakes on the second question.',
      ],
      tip: '从 introduces the starting point. Put 第 before a number to indicate order, as in 第二题.',
    },
  },
  {
    topic: 'Descriptions',
    title: 'Emphasizing details of an event',
    contrast:
      'Both examples assume the event is known. After 是, put the detail in focus. It can be how someone arrived or who arranged something.',
    first: {
      title: 'Focus on how it happened',
      formula: '是 + manner + verb + 的',
      use: 'When the listener already knows that you arrived, use 是…的 to highlight the means of travel.',
      model: ['我们[是坐火车]来[的]。', 'Wǒmen shì zuò huǒchē lái de.', 'We came by train.'],
      extra: [
        '你们[是在哪儿]认识[的]？',
        'Nǐmen shì zài nǎr rènshi de?',
        'Where did you two meet?',
      ],
      tip: 'Keep the question word in the position of the missing information. To focus on a date, place it after 是 in year, month, day order.',
    },
    second: {
      title: 'Focus on who did it',
      formula: 'thing + 是 + person + verb + 的',
      use: 'Introduce the thing you are discussing, then use 是…的 to highlight the person responsible for the action.',
      model: [
        '火车票[是我姐姐]买[的]。',
        'Huǒchēpiào shì wǒ jiějie mǎi de.',
        'It was my older sister who bought the train tickets.',
      ],
      extra: [
        '我到[的时候]，她[已经]买好票了。',
        'Wǒ dào de shíhou, tā yǐjīng mǎihǎo piào le.',
        'By the time I arrived, she had already bought the tickets.',
      ],
      tip: 'Use 的时候 to anchor the time to an event. 已经 before a verb shows something has already happened by then.',
    },
  },
]

export const grammarTopics = [...new Set(pairs.map((pair) => pair.topic))]

export const patterns = lessons.map((lesson) => {
  const other = related(lesson)
  const pair = pairs[(lesson.level === 1 ? lesson : other).id - 1]
  const note = lesson.level === 1 ? pair.first : pair.second
  return { lesson, other, note, topic: pair.topic, title: pair.title, contrast: pair.contrast }
})
/** @typedef {(typeof patterns)[number]} Pattern */
/** @param {string} zh */
export function exampleParts(zh) {
  return zh.split(/\[|\]/)
}
export function exampleText(zh) {
  return exampleParts(zh).join('')
}

const compact = (text) => normalize(text).replace(/[^\p{L}\p{N}]+/gu, '')
function searchFields({ lesson, note, title, topic }) {
  return [
    lessonLabel(lesson.key),
    'lesson ' + lesson.id,
    lesson.title,
    lesson.zh,
    lesson.pattern,
    ...lesson.words.flat(),
    title,
    topic,
    note.title,
    note.formula,
    note.use,
    note.tip,
    ...note.model,
    ...note.extra,
  ].map(compact)
}
const catalog = patterns.map(searchFields)
export function findPatterns(query = '', level = 0, topic = '') {
  const q = compact(
    normalize(query).replace(/([a-z]+)[1-5](?![0-9])/g, (raw, word) =>
      word === 'hsk' ? raw : word,
    ),
  )
  return patterns.filter(
    ({ lesson, topic: group }, i) =>
      (!level || lesson.level === level) &&
      (!topic || group === topic) &&
      (!q || catalog[i].some((text) => text.includes(q))),
  )
}
