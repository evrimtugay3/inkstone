// Original short conversations in the order of the 17 HSK 2 communication tasks.
// The reader splits tokens at spaces. Evidence indexes start at zero.
export const dialogues = [
  {
    id: 'hsk2-name',
    title: 'Two names on the class list',
    topic: 'Personal details',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'Two new classmates introduce themselves before their first lesson.',
    lines: [
      [
        '“ 你好 ， 我 叫 小 雨 。 你 呢 ？ ”',
        '“Nǐ hǎo, wǒ jiào Xiǎoyǔ. Nǐ ne?”',
        '“Hi, I’m Xiaoyu. And you?”',
      ],
      [
        '“ 我 叫 小 雪 ， 今年 十 九 岁 。 ”',
        '“Wǒ jiào Xiǎoxuě, jīnnián shíjiǔ suì.”',
        '“I’m Xiaoxue. I’m nineteen.”',
      ],
      [
        '“ 你 是 汉语 一 班 的 学生 吗 ？ ”',
        '“Nǐ shì Hànyǔ yī bān de xuéshēng ma?”',
        '“Are you in Chinese Class One?”',
      ],
      [
        '“ 是 啊 ！ 你 也 在 一 班 吗 ？ ”',
        '“Shì a! Nǐ yě zài yī bān ma?”',
        '“Yes! Are you in Class One too?”',
      ],
      [
        '“ 对 ， 我们 是 同学 了 ！ ”',
        '“Duì, wǒmen shì tóngxué le!”',
        '“Yes, we’re classmates now!”',
      ],
    ],
    questions: [
      { question: 'What is the first speaker’s name?', answer: '小雨', other: '小雪', evidence: 0 },
      { question: 'How old is Xiaoxue?', answer: '十九岁', other: '九岁', evidence: 1 },
      { question: 'Which class is Xiaoxue in?', answer: '一班', other: '二班', evidence: 3 },
    ],
  },
  {
    id: 'hsk2-birthday',
    title: 'An extra pair of hands',
    topic: 'Events',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A party guest makes an offer before the big day.',
    lines: [
      [
        '“ 星期 六 是 我 的 生日 ， 你 能 来 我 家 吗 ？ ”',
        '“Xīngqīliù shì wǒ de shēngrì, nǐ néng lái wǒ jiā ma?”',
        '“It’s my birthday on Saturday. Can you come over?”',
      ],
      [
        '“ 能 啊 ！ 几 点 开始 ？ ”',
        '“Néng a! Jǐ diǎn kāishǐ?”',
        '“Sure! What time does it start?”',
      ],
      [
        '“ 晚上 六 点 半 吃 饭 。 ”',
        '“Wǎnshang liù diǎn bàn chī fàn.”',
        '“We’ll have dinner at six thirty.”',
      ],
      [
        '“ 我 五 点 来 帮忙 吧 ！ ”',
        '“Wǒ wǔ diǎn lái bāngmáng ba!”',
        '“I’ll come at five to help!”',
      ],
      [
        '“ 太 好 了 ！ 我们 一起 做饭 吧 。 ”',
        '“Tài hǎo le! Wǒmen yìqǐ zuò fàn ba.”',
        '“Great! Let’s cook together.”',
      ],
    ],
    questions: [
      { question: 'Which day is the birthday?', answer: '星期六', other: '星期天', evidence: 0 },
      { question: 'When will everyone eat?', answer: '六点半', other: '五点', evidence: 2 },
      {
        question: 'What will the friends do together?',
        answer: '做饭',
        other: '买菜',
        evidence: 4,
      },
    ],
  },
  {
    id: 'hsk2-bag',
    title: 'A clue inside',
    topic: 'Objects',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'Two identical schoolbags are easier to tell apart once someone opens them.',
    lines: [
      ['“ 这 是 你 的 书包 吗 ？ ”', '“Zhè shì nǐ de shūbāo ma?”', '“Is this your schoolbag?”'],
      [
        '“ 我 的 是 绿色 的 。 这 两 个 都 是 绿色 的 啊 ！ ”',
        '“Wǒ de shì lǜsè de. Zhè liǎng ge dōu shì lǜsè de a!”',
        '“Mine is green. Oh, these are both green!”',
      ],
      [
        '“ 你 的 书包 里面 有 什么 ？ ”',
        '“Nǐ de shūbāo lǐmiàn yǒu shénme?”',
        '“What’s inside yours?”',
      ],
      ['“ 有 一 个 红色 的 本子 。 ”', '“Yǒu yí ge hóngsè de běnzi.”', '“There’s a red notebook.”'],
      [
        '“ 找 到 了 ， 你 的 在 左边 ！ ”',
        '“Zhǎodào le, nǐ de zài zuǒbian!”',
        '“Found it! Yours is on the left!”',
      ],
    ],
    questions: [
      { question: 'What color are the schoolbags?', answer: '绿色', other: '红色', evidence: 1 },
      {
        question: 'Which item helps identify the right bag?',
        answer: '本子',
        other: '手机',
        evidence: 3,
      },
      { question: 'Which side is the owner’s bag on?', answer: '左边', other: '右边', evidence: 4 },
    ],
  },
  {
    id: 'hsk2-sky',
    title: 'Waiting for blue skies',
    topic: 'Weather',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'Two friends check the forecast before making plans for a game.',
    lines: [
      [
        '“ 我们 明天 还 去 踢 足球 吗 ？ ”',
        '“Wǒmen míngtiān hái qù tī zúqiú ma?”',
        '“Are we still playing soccer tomorrow?”',
      ],
      [
        '“ 明天 上午 可能 下雨 。 ”',
        '“Míngtiān shàngwǔ kěnéng xià yǔ.”',
        '“It might rain tomorrow morning.”',
      ],
      ['“ 下午 呢 ？ ”', '“Xiàwǔ ne?”', '“What about the afternoon?”'],
      [
        '“ 下午 天 就 晴 了 。 三 点 见 吧 ！ ”',
        '“Xiàwǔ tiān jiù qíng le. Sān diǎn jiàn ba!”',
        '“It’ll clear up in the afternoon. Let’s meet at three!”',
      ],
    ],
    questions: [
      { question: 'Which sport do they want to play?', answer: '足球', other: '篮球', evidence: 0 },
      { question: 'When might it rain?', answer: '上午', other: '下午', evidence: 1 },
      { question: 'What time do they plan to meet?', answer: '三点', other: '四点', evidence: 3 },
    ],
  },
  {
    id: 'hsk2-hotel',
    title: 'A short walk with a bonus',
    topic: 'Places',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A traveler asks for directions and gets an idea for a second stop.',
    lines: [
      [
        '“ 请问 ， 这儿 有 酒店 吗 ？ ”',
        '“Qǐngwèn, zhèr yǒu jiǔdiàn ma?”',
        '“Excuse me, is there a hotel around here?”',
      ],
      [
        '“ 有 ， 车站 旁边 就 有 一 家 。 ”',
        '“Yǒu, chēzhàn pángbiān jiù yǒu yì jiā.”',
        '“Yes, there’s one right next to the station.”',
      ],
      [
        '“ 从 这儿 走路 去 要 多 长 时间 ？ ”',
        '“Cóng zhèr zǒulù qù yào duō cháng shíjiān?”',
        '“How long does it take to walk there from here?”',
      ],
      [
        '“ 十 分钟 。 酒店 门口 有 一 家 咖啡 店 。 ”',
        '“Shí fēnzhōng. Jiǔdiàn ménkǒu yǒu yì jiā kāfēidiàn.”',
        '“Ten minutes. There’s a café by the hotel entrance.”',
      ],
      [
        '“ 谢谢 ！ 我 正 想 喝 咖啡 呢 。 ”',
        '“Xièxie! Wǒ zhèng xiǎng hē kāfēi ne.”',
        '“Thanks! I was just thinking I’d like some coffee.”',
      ],
    ],
    questions: [
      {
        question: 'What place is the traveler looking for?',
        answer: '酒店',
        other: '饭馆',
        evidence: 0,
      },
      { question: 'What is next to the hotel?', answer: '车站', other: '机场', evidence: 1 },
      { question: 'How long is the walk?', answer: '十分钟', other: '十五分钟', evidence: 3 },
    ],
  },
  {
    id: 'hsk2-thanks',
    title: 'Just in time',
    topic: 'Social exchanges',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A late arrival finds a way to thank a friend.',
    lines: [
      ['“ 不好意思 ， 我 来 晚 了 。 ”', '“Bù hǎoyìsi, wǒ lái wǎn le.”', '“Sorry I’m late.”'],
      [
        '“ 没关系 ， 电影 还 没有 开始 。 ”',
        '“Méi guānxi, diànyǐng hái méiyǒu kāishǐ.”',
        '“It’s all right. The movie hasn’t started yet.”',
      ],
      [
        '“ 谢谢 你 帮 我 买 票 。 多少 钱 ？ ”',
        '“Xièxie nǐ bāng wǒ mǎi piào. Duōshao qián?”',
        '“Thanks for getting my ticket. How much was it?”',
      ],
      ['“ 三 十 元 。 ”', '“Sānshí yuán.”', '“Thirty yuan.”'],
      [
        '“ 那 我 请 你 喝 奶茶 吧 ！ ”',
        '“Nà wǒ qǐng nǐ hē nǎichá ba!”',
        '“Then let me treat you to some milk tea!”',
      ],
    ],
    questions: [
      {
        question: 'What are the friends about to watch?',
        answer: '电影',
        other: '电视',
        evidence: 1,
      },
      { question: 'How much was the ticket?', answer: '三十元', other: '十三元', evidence: 3 },
      {
        question: 'What drink does the late friend offer?',
        answer: '奶茶',
        other: '红茶',
        evidence: 4,
      },
    ],
  },
  {
    id: 'hsk2-order',
    title: 'Trying a new place',
    topic: 'Meals',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'Two friends settle on a lunch spot and discover they want different dishes.',
    lines: [
      [
        '“ 今天 中午 我们 去 哪儿 吃 饭 ？ ”',
        '“Jīntiān zhōngwǔ wǒmen qù nǎr chī fàn?”',
        '“Where should we have lunch today?”',
      ],
      [
        '“ 去 那 家 新 饭馆 吧 。 ”',
        '“Qù nà jiā xīn fànguǎn ba.”',
        '“Let’s try that new restaurant.”',
      ],
      [
        '“ 好 啊 ！ 你 想 吃 鱼 还是 鸡蛋 ？ ”',
        '“Hǎo a! Nǐ xiǎng chī yú háishi jīdàn?”',
        '“Sounds good! Would you like fish or eggs?”',
      ],
      [
        '“ 我 想 吃 鱼 和 米饭 。 你 呢 ？ ”',
        '“Wǒ xiǎng chī yú hé mǐfàn. Nǐ ne?”',
        '“I’d like fish and rice. How about you?”',
      ],
      ['“ 我 想 吃 面条儿 。 ”', '“Wǒ xiǎng chī miàntiáor.”', '“I’d like noodles.”'],
    ],
    questions: [
      { question: 'Where do they decide to eat?', answer: '新饭馆', other: '咖啡店', evidence: 1 },
      { question: 'What will go with the rice?', answer: '鱼', other: '鸡蛋', evidence: 3 },
      {
        question: 'What does the first speaker choose?',
        answer: '面条儿',
        other: '米饭',
        evidence: 4,
      },
    ],
  },
  {
    id: 'hsk2-airport',
    title: 'An early departure',
    topic: 'Transport',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A traveler with an early flight gets a suggestion for the journey.',
    lines: [
      [
        '“ 明天 你 几 点 的 飞机 ？ ”',
        '“Míngtiān nǐ jǐ diǎn de fēijī?”',
        '“What time is your flight tomorrow?”',
      ],
      [
        '“ 早上 八 点 。 我 六 点 就 要 出门 。 ”',
        '“Zǎoshang bā diǎn. Wǒ liù diǎn jiù yào chūmén.”',
        '“Eight in the morning. I have to leave home at six.”',
      ],
      [
        '“ 你 准备 怎么 去 机场 ？ ”',
        '“Nǐ zhǔnbèi zěnme qù jīchǎng?”',
        '“How are you planning to get to the airport?”',
      ],
      [
        '“ 我 想 打车 ， 你 觉得 呢 ？ ”',
        '“Wǒ xiǎng dǎchē, nǐ juéde ne?”',
        '“I’m thinking of taking a taxi. What do you think?”',
      ],
      [
        '“ 坐 地铁 吧 ， 二 十 分钟 就 到 。 ”',
        '“Zuò dìtiě ba, èrshí fēnzhōng jiù dào.”',
        '“Take the subway. You’ll be there in just twenty minutes.”',
      ],
    ],
    questions: [
      { question: 'What time is the flight?', answer: '八点', other: '六点', evidence: 1 },
      {
        question: 'How does the traveler initially plan to get there?',
        answer: '打车',
        other: '坐地铁',
        evidence: 3,
      },
      {
        question: 'How long should the subway ride take?',
        answer: '二十分钟',
        other: '三十分钟',
        evidence: 4,
      },
    ],
  },
  {
    id: 'hsk2-pants',
    title: 'The better buy',
    topic: 'Comparing goods',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A shopper weighs fit and price before making a choice.',
    lines: [
      [
        '“ 这 两 条 裤子 ， 你 觉得 哪 条 好看 ？ ”',
        '“Zhè liǎng tiáo kùzi, nǐ juéde nǎ tiáo hǎokàn?”',
        '“Which of these two pairs of pants looks better to you?”',
      ],
      [
        '“ 白色 的 漂亮 ， 但 有点儿 长 。 ”',
        '“Báisè de piàoliang, dàn yǒudiǎnr cháng.”',
        '“The white ones are pretty, but a little long.”',
      ],
      ['“ 那 条 黑色 的 呢 ？ ”', '“Nà tiáo hēisè de ne?”', '“What about that black pair?”'],
      [
        '“ 黑色 的 比 白色 的 便宜 二 十 元 。 ”',
        '“Hēisè de bǐ báisè de piányi èrshí yuán.”',
        '“The black ones are twenty yuan cheaper than the white ones.”',
      ],
      [
        '“ 好 ， 我 买 黑色 的 ！ ”',
        '“Hǎo, wǒ mǎi hēisè de!”',
        '“All right, I’ll get the black ones!”',
      ],
    ],
    questions: [
      {
        question: 'What is the problem with the white pair?',
        answer: '有点儿长',
        other: '有点儿贵',
        evidence: 1,
      },
      {
        question: 'How much cheaper is the black pair?',
        answer: '二十元',
        other: '三十元',
        evidence: 3,
      },
      {
        question: 'Which color does the shopper choose?',
        answer: '黑色',
        other: '白色',
        evidence: 4,
      },
    ],
  },
  {
    id: 'hsk2-visit',
    title: 'Something for a friend',
    topic: 'Visiting a patient',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A classmate plans a visit and asks what to bring.',
    lines: [
      ['“ 你 的 手 还 疼 吗 ？ ”', '“Nǐ de shǒu hái téng ma?”', '“Does your hand still hurt?”'],
      [
        '“ 好 多 了 。 医生 让 我 在 家 休息 两 天 。 ”',
        '“Hǎo duō le. Yīshēng ràng wǒ zài jiā xiūxi liǎng tiān.”',
        '“It’s much better. The doctor told me to rest at home for two days.”',
      ],
      [
        '“ 我 今天 下午 去 看 你 ， 你 想 吃 什么 ？ ”',
        '“Wǒ jīntiān xiàwǔ qù kàn nǐ, nǐ xiǎng chī shénme?”',
        '“I’ll come see you this afternoon. What would you like to eat?”',
      ],
      ['“ 我 想 吃 苹果 。 ”', '“Wǒ xiǎng chī píngguǒ.”', '“I’d like some apples.”'],
      [
        '“ 好 ， 我 下课 后 去 超市 买 。 ”',
        '“Hǎo, wǒ xiàkè hòu qù chāoshì mǎi.”',
        '“Sure, I’ll get some at the supermarket after class.”',
      ],
    ],
    questions: [
      {
        question: 'How long did the doctor recommend resting?',
        answer: '两天',
        other: '两周',
        evidence: 1,
      },
      {
        question: 'When is the visit planned for?',
        answer: '今天下午',
        other: '明天上午',
        evidence: 2,
      },
      { question: 'What will the classmate bring?', answer: '苹果', other: '牛奶', evidence: 3 },
    ],
  },
  {
    id: 'hsk2-swim',
    title: 'A first lesson',
    topic: 'Leisure',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'One friend’s regular hobby could become another’s new skill.',
    lines: [
      [
        '“ 星期天 你 想 去 游泳 吗 ？ ”',
        '“Xīngqītiān nǐ xiǎng qù yóuyǒng ma?”',
        '“Would you like to go swimming on Sunday?”',
      ],
      [
        '“ 想 去 。 你 经常 游泳 吗 ？ ”',
        '“Xiǎng qù. Nǐ jīngcháng yóuyǒng ma?”',
        '“I’d love to. Do you swim often?”',
      ],
      [
        '“ 我 每 周 游 两 次 ， 每 次 半 个 小时 。 ”',
        '“Wǒ měi zhōu yóu liǎng cì, měi cì bàn ge xiǎoshí.”',
        '“I swim twice a week, half an hour each time.”',
      ],
      [
        '“ 我 还 不 会 游 ， 你 能 教 我 吗 ？ ”',
        '“Wǒ hái bú huì yóu, nǐ néng jiāo wǒ ma?”',
        '“I can’t swim yet. Can you teach me?”',
      ],
      [
        '“ 可以 啊 ， 我们 一起 去 ！ ”',
        '“Kěyǐ a, wǒmen yìqǐ qù!”',
        '“Of course. Let’s go together!”',
      ],
    ],
    questions: [
      {
        question: 'Which day does the swimmer suggest?',
        answer: '星期天',
        other: '星期六',
        evidence: 0,
      },
      {
        question: 'How many times a week does the first speaker swim?',
        answer: '两次',
        other: '三次',
        evidence: 2,
      },
      {
        question: 'What does the beginner ask the swimmer to do?',
        answer: '教我',
        other: '等我',
        evidence: 3,
      },
    ],
  },
  {
    id: 'hsk2-breakfast',
    title: 'The early shift',
    topic: 'Family routine',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A family shares the work of getting breakfast ready.',
    lines: [
      [
        '“ 你们 家 谁 做 早饭 ？ ”',
        '“Nǐmen jiā shéi zuò zǎofàn?”',
        '“Who makes breakfast at your house?”',
      ],
      [
        '“ 爸爸 。 他 每 天 六 点 起床 。 ”',
        '“Bàba. Tā měitiān liù diǎn qǐchuáng.”',
        '“Dad. He gets up at six every day.”',
      ],
      [
        '“ 你 呢 ？ 你 几 点 起来 ？ ”',
        '“Nǐ ne? Nǐ jǐ diǎn qǐlái?”',
        '“And you? When do you get up?”',
      ],
      [
        '“ 我 六 点 半 起床 ， 帮 爸爸 洗 水果 。 ”',
        '“Wǒ liù diǎn bàn qǐchuáng, bāng bàba xǐ shuǐguǒ.”',
        '“I get up at six thirty and help Dad wash the fruit.”',
      ],
      [
        '“ 你们 一起 做 早饭 ， 真 好 ！ ”',
        '“Nǐmen yìqǐ zuò zǎofàn, zhēn hǎo!”',
        '“It’s lovely that you make breakfast together!”',
      ],
    ],
    questions: [
      { question: 'Who gets up at six?', answer: '爸爸', other: '妈妈', evidence: 1 },
      {
        question: 'What does the second speaker help wash?',
        answer: '水果',
        other: '杯子',
        evidence: 3,
      },
      {
        question: 'Which meal do they prepare together?',
        answer: '早饭',
        other: '午饭',
        evidence: 4,
      },
    ],
  },
  {
    id: 'hsk2-writing',
    title: 'A little every day',
    topic: 'Learning experiences',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'One student wants to know how a classmate developed such good handwriting.',
    lines: [
      [
        '“ 你 学 汉语 多 长 时间 了 ？ ”',
        '“Nǐ xué Hànyǔ duō cháng shíjiān le?”',
        '“How long have you been studying Chinese?”',
      ],
      [
        '“ 半 年 了 。 我 最 喜欢 写 汉字 。 ”',
        '“Bàn nián le. Wǒ zuì xǐhuan xiě Hànzì.”',
        '“Half a year. My favorite part is writing characters.”',
      ],
      ['“ 你 每 天 都 写 吗 ？ ”', '“Nǐ měitiān dōu xiě ma?”', '“Do you practice every day?”'],
      [
        '“ 是 啊 ， 我 每 天 写 十 个 字 。 ”',
        '“Shì a, wǒ měitiān xiě shí ge zì.”',
        '“Yes, I write ten characters a day.”',
      ],
      [
        '“ 你 写 得 真 漂亮 ！ ”',
        '“Nǐ xiě de zhēn piàoliang!”',
        '“Your handwriting is beautiful!”',
      ],
    ],
    questions: [
      {
        question: 'How long has the student been learning Chinese?',
        answer: '半年',
        other: '一年',
        evidence: 1,
      },
      {
        question: 'How many characters does the student write each day?',
        answer: '十个',
        other: '五个',
        evidence: 3,
      },
      {
        question: 'Which compliment does the classmate give?',
        answer: '写得真漂亮',
        other: '唱得真好听',
        evidence: 4,
      },
    ],
  },
  {
    id: 'hsk2-team',
    title: 'A game after class',
    topic: 'School and after-school plans',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'An exam gets in the way of a game, so two classmates adjust their schedule.',
    lines: [
      [
        '“ 我们 今天 下午 几 点 下课 ？ ”',
        '“Wǒmen jīntiān xiàwǔ jǐ diǎn xiàkè?”',
        '“What time does class finish this afternoon?”',
      ],
      [
        '“ 四 点 。 下课 后 你 来 打 篮球 吗 ？ ”',
        '“Sì diǎn. Xiàkè hòu nǐ lái dǎ lánqiú ma?”',
        '“Four. Are you coming to play basketball after class?”',
      ],
      [
        '“ 我 四 点 半 有 考试 。 五 点 可以 吗 ？ ”',
        '“Wǒ sì diǎn bàn yǒu kǎoshì. Wǔ diǎn kěyǐ ma?”',
        '“I have a test at four thirty. Would five work?”',
      ],
      [
        '“ 可以 ， 五 点 在 教室 门口 见 ！ ”',
        '“Kěyǐ, wǔ diǎn zài jiàoshì ménkǒu jiàn!”',
        '“Sure. See you at the classroom door at five!”',
      ],
    ],
    questions: [
      { question: 'When does class finish?', answer: '四点', other: '五点', evidence: 1 },
      {
        question: 'What does the first speaker have at four thirty?',
        answer: '考试',
        other: '汉语课',
        evidence: 2,
      },
      { question: 'Where will they meet?', answer: '教室门口', other: '书店门口', evidence: 3 },
    ],
  },
  {
    id: 'hsk2-office',
    title: 'A different day off',
    topic: 'Work',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'Two friends look for a free day in a busy workweek.',
    lines: [
      [
        '“ 你 现在 在 哪儿 工作 ？ ”',
        '“Nǐ xiànzài zài nǎr gōngzuò?”',
        '“Where are you working now?”',
      ],
      [
        '“ 我 在 一 家 书店 卖 书 。 ”',
        '“Wǒ zài yì jiā shūdiàn mài shū.”',
        '“I sell books at a bookshop.”',
      ],
      ['“ 你 每 天 都 上班 吗 ？ ”', '“Nǐ měitiān dōu shàngbān ma?”', '“Do you work every day?”'],
      [
        '“ 不 ， 我 星期 一 休息 。 星期天 最 忙 。 ”',
        '“Bù, wǒ xīngqīyī xiūxi. Xīngqītiān zuì máng.”',
        '“No, I’m off on Mondays. Sunday is the busiest day.”',
      ],
      [
        '“ 那 我 星期 一 请 你 喝 茶 吧 ！ ”',
        '“Nà wǒ xīngqīyī qǐng nǐ hē chá ba!”',
        '“Then let me take you out for tea on Monday!”',
      ],
    ],
    questions: [
      {
        question: 'Where does the second speaker work?',
        answer: '书店',
        other: '超市',
        evidence: 1,
      },
      { question: 'Which day is busiest at work?', answer: '星期天', other: '星期一', evidence: 3 },
      {
        question: 'What does the friend suggest doing on Monday?',
        answer: '喝茶',
        other: '看电影',
        evidence: 4,
      },
    ],
  },
  {
    id: 'hsk2-newyear',
    title: 'A recipe in the family',
    topic: 'Chinese New Year food',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A family tradition inspires a friend to ask for a cooking lesson.',
    lines: [
      [
        '“ 你们 家 过年 吃 什么 ？ ”',
        '“Nǐmen jiā guònián chī shénme?”',
        '“What does your family eat for Chinese New Year?”',
      ],
      [
        '“ 我们 一起 包 饺子 ， 爸爸 还 做 鱼 。 ”',
        '“Wǒmen yìqǐ bāo jiǎozi, bàba hái zuò yú.”',
        '“We make dumplings together, and Dad cooks fish too.”',
      ],
      ['“ 你 也 会 包 饺子 吗 ？ ”', '“Nǐ yě huì bāo jiǎozi ma?”', '“Can you make dumplings too?”'],
      [
        '“ 会 啊 ， 我 从小 就 跟 奶奶 学 。 ”',
        '“Huì a, wǒ cóngxiǎo jiù gēn nǎinai xué.”',
        '“Yes, I’ve been learning from my grandma since I was little.”',
      ],
      ['“ 今年 你 也 教 我 吧 ！ ”', '“Jīnnián nǐ yě jiāo wǒ ba!”', '“Teach me this year too!”'],
    ],
    questions: [
      {
        question: 'Which dish does the first speaker ask about making?',
        answer: '饺子',
        other: '包子',
        evidence: 2,
      },
      { question: 'Who cooks the fish?', answer: '爸爸', other: '爷爷', evidence: 1 },
      {
        question: 'Who taught the second speaker to make dumplings?',
        answer: '奶奶',
        other: '妈妈',
        evidence: 3,
      },
    ],
  },
  {
    id: 'hsk2-address',
    title: 'One surname, two greetings',
    topic: 'Forms of address',
    level: 'HSK 2',
    genre: 'Dialogue',
    intro: 'A student learns how to greet two people who share a family name.',
    lines: [
      [
        '“ 那 位 女士 是 我们 的 汉语 老师 吗 ？ ”',
        '“Nà wèi nǚshì shì wǒmen de Hànyǔ lǎoshī ma?”',
        '“Is that woman our Chinese teacher?”',
      ],
      ['“ 是 啊 ， 她 姓 高 。 ”', '“Shì a, tā xìng Gāo.”', '“Yes, her surname is Gao.”'],
      [
        '“ 那 我 叫 她 高 老师 ， 对 吗 ？ ”',
        '“Nà wǒ jiào tā Gāo lǎoshī, duì ma?”',
        '“So I should call her Teacher Gao, right?”',
      ],
      [
        '“ 对 。 那 位 先生 也 姓 高 ， 他 是 医生 。 ”',
        '“Duì. Nà wèi xiānsheng yě xìng Gāo, tā shì yīshēng.”',
        '“Right. That man’s surname is Gao too. He’s a doctor.”',
      ],
      [
        '“ 我 知道 了 ， 我 叫 他 高 医生 ！ ”',
        '“Wǒ zhīdào le, wǒ jiào tā Gāo yīshēng!”',
        '“I get it. I’ll call him Doctor Gao!”',
      ],
    ],
    questions: [
      { question: 'What does the woman teach?', answer: '汉语', other: '画画', evidence: 0 },
      {
        question: 'How should the student address the teacher?',
        answer: '高老师',
        other: '高女士',
        evidence: 2,
      },
      {
        question: 'What will the student call the doctor?',
        answer: '高医生',
        other: '高先生',
        evidence: 4,
      },
    ],
  },
]
