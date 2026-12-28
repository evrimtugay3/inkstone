// Original HSK 2 papers 06–10. Spaces mark word boundaries for Pinyin.
// The few connected readings below are explicit, including neutral 过.
import { headwords } from './lexicon.js'
import { level2Headwords } from './level2-list.js'

const readings = new Map([...headwords, ...level2Headwords])
const punctuation = { '，': ',', '。': '.', '？': '?', '！': '!', '/': '\n' }
const forms = new Map([
  ['一2', ['一', 'yí']],
  ['一4', ['一', 'yì']],
  ['不2', ['不', 'bú']],
  ['高姓', ['高', 'Gāo']],
  ['个0', ['个', 'ge']],
  ['里0', ['里', 'li']],
  ['上0', ['上', 'shang']],
  ['过', ['过', 'guò']],
  ['过0', ['过', 'guo']],
  ['___', ['___', '___']],
])

function line(s) {
  let text = '',
    py = '',
    cap = true,
    space = false
  for (const token of s
    .replace(/([，。？！/])/g, ' $1 ')
    .trim()
    .split(/\s+/)) {
    if (Object.hasOwn(punctuation, token)) {
      text += token === '/' ? '\n' : token
      py += punctuation[token]
      space = token !== '/'
      cap = token !== '，'
      continue
    }
    const [word, sound] = forms.get(token) || [token, readings.get(token)]
    if (!sound) throw Error('Missing HSK 2 reading for ' + token)
    text += word
    py += (space ? ' ' : '') + (cap ? sound[0].toUpperCase() + sound.slice(1) : sound)
    space = true
    cap = false
  }
  return { text, py }
}

function question(choices, key, focus, sentence, english, explanation) {
  const { text: prompt, py } = line(sentence)
  const answer = choices.findIndex((c) => c.text === key)
  return { prompt, py, english: english.replace(' / ', '\n'), choices, answer, explanation, focus }
}

// Each group has a spare answer. The order below fixes every shared bank
// independently of prompt text, including the two sets of matching replies.
function group(order, spare, rows) {
  const answers = [...rows.map((row) => row[0]), spare].map((value) => {
    if (/^[a-z]/.test(value)) return { text: value, py: '' }
    const item = line(value)
    if (!/[。！？]$/.test(value)) item.py = readings.get(value)
    return item
  })
  const choices = [...order].map((i) => answers[Number(i)])
  return rows.map(([, focus, prompt, en, tip], i) =>
    question(choices, answers[i].text, focus, prompt, en, tip),
  )
}
function detail(focus, sentence, en, options, key, tip) {
  return question(options.map(line), key, focus, sentence, en, tip)
}

export const readingTwoExtra = [
  [
    ...group('245013', 'chair', [
      [
        'clock7',
        '时',
        '早上 七 时，第 一 班 车 就 开 了。',
        'The first bus leaves at seven in the morning.',
        '七时 is a formal way of writing 七点. Find the clock with its short hand on seven.',
      ],
      [
        'taxi',
        '酒店',
        '从 机场 到 酒店，我们 坐 的 是 出租车。',
        'We took a taxi from the airport to the hotel.',
        '机场 and 酒店 are the two places. 出租车 identifies the vehicle.',
      ],
      [
        'bookshop',
        '门',
        '这 家 书店 的 门 已经 开 了。',
        'The door to this bookshop is already open.',
        'The door belongs to a 书店. Look for the place that sells books.',
      ],
      [
        'water',
        '药',
        '吃 药 的 时候，我 要 喝 水。',
        'I need water when I take my medicine.',
        '吃药 means to take medicine. 水 is what the speaker drinks with it.',
      ],
      [
        'dog',
        '头',
        '那 只 小 狗 的 头 真 大！',
        'That puppy has such a big head!',
        '小狗 names the animal. 头 refers to its head.',
      ],
    ]),
    ...group('153204', '件', [
      [
        '间',
        '间',
        '这 家 酒店 有 三 十 ___ 房间。',
        'This hotel has thirty rooms.',
        'Use 间 between a number and 房间 to count rooms.',
      ],
      [
        '但',
        '但',
        '我 想 去 旅游，___ 这 周 没有 时间。',
        'I want to travel, but I have no time this week.',
        'The second clause gives a reason the plan cannot go ahead. 但 signals this contrast.',
      ],
      [
        '里面',
        '里面',
        '我 的 包 很 大，___ 有 十 本 书。',
        'My bag is big. It has ten books inside.',
        '里面 refers back to the inside of the bag in the first clause.',
      ],
      [
        '快',
        '快',
        '坐 地铁 比 走路 ___ 多 了。',
        'Taking the subway is much faster than walking.',
        'In a comparison with 比, 快多了 means much faster.',
      ],
      [
        '进',
        '进',
        '请 洗 完 手 再 ___ 房间。',
        'Please wash your hands before entering the room.',
        'The word before 房间 needs to describe entering a place. 进 means to go in.',
      ],
    ]),
    ...group('302514', '他 是 大学生。', [
      [
        '我 走路 去。',
        '走',
        '你 每 天 怎么 去 上班？',
        'How do you get to work each day?',
        '怎么 asks about the way someone travels. 走路 means on foot.',
      ],
      [
        '往 左 走 就 到 了。',
        '左',
        '请问，从 这儿 到 车站 怎么 走？',
        'Excuse me, which way is it to the station from here?',
        '往左走 tells the traveler to head left. 就到了 means they will be there shortly.',
      ],
      [
        '右 手 有点儿 疼。',
        '右',
        '你 的 手 怎么 了？',
        'What happened to your hand?',
        'The reply identifies which hand hurts. 右 means right.',
      ],
      [
        '好，我 现在 就 上去。',
        '上去',
        '我 在 三 楼 等 你，快 上来 吧！',
        'I am waiting on the third floor. Come upstairs soon!',
        'The person downstairs says 上去 because they are going up toward the other speaker.',
      ],
      [
        '明天 下午。',
        '出',
        '你 什么 时候 出 机场？',
        'When are you leaving the airport?',
        '什么时候 asks for a time. 明天下午 means tomorrow afternoon.',
      ],
    ]),
    ...group('451032', '我 买 了 两 件。', [
      [
        '很 不错，我 还 想 再 去。',
        '不错',
        '你 觉得 那 家 饭馆 怎么样？',
        'What do you think of that restaurant?',
        '不错 gives a positive opinion. Wanting to go back supports it.',
      ],
      [
        '要 一2 个0 小时。',
        '路上',
        '从 学校 到 那 家 酒店，路上 要 多 长 时间？',
        'How long is the journey from school to that hotel?',
        '多长时间 asks about duration. 一个小时 means one hour.',
      ],
      [
        '在 你 的 床 上0。',
        '床',
        '我 的 新 衣服 在 哪儿？',
        'Where are my new clothes?',
        '床上 identifies a location, on the bed.',
      ],
      [
        '是 我 女儿 的。',
        '书包',
        '这个 绿色 的 书包 是 谁 的？',
        'Whose green schoolbag is this?',
        '谁的 asks who owns the bag. 女儿的 means it belongs to the daughter.',
      ],
      [
        '因为 我 的 车 坏 了。',
        '为什么',
        '你 今天 为什么 没有 开车？',
        'Why didn’t you drive today?',
        'The reply gives a reason introduced by 因为. The car broke down.',
      ],
    ]),
    detail(
      '过',
      '去年 我 在 中国 过 生日。今年 我 想 回 家，和 爸爸 妈妈 一起 过 生日。/今年 我 想 和 谁 一起 过 生日？',
      'Last year I celebrated my birthday in China. This year I want to go home and celebrate it with my parents. / Who do I want to spend my birthday with this year?',
      ['朋友', '爸爸 妈妈', '同学'],
      '爸爸妈妈',
      '过生日 means to celebrate a birthday. 今年 directs you to the second sentence.',
    ),
    detail(
      '画',
      '姐姐 喜欢 画 画。昨天 她 画 了 一4 只 猫，今天 她 画 了 两 条 鱼。/姐姐 昨天 画 了 什么？',
      'My older sister likes drawing. Yesterday she drew a cat. Today she drew two fish. / What did she draw yesterday?',
      ['两 条 鱼', '一4 只 狗', '一4 只 猫'],
      '一只猫',
      'Match 昨天 with the first drawing. The two fish were drawn today.',
    ),
    detail(
      '万',
      '我们 的 学校 有 一2 万 名 学生。有 一4 千 名 学生 住 在 学校 里0。/我们 学校 有 多少 名 学生？',
      'There are ten thousand students at our school. One thousand of them live on campus. / How many students are there at the school?',
      ['一2 万 名', '一4 千 名', '一4 百 名'],
      '一万名',
      'The question asks for the total number of students. 万 means ten thousand.',
    ),
    detail(
      '药店',
      '爸爸 要 去 药店 买 药。药店 离 家 很 近，他 没有 开车，走路 去 了。/爸爸 怎么 去 的 药店？',
      'Dad needed to get medicine. The pharmacy is close to home, so he walked there instead of driving. / How did Dad get to the pharmacy?',
      ['坐 地铁', '走路', '开车'],
      '走路',
      '没有开车 rules out driving. 走路 tells us that Dad went on foot.',
    ),
    detail(
      '门口',
      '我们 说 好 在 电影院 门口 见。我 到 了，朋友 还 在 家 里0，电影 已经 开始 了。/电影 开始 的 时候，朋友 在 哪儿？',
      'We agreed to meet outside the cinema. I arrived, but my friend was still at home and the film had already begun. / Where was my friend when the film started?',
      ['家 里0', '电影院 门口', '电影院 里面'],
      '家里',
      '门口 was the meeting place. The friend was still at home when the film began.',
    ),
  ],
  [
    ...group('314025', 'eggs2', [
      [
        'noodles',
        '点~336',
        '中午 我 和 妹妹 都 点 了 面条儿。',
        'My younger sister and I both ordered noodles for lunch.',
        '点 here means to order food. Both people are having noodles.',
      ],
      [
        'eggs3',
        '鸟',
        '我 画 了 一4 只 小 鸟，还 画 了 三 个0 鸡蛋。',
        'I drew a little bird and also three eggs.',
        'The number 三 describes the eggs. Choose the picture showing three eggs.',
      ],
      [
        'apples2',
        '花~358',
        '桌子 上0 有 红色 的 花 和 两 个0 苹果。',
        'There are red flowers and two apples on the table.',
        '花 means flowers here. The picture shows the two pieces of fruit beside them.',
      ],
      [
        'milk',
        '运动',
        '运动 后，弟弟 喜欢 喝 牛奶。',
        'My younger brother likes drinking milk after exercising.',
        '运动后 tells us when. The drink is 牛奶.',
      ],
      [
        'rice',
        '鱼',
        '有 鱼 的 时候，我 能 吃 很 多 米饭。',
        'When there is fish, I can eat a lot of rice.',
        '鱼 is the dish that goes with the food in the picture. 米饭 means cooked rice.',
      ],
    ]),
    ...group('254103', '位', [
      [
        '地',
        '地',
        '孩子 们 高兴 ___ 唱 着 歌。',
        'The children are singing happily.',
        '地 connects 高兴 to 唱歌 and tells us how the children are singing.',
      ],
      [
        '裤子',
        '裤子',
        '这 条 黑色 的 ___ 太 长 了。',
        'These black trousers are too long.',
        '条 is used for long items such as trousers. The color and length describe the garment.',
      ],
      [
        '动',
        '动',
        '请 坐 好，别 ___，我 给 你 画 画。',
        'Please sit still while I draw you.',
        '别动 is a request to keep still. Moving would make the drawing difficult.',
      ],
      [
        '意思',
        '意思',
        '这个 词 是 什么 ___？',
        'What does this word mean?',
        '什么 after 是 and before 意思 forms a question about meaning.',
      ],
      [
        '游',
        '游',
        '在 水 里0，这 条 鱼 ___ 得 真 快！',
        'This fish swims so fast in the water!',
        '游 is the verb for swimming. 得真快 describes the speed.',
      ],
    ]),
    ...group('043512', '七 点 起床。', [
      [
        '我 也 喜欢 那样 的。',
        '那样',
        '我 喜欢 那样 的 书包，你 呢？',
        'I like schoolbags like that. How about you?',
        '那样的 takes the place of the kind of schoolbag they are discussing.',
      ],
      [
        '在 椅子 下面。',
        '球',
        '你 看见 我 的 球 了 吗？',
        'Have you seen my ball?',
        'The answer tells the speaker where to look for the ball, under the chair.',
      ],
      [
        '好，给 你。',
        '笔',
        '请 给 我 一些 本子 和 笔。',
        'Please give me some notebooks and pens.',
        '给你 is what someone says while handing over the requested things.',
      ],
      [
        '三 名 男孩儿。',
        '男孩儿',
        '你们 班 有 几 名 男孩儿？',
        'How many boys are in your class?',
        '几名 calls for a number of people. The response counts three boys.',
      ],
      [
        '是 我 爷爷 教 的。',
        '教',
        '谁 教 你 画 画 的？',
        'Who taught you to draw?',
        'The 是…的 pattern singles out 爷爷 as the person who taught the speaker.',
      ],
    ]),
    ...group('125340', '我 爸爸 是 医生。', [
      [
        '因为 今天 是 她 的 生日。',
        '笑',
        '妹妹 为什么 笑 得 这么 高兴？',
        'Why is my little sister smiling so happily?',
        'The reply introduced by 因为 explains the smile. Today is her birthday.',
      ],
      [
        '比 我 高 一点儿。',
        '个子',
        '你 哥哥 的 个子 比 你 高 吗？',
        'Is your older brother taller than you?',
        'The comparison 比我高 answers the height question. 一点儿 means a little.',
      ],
      [
        '星期天 上午。',
        '踢',
        '你们 什么 时候 去 踢 足球？',
        'When are you going to play soccer?',
        'The question asks for a time. 星期天上午 specifies Sunday morning.',
      ],
      [
        '我 要 绿茶。',
        '咖啡',
        '您 想 喝 咖啡 还是 绿茶？',
        'Would you like coffee or green tea?',
        '还是 offers two choices. The reply chooses the second drink.',
      ],
      [
        '已经 洗 了。',
        '手',
        '吃 饭 前，你 洗 手 了 吗？',
        'Did you wash your hands before eating?',
        '已经洗了 confirms that the action has already been completed.',
      ],
    ]),
    detail(
      '起来',
      '早上 六 点，我 就 听见 弟弟 唱 歌 了。我 七 点 起来。/我 几 点 起来 的？',
      'At six in the morning I could already hear my brother singing. I got up at seven. / When did I get up?',
      ['六 点', '七 点', '八 点'],
      '七点',
      'The speaker heard singing at six. The speaker gets up an hour later at seven.',
    ),
    detail(
      '肉',
      '今天 的 午饭 有 饺子 和 包子。饺子 里面 是 菜，包子 里面 是 肉。/什么 里面 有 肉？',
      'We have dumplings and steamed buns for lunch. The dumplings have vegetables inside and the buns have meat. / Which food contains meat?',
      ['包子', '米饭', '饺子'],
      '包子',
      'The second filling, 肉, goes with 包子. The dumplings have vegetables.',
    ),
    detail(
      '前面',
      '我 家 前面 是 学校，后面 是 一4 家 医院。爸爸 在 那 家 医院 工作。/医院 在 我 家 的 哪儿？',
      'There is a school in front of my home and a hospital behind it. Dad works at that hospital. / Where is the hospital in relation to my home?',
      ['前面', '里面', '后面'],
      '后面',
      '前面 gives the location of the school. The hospital is behind the home.',
    ),
    detail(
      '自己',
      '我 会 做饭。我 妹妹 不2 会 做饭，但是 她 会 自己 洗 衣服。/妹妹 会 自己 做 什么？',
      'I can cook. My younger sister cannot cook, but she does her own laundry. / What can my sister do by herself?',
      ['买 衣服', '洗 衣服', '做饭'],
      '洗衣服',
      'The question asks about the younger sister. 自己洗衣服 means doing her own laundry.',
    ),
    detail(
      '有时',
      '我 经常 和 同学 一起 打 篮球。有时 下雨，我们 就 在 家 看 电视。/下雨 的 时候，我们 做 什么？',
      'I often play basketball with classmates. Sometimes it rains, so we stay home and watch TV. / What do we do when it rains?',
      ['打 篮球', '去 上学', '看 电视'],
      '看电视',
      '有时 introduces the occasional rainy day. On those days, watching TV replaces basketball.',
    ),
  ],
  [
    ...group('531204', 'books3', [
      [
        'school',
        '开学',
        '九 月 一 号 开学，学生 们 都 回 学校 了。',
        'Classes start on September 1 and the students have all returned to school.',
        '开学 marks the start of term. The students are back at school.',
      ],
      [
        'computer',
        '网上',
        '老师 在 电脑 上0 给 我们 看 了 一些 网上 的 画。',
        'Our teacher showed us some pictures from the internet on a computer.',
        '网上 is where the pictures came from. 电脑 is the device used to show them.',
      ],
      [
        'books2',
        '拿',
        '请 帮 我 拿 两 本 汉语 书。',
        'Please help me carry two Chinese books.',
        '两本 tells us to look for a pair of books. 拿 means to pick up or carry.',
      ],
      [
        'chair',
        '教室',
        '这 是 我们 教室 里0 的 椅子。',
        'This is a chair from our classroom.',
        '教室里的 tells us where the chair belongs. Look for the seat.',
      ],
      [
        'clock830',
        '考试',
        '明天 上午 的 汉语 考试 是 八 点 半。',
        'Tomorrow morning’s Chinese exam is at half past eight.',
        '半 means half an hour. Look for the long hand at six and the short hand between eight and nine.',
      ],
    ]),
    ...group('204531', '远', [
      [
        '懂',
        '懂',
        '老师 说 得 太 快，我 听 不 ___。',
        'My teacher speaks too quickly for me to understand.',
        '听不懂 means being able to hear the words but unable to understand them.',
      ],
      [
        '错',
        '错',
        '对不起，我 写 ___ 了 你 的 名字。',
        'Sorry, I wrote your name incorrectly.',
        'The apology signals a mistake. 写错了 says the result of writing was incorrect.',
      ],
      [
        '比',
        '比',
        '姐姐 ___ 我 大 两 岁。',
        'My older sister is two years older than I am.',
        '比 introduces the person used for comparison. 两岁 gives the age difference.',
      ],
      [
        '次',
        '次',
        '这个 字 我 已经 写 了 十 ___ 了。',
        'I have written this character ten times already.',
        '次 counts repetitions of an action, in this case writing a character.',
      ],
      [
        '位',
        '位',
        '请问，哪 ___ 是 你们 的 汉语 老师？',
        'Excuse me, which person is your Chinese teacher?',
        '位 is a polite measure word for people. 哪位 asks which person.',
      ],
    ]),
    ...group('152403', '我 从小 就 喜欢 唱 歌。', [
      [
        '我 姓 高姓。',
        '姓',
        '老师，您 姓 什么？',
        'Teacher, what’s your family name?',
        '姓 asks specifically for the family name. 高 is the surname in the reply.',
      ],
      [
        '是 的，我们 都 在 二 班。',
        '班',
        '你们 在 一2 个0 班 吗？',
        'Are you in the same class?',
        '都在二班 confirms that both students belong to Class Two.',
      ],
      [
        '可以，请 坐。',
        '旁边',
        '我 可以 坐 在 你 旁边 吗？',
        'May I sit next to you?',
        '请坐 invites the person to sit down and grants the request.',
      ],
      [
        '好，我 说 慢 一点儿。',
        '慢',
        '我 没有 听 懂，请 再 说 一2 次。',
        'I didn’t understand. Please say it again.',
        'The speaker offers to slow down so the listener can understand the next time.',
      ],
      [
        '有 三 十 个0。',
        '词',
        '今天 要 学 的 新 词 有 多少 个0？',
        'How many new words are we supposed to learn today?',
        '多少个 asks for a count. The reply gives thirty.',
      ],
    ]),
    ...group('324150', '我们 坐 公交车 来 的。', [
      [
        '第 五 题。',
        '题',
        '你 哪 一4 题 不2 会 做？',
        'Which question are you unable to answer?',
        '第 marks an ordinal number. 第五题 identifies question five.',
      ],
      [
        '男 老师 教 写 汉字，女 老师 教 说 汉语。',
        '还是',
        '教 你 写 汉字 的 是 男 老师 还是 女 老师？',
        'Is the teacher who teaches you to write Chinese characters a man or a woman?',
        'The reply assigns writing to the male teacher and speaking to the female teacher.',
      ],
      [
        '我 想 看 一会儿 书。',
        '一会儿',
        '我 要 去 跑步，你 想 做 什么？',
        'I’m going for a run. What would you like to do?',
        '看一会儿书 gives the other person’s plan, to read for a little while.',
      ],
      [
        '我 在 二 楼，你 上来 吧。',
        '上来',
        '你 在 几 楼 等 我？',
        'Which floor are you waiting on?',
        'The direction 上来 means to come up. The reply points to the second floor.',
      ],
      [
        '那 是 我 的，同学 送 的。',
        '本子',
        '这个 红色 的 本子 是 谁 的？',
        'Who owns this red notebook?',
        '我的 identifies the owner. 同学送的 tells us who gave the notebook as a gift.',
      ],
    ]),
    detail(
      '开始',
      '我们 八 点 开始 上课，上 五 十 分钟，休息 十 分钟，再 上 汉语 课。/汉语 课 几 点 开始？',
      'Class starts at eight. We study for fifty minutes and take a ten-minute break before Chinese class. / When does Chinese class start?',
      ['八 点', '八 点 五 十 分', '九 点'],
      '九点',
      'The first class and the break add up to sixty minutes, so the next class starts at nine.',
    ),
    detail(
      '高中',
      '哥哥 上 高中 的 时候，我 还 在 上 小学。现在 我 上 高中 了，哥哥 已经 工作 了。/现在 谁 在 上 高中？',
      'When my older brother was in high school, I was still in primary school. I’m in high school now and my brother already has a job. / Who is in high school now?',
      ['我', '哥哥', '我 和 哥哥'],
      '我',
      'The question uses 现在. The brother has moved on from high school to work.',
    ),
    detail(
      '介绍',
      '昨天 老师 给 我 介绍 了 一4 名 新 同学。她 是 外国 人，汉语 说 得 很 好。/谁 给 我 介绍 了 新 同学？',
      'Yesterday my teacher introduced me to a new classmate. She is from another country and speaks Chinese well. / Who introduced me to the new classmate?',
      ['朋友', '老师', '姐姐'],
      '老师',
      'In 老师给我介绍, the teacher is doing the introducing and 我 is the person meeting the classmate.',
    ),
    detail(
      '爱好',
      '我 的 爱好 是 看 书 和 画 画。弟弟 也 爱 画 画，但是 他 不2 爱 看 书。/我 和 弟弟 都 喜欢 做 什么？',
      'My hobbies are reading and drawing. My younger brother also loves drawing, but he doesn’t like reading. / What do we both enjoy doing?',
      ['看 书', '唱 歌', '画 画'],
      '画画',
      '都 asks for the shared hobby. 弟弟也爱画画 says the younger brother enjoys drawing too.',
    ),
    detail(
      '完',
      '我 今天 要 写 二 十 个0 汉字。上午 写 完 了 十 二 个0，下午 还 要 写 一些。/下午 还 要 写 几 个0 字？',
      'I have twenty Chinese characters to write today. I finished twelve this morning and still have some left for the afternoon. / How many characters do I still have to write?',
      ['八 个0', '十 二 个0', '二 十 个0'],
      '八个',
      '写完了 gives the number already finished. Eight of the twenty characters remain.',
    ),
  ],
  [
    ...group('215340', 'home', [
      [
        'snow',
        '外面',
        '外面 在 下 雪，妹妹 高兴 地 笑 了。',
        'It’s snowing outside and my younger sister smiled happily.',
        '外面 tells us where to look. 雪 identifies snow as the weather outside.',
      ],
      [
        'rain',
        '出门',
        '我 早上 出门 的 时候，天 就 开始 下雨 了。',
        'Just as I went out this morning, it started to rain.',
        '早上出门 sets the time. 下雨 tells us what happened then.',
      ],
      [
        'sun',
        '晴',
        '今天 是 晴 天，不 冷 也 不2 热。',
        'It’s sunny today, neither cold nor hot.',
        '晴 describes a clear day. The rest of the sentence gives the temperature.',
      ],
      [
        'tv',
        '打开',
        '爷爷 打开 电视，看 足球。',
        'Grandpa turned on the TV to watch soccer.',
        '打开 means to turn on a device in this sentence. The device is a television.',
      ],
      [
        'cat',
        '眼睛',
        '这 只 猫 的 眼睛 真 漂亮。',
        'This cat has such beautiful eyes.',
        '眼睛 means eyes. The animal being described is the cat.',
      ],
    ]),
    ...group('320415', '让', [
      [
        '虽然',
        '虽然',
        '___ 今天 下雨，但是 我们 还是 去 了 书店。',
        'Although it rained today, we still went to the bookshop.',
        '虽然 introduces the condition. 但是 signals an outcome that might be unexpected.',
      ],
      [
        '着',
        '着',
        '奶奶 在 椅子 上0 坐 ___ 呢。',
        'Grandma is sitting on a chair.',
        '着 after 坐 indicates that Grandma remains in a seated position.',
      ],
      [
        '舒服',
        '舒服',
        '我 有点儿 不 ___，想 去 医院 看病。',
        'I feel a little unwell and want to see a doctor.',
        '不舒服 describes feeling unwell. Wanting to see a doctor confirms it.',
      ],
      [
        '等',
        '等',
        '车 还 没有 来，我们 再 ___ 五 分钟 吧。',
        'The bus isn’t here yet. Let’s wait another five minutes.',
        '再 with 五分钟 means another five minutes. The action is waiting for the bus.',
      ],
      [
        '别',
        '别',
        '你 的 病 还 没有 好，今天 ___ 去 跑步 了。',
        'You haven’t recovered yet. Don’t go running today.',
        '别 followed by an action tells someone to avoid doing it. The reason is their illness.',
      ],
    ]),
    ...group('405231', '今天 是 十 二 号。', [
      [
        '谢谢，花 真 漂亮！',
        '快乐',
        '姐姐，生日 快乐！',
        'Happy birthday to you, big sister!',
        'A birthday wish calls for thanks. The speaker thanks the person for the flowers.',
      ],
      [
        '她 去 买 菜 了。',
        '奶奶',
        '奶奶 不2 在 家，她 去 做 什么 了？',
        'Grandma isn’t home. What did she go out to do?',
        'The question asks about an activity. 买菜 means to shop for groceries.',
      ],
      [
        '两 点 半 就 回来 了。',
        '回来',
        '爸爸 下午 几 点 回来 的？',
        'What time did Dad get back this afternoon?',
        'The answer uses 两点半 to place his return at half past two.',
      ],
      [
        '现在 好 多 了。',
        '身体',
        '爷爷 上 周 生病 了，现在 身体 怎么样？',
        'Grandpa was ill last week. How is his health now?',
        '好多了 expresses improvement, so the answer tells us he feels much better.',
      ],
      [
        '我 来 帮 你 拿 吧。',
        '帮',
        '这个 包 太 大 了，我 一2 个0 人 拿 不 动。',
        'This bag is too big for me to carry alone.',
        '我来帮你 is an offer of help. The speaker is offering to carry the bag.',
      ],
    ]),
    ...group('154302', '那 条 裤子 一4 百 元。', [
      [
        '在 门口 左边。',
        '左边',
        '请问，洗手间 在 哪里？',
        'Excuse me, where is the restroom?',
        '左边 is a location. The restroom is to the left of the entrance.',
      ],
      [
        '我 想 吃 面条儿。',
        '面',
        '晚饭 想 吃 米饭 还是 面？',
        'Would you like rice or noodles for dinner?',
        '面 is short for 面条儿 here. The speaker chooses noodles.',
      ],
      [
        '三 岁 的 时候。',
        '从小',
        '你 从小 就 会 游泳 吗？几 岁 学 的？',
        'Have you been able to swim since you were little? How old were you when you learned?',
        '几岁 asks someone’s age. 三岁的时候 places the first swimming lessons at age three.',
      ],
      [
        '因为 今天 跑 得 太 快 了。',
        '累',
        '你 今天 怎么 这么 累？',
        'Why are you so tired today?',
        '因为 introduces the reason for being tired. The speaker ran too fast.',
      ],
      [
        '好 啊，我们 一起 去 吧！',
        '一起',
        '明天 我 想 去 看 爷爷，你 也 去 吗？',
        'I want to visit Grandpa tomorrow. Are you coming too?',
        'The speaker accepts the invitation and suggests going together.',
      ],
    ]),
    detail(
      '阴',
      '昨天 是 阴 天，没有 下雨。今天 早上 也 是 阴 天，下午 开始 下雨 了。/什么 时候 开始 下雨 的？',
      'Yesterday it was cloudy without rain. It was cloudy again this morning, and the rain started this afternoon. / When did the rain start?',
      ['昨天 下午', '今天 早上', '今天 下午'],
      '今天下午',
      '阴 describes cloudy skies. The first mention of actual rain is this afternoon.',
    ),
    detail(
      '小时候',
      '小时候，我 和 奶奶 住 在 一起。上 小学 后，我 回 到 爸爸 妈妈 那儿。/上 小学 前，我 和 谁 一起 住？',
      'When I was little, I lived with Grandma. After starting primary school I moved back in with my parents. / Who did I live with before primary school?',
      ['爸爸 妈妈', '奶奶', '爷爷'],
      '奶奶',
      '上小学前 refers to the earlier period described by 小时候. Grandma was there then.',
    ),
    detail(
      '每',
      '我 每 天 早上 跑步 半 个0 小时。哥哥 每 天 晚上 跑步 四 十 分钟。/谁 每 天 跑步 的 时间 长 一点儿？',
      'I run for half an hour every morning. My older brother runs for forty minutes every evening. / Who runs a little longer each day?',
      ['哥哥', '我', '弟弟'],
      '哥哥',
      '半个小时 is thirty minutes. The older brother runs ten minutes longer each day.',
    ),
    detail(
      '生日',
      '明天 是 妈妈 的 生日。我 给 她 买 了 衣服，弟弟 给 她 画 了 一4 只 小 狗。/弟弟 准备 了 什么？',
      'It’s Mom’s birthday tomorrow. I bought her some clothes and my younger brother drew a puppy for her. / What did my brother prepare?',
      ['花', '衣服', '画'],
      '画',
      'The younger brother drew a puppy. 画 is the verb to draw and also the noun for a drawing.',
    ),
    detail(
      '跳舞',
      '奶奶 星期 一 和 星期 三 去 跳舞，星期 五 去 学 唱 歌。爷爷 星期 五 和 她 一起 去。/爷爷 和 奶奶 一起 去 学 什么？',
      'Grandma goes dancing on Mondays and Wednesdays and takes singing lessons on Fridays. Grandpa joins her on Fridays. / What do they learn together?',
      ['跳舞', '唱 歌', '画 画'],
      '唱歌',
      'Match Grandpa’s visit on Friday to Grandma’s Friday activity, singing.',
    ),
  ],
  [
    ...group('024513', 'plane', [
      [
        'train',
        '车站',
        '我们 到 车站 的 时候，火车 已经 开 了。',
        'The train had already left when we got to the station.',
        '车站 gives the setting. 火车 tells us which vehicle left before the travelers arrived.',
      ],
      [
        'shop',
        '近',
        '这 家 商店 离 酒店 很 近，走路 就 能 到。',
        'This shop is so close to the hotel that we can walk there.',
        'The place marked by 这家 is a shop. The hotel is the point of reference.',
      ],
      [
        'phone',
        '坏',
        '出国 前，我 的 手机 坏 了。',
        'My mobile phone broke before I went abroad.',
        '出国前 tells us when the problem occurred. The broken item is a mobile phone.',
      ],
      [
        'shirt',
        '颜色',
        '我 喜欢 这 件 衣服 的 颜色。',
        'I like the color of this item of clothing.',
        '件 is a measure word for clothing. The speaker likes the color of the garment.',
      ],
      [
        'cups3',
        '送',
        '我 买 了 三 个0 杯子，想 送 给 朋友。',
        'I bought three cups to give to my friends.',
        '三 gives the number of cups. 送给朋友 describes the plan to give them as gifts.',
      ],
    ]),
    ...group('501342', '疼', [
      [
        '离',
        '离',
        '请问，机场 ___ 这儿 有 多 远？',
        'Excuse me, how far is the airport from here?',
        '离 links the destination and the starting point in a question about distance.',
      ],
      [
        '花',
        '花',
        '这 次 旅游 我 ___ 了 两 千 元。',
        'I spent two thousand yuan on this trip.',
        '花 with an amount of money means to spend. 元 makes the amount a price.',
      ],
      [
        '往',
        '往',
        '出 了 车站，请 ___ 右 走。',
        'When you leave the station, please go right.',
        '往 comes before a direction. 往右 means toward the right.',
      ],
      [
        '忘',
        '忘',
        '明天 要 坐 飞机，别 ___ 了 拿 机票。',
        'We’re flying tomorrow. Don’t forget to take the plane tickets.',
        '别忘了 is a reminder to remember something important, here the tickets.',
      ],
      [
        '最',
        '最',
        '这 三 家 酒店 里0，哪 家 ___ 便宜？',
        'Of these three hotels, which is the cheapest?',
        '最 marks the highest degree of a quality. 最便宜 asks for the lowest price.',
      ],
    ]),
    ...group('241503', '我 的 眼睛 不 疼 了。', [
      [
        '去 过0，我 去年 就 去 过0。',
        '过~351',
        '你 去 过0 中国 吗？',
        'Have you ever been to China?',
        'The neutral particle 过 marks past experience. The speaker confirms a visit last year.',
      ],
      [
        '我 和 妻子 一起 去。',
        '妻子',
        '这 次 你 和 谁 一起 去 旅游？',
        'Who is coming on this trip with you?',
        '和谁 asks for a travel companion. 妻子 means wife.',
      ],
      [
        '我 想 打车，地铁 站 太 远 了。',
        '打车',
        '从 这儿 到 机场，你 想 怎么 去？',
        'How would you like to get to the airport from here?',
        '打车 means taking a taxi. The speaker explains why the subway is inconvenient.',
      ],
      [
        '明年 三 月。',
        '出国',
        '你 准备 什么 时候 出国 读书？',
        'When are you planning to go abroad to study?',
        '明年三月 gives a date for the plan. It means March of next year.',
      ],
      [
        '两 个0 人，我 和 我 妻子。',
        '票',
        '您 要 给 几 个0 人 买 票？',
        'How many people are you buying tickets for?',
        '几个人 asks for a count of people. The speaker is buying tickets for two.',
      ],
    ]),
    ...group('315042', '我 在 洗 衣服。', [
      [
        '我 想 要 红茶。',
        '红茶',
        '飞机 上0 有 水 和 红茶，您 喝 什么？',
        'There is water and black tea on the plane. What would you like to drink?',
        '红茶 is the second drink offered. It means black tea in English.',
      ],
      [
        '有点儿 贵，能 便宜 一点儿 吗？',
        '手表',
        '您 觉得 这 块 手表 贵 吗？',
        'Do you think this watch is expensive?',
        '有点儿贵 expresses concern about the price. The shopper asks for a discount.',
      ],
      [
        '请 再 等 我 十 分钟。',
        '准备',
        '你 准备 好 了 吗？我们 可以 走 了 吗？',
        'Are you ready? Can we leave now?',
        'The request to wait ten more minutes tells us the speaker needs more time.',
      ],
      [
        '九 点 就 开 门 了。',
        '商场',
        '这 家 商场 上午 几 点 开 门？',
        'What time does this mall open in the morning?',
        '九点 is a time of day and answers the question about opening hours.',
      ],
      [
        '对，就 在 饭馆 的 右边。',
        '右边',
        '这儿 的 书店 在 饭馆 旁边 吗？',
        'Is the bookshop here next to the restaurant?',
        '对 confirms the location. 右边 specifies the side of the restaurant.',
      ],
    ]),
    detail(
      '机票',
      '昨天 我 在 网上 看 机票，上午 是 六 百 元，下午 是 五 百 元。我 下午 买 了 机票。/我 花 了 多少 钱？',
      'I checked airfares online yesterday. The ticket was 600 yuan in the morning and 500 in the afternoon. I bought it in the afternoon. / How much did I spend?',
      ['五 百 元', '六 百 元', '一4 百 元'],
      '五百元',
      'The time of purchase is 下午. That ticket cost five hundred yuan.',
    ),
    detail(
      '地铁',
      '从 我 家 到 机场，坐 公交车 要 一2 个0 小时，坐 地铁 要 四 十 分钟。/坐 地铁 比 坐 公交车 快 多少 分钟？',
      'The airport is an hour from home by bus and forty minutes by subway. / How many minutes faster is the subway than the bus?',
      ['四 十 分钟', '六 十 分钟', '二 十 分钟'],
      '二十分钟',
      'One hour is sixty minutes. The subway takes forty, a difference of twenty minutes.',
    ),
    detail(
      '回去',
      '妈妈 在 家，给 我 打电话，问 我 几 点 回去。我 说 五 点 下班，六 点 到 家。/我 几 点 到 家？',
      'Mom called from home to ask when I would get back. I said I would get off work at five and be home at six. / When will I get home?',
      ['五 点', '六 点', '七 点'],
      '六点',
      '五点 is the end of work. 六点到家 gives the arrival time.',
    ),
    detail(
      '过年',
      '去年 过年 的 时候，我 去 了 爷爷 家。今年 爷爷 要 来 我 家，明年 我们 想 一起 去 中国。/今年 我们 在 哪儿 过年？',
      'Last New Year I went to Grandpa’s home. This year he is coming to my home, and next year we hope to go to China together. / Where are we spending New Year this year?',
      ['爷爷 家', '中国', '我 家'],
      '我家',
      '今年 sets the time. 爷爷要来我家 places this year’s celebration at the speaker’s home.',
    ),
    detail(
      '门票',
      '这儿 的 门票 三 十 元。今天 是 星期 三，学生 可以 少 给 一半 的 钱。/今天 学生 的 门票 多少 钱？',
      'Admission here is thirty yuan. Today is Wednesday, and students only pay half. / How much is a student ticket today?',
      ['十 五 元', '三 十 元', '六 十 元'],
      '十五元',
      '一半 means half. The student price is half of thirty yuan, or fifteen yuan.',
    ),
  ],
]
