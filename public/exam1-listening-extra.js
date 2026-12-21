// Original HSK 1 listening practice for tests 04–10. Spaces separate recorded
// words. Keep the choices beside the answer and the transcript beside its audio.
function item(focus, key, options, explanation, ...lines) {
  const choices =
    typeof options === 'string'
      ? options.split(' ').map((text) => ({ text, py: '' }))
      : options.map(([text, py]) => ({ text, py }))
  return {
    prompt: lines.map(([cn]) => cn.replaceAll(' ', '')).join('\n'),
    py: lines.map(([, py]) => py).join('\n'),
    english: lines.map(([, , en]) => en).join('\n'),
    choices,
    answer: choices.findIndex(({ text }) => text === key),
    explanation,
    focus,
    audio: lines.map(([cn]) => cn.split(/[\s\p{P}]+/u).filter(Boolean)),
  }
}

// Daily life and family
const bank4 = 'milk apples3 chair tv dog phone'
const paper4 = [
  // Picture phrases
  item(
    '爸爸',
    'tea',
    'milk tea rice',
    '爸爸的 tells you who the tea belongs to. Listen for 茶 at the end.',
    ['爸爸 的 茶', 'Bàba de chá', 'Dad’s tea'],
  ),
  item(
    '妈妈',
    'computer',
    'phone tv computer',
    '电脑 is a computer. 妈妈的 tells you it belongs to Mom.',
    ['妈妈 的 电脑', 'Māma de diànnǎo', 'Mom’s computer'],
  ),
  item(
    '姐姐',
    'books3',
    'books3 books2 book',
    '姐姐 is the older sister. 三本 gives the number of books she has.',
    ['姐姐 的 三 本 书', 'Jiějie de sān běn shū', 'My older sister’s three books'],
  ),
  item(
    '妹妹',
    'cat',
    'cat dog shirt',
    '妹妹 means younger sister. The animal after 的 is a little cat, 小猫.',
    ['妹妹 的 小 猫', 'Mèimei de xiǎo māo', 'My little sister’s kitten'],
  ),
  item(
    '桌子',
    'eggs2',
    'egg eggs2 eggs3',
    '桌子上 tells you the eggs are on the table. 两个 means there are two.',
    ['桌子 上 的 两 个 鸡蛋', 'Zhuōzi shang de liǎng ge jīdàn', 'Two eggs on the table'],
  ),

  // Spoken questions
  item(
    '儿子',
    '在医院。',
    [
      ['在医院。', 'Zài yīyuàn.'],
      ['他十岁。', 'Tā shí suì.'],
      ['八点上班。', 'Bā diǎn shàngbān.'],
    ],
    'The question asks where the son works. 在医院 gives a workplace.',
    ['你 儿子 在 哪儿 工作？', 'Nǐ érzi zài nǎr gōngzuò?', 'Where does your son work?'],
  ),
  item(
    '名字',
    '我叫小雨。',
    [
      ['我很好。', 'Wǒ hěn hǎo.'],
      ['我是学生。', 'Wǒ shì xuéshēng.'],
      ['我叫小雨。', 'Wǒ jiào Xiǎoyǔ.'],
    ],
    '什么名字 asks for a name. 我叫 is a common way to introduce yourself.',
    ['你 叫 什么 名字？', 'Nǐ jiào shénme míngzi?', 'What’s your name?'],
  ),
  item(
    '家人',
    '在中国。',
    [
      ['四口人。', 'Sì kǒu rén.'],
      ['在中国。', 'Zài Zhōngguó.'],
      ['我和弟弟。', 'Wǒ hé dìdi.'],
    ],
    '家人 means family members. 哪里 asks where they live, so choose a place.',
    ['你 的 家人 住 在 哪里？', 'Nǐ de jiārén zhù zài nǎlǐ?', 'Where does your family live?'],
  ),
  item(
    '女儿',
    '她喜欢唱歌。',
    [
      ['她在学校。', 'Tā zài xuéxiào.'],
      ['她叫小月。', 'Tā jiào Xiǎoyuè.'],
      ['她喜欢唱歌。', 'Tā xǐhuan chàng gē.'],
    ],
    'Listen for 女儿 and 喜欢做什么. The reply names an activity the daughter enjoys.',
    ['你 女儿 喜欢 做 什么？', 'Nǐ nǚ’ér xǐhuan zuò shénme?', 'What does your daughter enjoy doing?'],
  ),
  item(
    '忙',
    '今天不忙。',
    [
      ['今天不忙。', 'Jīntiān bù máng.'],
      ['今天星期二。', 'Jīntiān xīngqī’èr.'],
      ['今天很冷。', 'Jīntiān hěn lěng.'],
    ],
    '忙 asks about being busy. 不忙 gives a direct negative reply.',
    ['你 今天 忙 吗？', 'Nǐ jīntiān máng ma?', 'Are you busy today?'],
  ),

  // Conversations
  item(
    '孩子',
    'tv',
    bank4,
    '孩子们 means the children. The reply adds 电视 to 看, giving the activity of watching TV.',
    ['孩子 们 在 看 什么？', 'Háizimen zài kàn shénme?', 'What are the children watching?'],
    ['他们 在 看 电视。', 'Tāmen zài kàn diànshì.', 'They’re watching TV.'],
  ),
  item(
    '喂',
    'phone',
    bank4,
    '喂 is a greeting on the phone. 手机 signals what the caller has found.',
    ['喂， 我 找 到 手机 了。', 'Wèi, wǒ zhǎo dào shǒujī le.', 'Hello, I found the phone.'],
    ['太 好 了， 谢谢！', 'Tài hǎo le, xièxie!', 'That’s great, thanks!'],
  ),
  item(
    '睡',
    'dog',
    bank4,
    '睡 means to sleep. The question names the little dog that is asleep at home.',
    ['小 狗 在 哪儿？', 'Xiǎo gǒu zài nǎr?', 'Where’s the puppy?'],
    ['它 在 家 里 睡 呢。', 'Tā zài jiā li shuì ne.', 'It’s asleep at home.'],
  ),
  item(
    '爱',
    'apples3',
    bank4,
    '爱吃 asks about a favorite food. The reply names apples and says there are three.',
    ['你 爱 吃 什么 水果？', 'Nǐ ài chī shénme shuǐguǒ?', 'What fruit do you love to eat?'],
    ['苹果。 我 这儿 有 三 个。', 'Píngguǒ. Wǒ zhèr yǒu sān ge.', 'Apples. I have three here.'],
  ),
  item(
    '早上',
    'milk',
    bank4,
    '早上 sets the time. Listen for 牛奶 in the question, then 喝了 confirming the drink.',
    ['你 早上 喝 牛奶 了 吗？', 'Nǐ zǎoshang hē niúnǎi le ma?', 'Did you have milk this morning?'],
    ['喝 了， 很 好 喝。', 'Hē le, hěn hǎo hē.', 'Yes, it was delicious.'],
  ),

  // Listening for detail
  item(
    '晚上',
    '晚上',
    [
      ['早上', 'zǎoshang'],
      ['中午', 'zhōngwǔ'],
      ['晚上', 'wǎnshang'],
    ],
    'He works in the morning. Listen for 晚上 before the part about calling his family.',
    ['哥哥 早上 工作。', 'Gēge zǎoshang gōngzuò.', 'My older brother works in the morning.'],
    [
      '他 晚上 给 家人 打电话。',
      'Tā wǎnshang gěi jiārén dǎ diànhuà.',
      'He calls his family in the evening.',
    ],
    [
      '哥哥 什么 时候 给 家人 打电话？',
      'Gēge shénme shíhou gěi jiārén dǎ diànhuà?',
      'When does my brother call his family?',
    ],
  ),
  item(
    '歌',
    '爸爸',
    [
      ['妈妈', 'māma'],
      ['妹妹', 'mèimei'],
      ['爸爸', 'bàba'],
    ],
    '爸爸 is the one singing. 妈妈 and 妹妹 are listening to the song.',
    ['爸爸 在 唱 歌。', 'Bàba zài chàng gē.', 'Dad is singing a song.'],
    [
      '妈妈 和 妹妹 都 在 听。',
      'Māma hé mèimei dōu zài tīng.',
      'Mom and my younger sister are both listening.',
    ],
    ['谁 在 唱 歌？', 'Shéi zài chàng gē?', 'Who is singing?'],
  ),
  item(
    '房间',
    '弟弟的',
    [
      ['姐姐的', 'jiějie de'],
      ['弟弟的', 'dìdi de'],
      ['我的', 'wǒ de'],
    ],
    'The books belong to the older sister. 弟弟的 refers to the room.',
    ['房间 是 弟弟 的。', 'Fángjiān shì dìdi de.', 'The room belongs to my younger brother.'],
    ['书 是 姐姐 的。', 'Shū shì jiějie de.', 'The books belong to my older sister.'],
    ['房间 是 谁 的？', 'Fángjiān shì shéi de?', 'Whose room is it?'],
  ),
  item(
    '朋友',
    '两个人',
    [
      ['两个人', 'liǎng ge rén'],
      ['三个人', 'sān ge rén'],
      ['四个人', 'sì ge rén'],
    ],
    'Two friends are coming. 三个 counts the speaker too.',
    ['两 个 朋友 来 我 家。', 'Liǎng ge péngyou lái wǒ jiā.', 'Two friends are coming to my home.'],
    ['我们 三 个 看 电影。', 'Wǒmen sān ge kàn diànyǐng.', 'The three of us are watching a movie.'],
    ['几 个 朋友 来？', 'Jǐ ge péngyou lái?', 'How many friends are coming?'],
  ),
  item(
    '做饭',
    '儿子',
    [
      ['爸爸', 'bàba'],
      ['儿子', 'érzi'],
      ['女儿', 'nǚ’ér'],
    ],
    'Dad buys the food. 儿子 does the cooking, signaled by 做饭.',
    ['爸爸 去 买 菜。', 'Bàba qù mǎi cài.', 'Dad goes to buy groceries.'],
    ['儿子 在 家 做饭。', 'Érzi zài jiā zuò fàn.', 'His son cooks at home.'],
    ['谁 在 家 做饭？', 'Shéi zài jiā zuò fàn?', 'Who cooks at home?'],
  ),
]

// Time, dates and numbers
const bank5 = 'cat rice clock3 eggs2 school train'
const paper5 = [
  // Picture phrases
  item(
    '上午',
    'clock7',
    'clock7 clock830 clock3',
    '上午 means before noon. 七点 tells you to choose the clock showing seven.',
    ['上午 七 点', 'Shàngwǔ qī diǎn', 'Seven in the morning'],
  ),
  item(
    '八',
    'clock830',
    'clock7 clock3 clock830',
    '八点 gives the hour. 半 adds thirty minutes, so the long hand points down.',
    ['晚上 八 点 半', 'Wǎnshang bā diǎn bàn', 'Half past eight in the evening'],
  ),
  item(
    '个',
    'cups3',
    'cups2 cups3 cup',
    '个 counts the cups. Listen for 三 before it to get the quantity.',
    ['三 个 杯子', 'Sān ge bēizi', 'Three cups'],
  ),
  item('一', 'egg', 'eggs2 apple egg', '一个 counts one item. 鸡蛋 specifies an egg.', [
    '一 个 鸡蛋',
    'Yí ge jīdàn',
    'One egg',
  ]),
  item(
    '晚饭',
    'dumplings',
    'noodles dumplings bread',
    '晚饭 is the evening meal. The word after 吃 is 饺子, dumplings.',
    ['晚饭 吃 饺子', 'Wǎnfàn chī jiǎozi', 'Have dumplings for dinner'],
  ),

  // Spoken questions
  item(
    '时间',
    '下午有时间。',
    [
      ['下午下雨。', 'Xiàwǔ xià yǔ.'],
      ['下午有时间。', 'Xiàwǔ yǒu shíjiān.'],
      ['下午好！', 'Xiàwǔ hǎo!'],
    ],
    '有时间 means to have time. The reply confirms availability this afternoon.',
    ['你 下午 有 时间 吗？', 'Nǐ xiàwǔ yǒu shíjiān ma?', 'Do you have time this afternoon?'],
  ),
  item(
    '分钟',
    '二十分钟。',
    [
      ['二十号。', 'Èrshí hào.'],
      ['二十个人。', 'Èrshí ge rén.'],
      ['二十分钟。', 'Èrshí fēnzhōng.'],
    ],
    '几分钟 asks about duration. 二十分钟 gives the length of the break.',
    ['我们 可以 休息 几 分钟？', 'Wǒmen kěyǐ xiūxi jǐ fēnzhōng?', 'How many minutes can we rest?'],
  ),
  item(
    '日',
    '星期三。',
    [
      ['星期三。', 'Xīngqīsān.'],
      ['三个月。', 'Sān ge yuè.'],
      ['三点半。', 'Sān diǎn bàn.'],
    ],
    '日 marks a calendar date. 星期几 then asks which day of the week it falls on.',
    [
      '三 月 八 日 是 星期 几？',
      'Sān yuè bā rì shì xīngqījǐ?',
      'What day of the week is March eighth?',
    ],
  ),
  item(
    '月',
    '十二月。',
    [
      ['十二月。', 'Shí’èr yuè.'],
      ['十二点。', 'Shí’èr diǎn.'],
      ['十二岁。', 'Shí’èr suì.'],
    ],
    '几月 asks for a month. 十二月 means December.',
    ['你 几 月 回 家？', 'Nǐ jǐ yuè huí jiā?', 'What month are you going home?'],
  ),
  item(
    '明年',
    '明年七岁。',
    [
      ['七月七号。', 'Qī yuè qī hào.'],
      ['七点十分。', 'Qī diǎn shí fēn.'],
      ['明年七岁。', 'Míngnián qī suì.'],
    ],
    '明年 means next year. 几岁 asks for an age, answered with 七岁.',
    [
      '你 弟弟 明年 几 岁？',
      'Nǐ dìdi míngnián jǐ suì?',
      'How old will your little brother be next year?',
    ],
  ),

  // Conversations
  item(
    '早饭',
    'eggs2',
    bank5,
    'The breakfast is eggs. 两个 in the reply tells you how many.',
    ['早饭 有 鸡蛋 吗？', 'Zǎofàn yǒu jīdàn ma?', 'Are there eggs for breakfast?'],
    ['有， 给 你 两 个。', 'Yǒu, gěi nǐ liǎng ge.', 'Yes, here are two for you.'],
  ),
  item(
    '午饭',
    'rice',
    bank5,
    '午饭 means lunch. Listen for 米饭, cooked rice, in the reply.',
    ['你 的 午饭 是 什么？', 'Nǐ de wǔfàn shì shénme?', 'What are you having for lunch?'],
    ['我 吃 米饭。', 'Wǒ chī mǐfàn.', 'I’m having rice.'],
  ),
  item(
    '下班',
    'train',
    bank5,
    '下班后 means after work. 火车 identifies the transport home.',
    ['你 下班 后 怎么 回 家？', 'Nǐ xiàbān hòu zěnme huí jiā?', 'How do you get home after work?'],
    ['我 坐 火车 回 家。', 'Wǒ zuò huǒchē huí jiā.', 'I take the train home.'],
  ),
  item(
    '星期天',
    'clock3',
    bank5,
    '星期天 sets the day. 下午三点 gives the time to meet on Sunday.',
    ['星期天 我们 几 点 见？', 'Xīngqītiān wǒmen jǐ diǎn jiàn?', 'What time shall we meet on Sunday?'],
    ['下午 三 点 吧。', 'Xiàwǔ sān diǎn ba.', 'How about three in the afternoon?'],
  ),
  item(
    '白天',
    'cat',
    bank5,
    '白天 means during the day. The speaker is asking about the sleeping cat.',
    [
      '你 家 的 猫 白天 睡觉 吗？',
      'Nǐ jiā de māo báitiān shuìjiào ma?',
      'Does your cat sleep during the day?',
    ],
    ['睡， 晚上 它 喜欢 玩。', 'Shuì, wǎnshang tā xǐhuan wán.', 'Yes. It likes to play at night.'],
  ),

  // Listening for detail
  item(
    '四',
    '四点',
    [
      ['四点', 'sì diǎn'],
      ['五点', 'wǔ diǎn'],
      ['六点', 'liù diǎn'],
    ],
    'Listen for the hour before 下课. 四点 is the end of class and 五点 is arrival at home.',
    ['我 四 点 下课。', 'Wǒ sì diǎn xiàkè.', 'I finish class at four.'],
    ['五 点 到 家。', 'Wǔ diǎn dào jiā.', 'I get home at five.'],
    ['我 几 点 下课？', 'Wǒ jǐ diǎn xiàkè?', 'What time do I finish class?'],
  ),
  item(
    '分',
    '七点十分',
    [
      ['七点半', 'qī diǎn bàn'],
      ['七点十分', 'qī diǎn shí fēn'],
      ['十点七分', 'shí diǎn qī fēn'],
    ],
    '七点 gives the hour and 十分 adds ten minutes. 七点半 refers to the train.',
    ['现在 七 点 十 分。', 'Xiànzài qī diǎn shí fēn.', 'It’s ten past seven now.'],
    ['火车 七 点 半 开。', 'Huǒchē qī diǎn bàn kāi.', 'The train leaves at seven thirty.'],
    ['现在 几 点？', 'Xiànzài jǐ diǎn?', 'What time is it now?'],
  ),
  item(
    '今年',
    '八岁',
    [
      ['八岁', 'bā suì'],
      ['七岁', 'qī suì'],
      ['九岁', 'jiǔ suì'],
    ],
    '今年 asks about this year. The speaker gives eight as the current age.',
    ['妹妹 去年 七 岁。', 'Mèimei qùnián qī suì.', 'My little sister was seven last year.'],
    ['今年 八 岁 了。', 'Jīnnián bā suì le.', 'She’s eight this year.'],
    ['妹妹 今年 几 岁？', 'Mèimei jīnnián jǐ suì?', 'How old is my little sister this year?'],
  ),
  item(
    '九',
    '九月',
    [
      ['八月', 'bā yuè'],
      ['九月', 'jiǔ yuè'],
      ['九号', 'jiǔ hào'],
    ],
    '八月 is the trip to China. 九月 is when the speaker returns home.',
    ['我 八 月 去 中国。', 'Wǒ bā yuè qù Zhōngguó.', 'I’m going to China in August.'],
    ['九 月 回 家。', 'Jiǔ yuè huí jiā.', 'I return home in September.'],
    ['我 几 月 回 家？', 'Wǒ jǐ yuè huí jiā?', 'What month do I return home?'],
  ),
  item(
    '六',
    '星期六',
    [
      ['星期五', 'xīngqīwǔ'],
      ['星期天', 'xīngqītiān'],
      ['星期六', 'xīngqīliù'],
    ],
    '星期六 means Saturday. That is the day of the movie, one day after Friday.',
    ['今天 星期 五。', 'Jīntiān xīngqīwǔ.', 'Today is Friday.'],
    ['星期 六 我们 看 电影。', 'Xīngqīliù wǒmen kàn diànyǐng.', 'We’re watching a movie on Saturday.'],
    [
      '我们 星期 几 看 电影？',
      'Wǒmen xīngqījǐ kàn diànyǐng?',
      'What day of the week are we watching a movie?',
    ],
  ),
]

// Food and shopping
const bank6 = 'noodles dumplings buns bread tea water'
const paper6 = [
  // Picture phrases
  item(
    '包子',
    'buns',
    'dumplings rice buns',
    '包子 are steamed buns. 吃 introduces the food to look for.',
    ['吃 包子', 'Chī bāozi', 'Eat steamed buns'],
  ),
  item(
    '水果',
    'apple',
    'apple bread egg',
    '水果 means fruit. The apple is the only fruit in the pictures.',
    ['买 水果', 'Mǎi shuǐguǒ', 'Buy fruit'],
  ),
  item(
    '大',
    'apples2',
    'apple apples3 apples2',
    '大 describes the size of the apples. 两个 tells you to choose a pair.',
    ['两 个 大 苹果', 'Liǎng ge dà píngguǒ', 'Two big apples'],
  ),
  item(
    '热',
    'tea',
    'rice tea noodles',
    '热 describes the temperature. Listen for 茶, the drink being served.',
    ['喝 热 茶', 'Hē rè chá', 'Drink hot tea'],
  ),
  item('新', 'shirt', 'shirt chair book', '新 means new. 衣服 is clothing, represented by the shirt.', [
    '新 衣服',
    'Xīn yīfu',
    'New clothes',
  ]),

  // Spoken questions
  item(
    '多少',
    '三块钱。',
    [
      ['三个。', 'Sān ge.'],
      ['三块钱。', 'Sān kuài qián.'],
      ['三点。', 'Sān diǎn.'],
    ],
    '多少钱 asks about cost. 三块钱 gives the price of the steamed bun.',
    ['一 个 包子 多少 钱？', 'Yí ge bāozi duōshao qián?', 'How much does one steamed bun cost?'],
  ),
  item(
    '元',
    '十元。',
    [
      ['十元。', 'Shí yuán.'],
      ['十本。', 'Shí běn.'],
      ['十分钟。', 'Shí fēnzhōng.'],
    ],
    '元 is a unit of money. Choose the answer giving a price in yuan.',
    ['这 本 书 多少 元？', 'Zhè běn shū duōshao yuán?', 'How many yuan is this book?'],
  ),
  item(
    '买',
    '我想买茶。',
    [
      ['我在书店。', 'Wǒ zài shūdiàn.'],
      ['我想买茶。', 'Wǒ xiǎng mǎi chá.'],
      ['我喜欢唱歌。', 'Wǒ xǐhuan chàng gē.'],
    ],
    '买什么 asks what the shopper wants to buy. Tea is the item in the reply.',
    ['您 想 买 什么？', 'Nín xiǎng mǎi shénme?', 'What would you like to buy?'],
  ),
  item(
    '卖',
    '有，五元。',
    [
      ['我五岁。', 'Wǒ wǔ suì.'],
      ['我不看电视。', 'Wǒ bú kàn diànshì.'],
      ['有，五元。', 'Yǒu, wǔ yuán.'],
    ],
    '有…卖吗 asks whether something is for sale. 有 confirms it and 五元 gives the price.',
    ['你们 这儿 有 面包 卖 吗？', 'Nǐmen zhèr yǒu miànbāo mài ma?', 'Do you sell bread here?'],
  ),
  item(
    '便宜',
    '这个便宜。',
    [
      ['这儿有水。', 'Zhèr yǒu shuǐ.'],
      ['我喜欢读书。', 'Wǒ xǐhuan dúshū.'],
      ['这个便宜。', 'Zhège piányi.'],
    ],
    '哪个 asks which one. 这个 points out the inexpensive cup.',
    ['哪个 杯子 便宜？', 'Nǎge bēizi piányi?', 'Which cup is inexpensive?'],
  ),

  // Conversations
  item(
    '喜欢',
    'dumplings',
    bank6,
    '喜欢吃 asks what the younger brother enjoys eating. He likes dumplings.',
    [
      '你 弟弟 喜欢 吃 什么？',
      'Nǐ dìdi xǐhuan chī shénme?',
      'What does your younger brother like to eat?',
    ],
    ['他 很 喜欢 吃 饺子。', 'Tā hěn xǐhuan chī jiǎozi.', 'He really likes dumplings.'],
  ),
  item(
    '好吃',
    'bread',
    bank6,
    '好吃 means delicious. The first speaker asks about the bread at this shop.',
    [
      '这 家 店 的 面包 好吃 吗？',
      'Zhè jiā diàn de miànbāo hǎochī ma?',
      'Is the bread at this shop good?',
    ],
    ['好吃， 我 想 买 一些。', 'Hǎochī, wǒ xiǎng mǎi yìxiē.', 'Yes, I’d like to buy some.'],
  ),
  item(
    '饭',
    'noodles',
    bank6,
    '饭 refers to the meal. 面条儿 in the reply identifies the dish.',
    ['饭 做 好 了 吗？', 'Fàn zuò hǎo le ma?', 'Is the meal ready?'],
    ['好 了， 来 吃 面条儿 吧。', 'Hǎo le, lái chī miàntiáor ba.', 'Yes, come have some noodles.'],
  ),
  item(
    '冷',
    'water',
    bank6,
    '冷 means cold. The reply asks for hot water, 热水.',
    ['外边 冷 吗？', 'Wàibian lěng ma?', 'Is it cold outside?'],
    [
      '很 冷， 我 想 喝 热 水。',
      'Hěn lěng, wǒ xiǎng hē rè shuǐ.',
      'Very cold. I’d like some hot water.',
    ],
  ),
  item(
    '中午',
    'buns',
    bank6,
    '中午 places the meal at noon. Listen for 包子 in the suggested order.',
    ['中午 我们 吃 什么？', 'Zhōngwǔ wǒmen chī shénme?', 'What shall we eat at noon?'],
    ['吃 包子 吧。', 'Chī bāozi ba.', 'Let’s have steamed buns.'],
  ),

  // Listening for detail
  item(
    '百',
    '一百元',
    [
      ['十元', 'shí yuán'],
      ['一百元', 'yì bǎi yuán'],
      ['两百元', 'liǎng bǎi yuán'],
    ],
    '百 means hundred. The price is 一百元 for the table. 十元 is for the chair.',
    ['桌子 一 百 元。', 'Zhuōzi yì bǎi yuán.', 'The table costs one hundred yuan.'],
    ['椅子 十 元。', 'Yǐzi shí yuán.', 'The chair costs ten yuan.'],
    ['桌子 多少 钱？', 'Zhuōzi duōshao qián?', 'How much is the table?'],
  ),
  item(
    '千',
    '一千元',
    [
      ['一千元', 'yì qiān yuán'],
      ['两千元', 'liǎng qiān yuán'],
      ['一百元', 'yì bǎi yuán'],
    ],
    '千 means thousand. The phone costs one thousand and the computer costs two thousand.',
    ['手机 一 千 元。', 'Shǒujī yì qiān yuán.', 'The phone is one thousand yuan.'],
    ['电脑 两 千 元。', 'Diànnǎo liǎng qiān yuán.', 'The computer is two thousand yuan.'],
    ['手机 多少 钱？', 'Shǒujī duōshao qián?', 'How much is the phone?'],
  ),
  item(
    '店',
    '面包',
    [
      ['水果', 'shuǐguǒ'],
      ['面包', 'miànbāo'],
      ['牛奶', 'niúnǎi'],
    ],
    '这家店 refers to this shop. The first line tells us it sells bread.',
    ['这 家 店 卖 面包。', 'Zhè jiā diàn mài miànbāo.', 'This shop sells bread.'],
    ['那 家 店 卖 水果。', 'Nà jiā diàn mài shuǐguǒ.', 'That shop sells fruit.'],
    ['这 家 店 卖 什么？', 'Zhè jiā diàn mài shénme?', 'What does this shop sell?'],
  ),
  item(
    '东西',
    '衣服',
    [
      ['书', 'shū'],
      ['杯子', 'bēizi'],
      ['衣服', 'yīfu'],
    ],
    '东西 means things. The sister bought clothes, while the younger brother bought books.',
    ['姐姐 去 买 东西 了。', 'Jiějie qù mǎi dōngxi le.', 'My older sister went shopping.'],
    [
      '她 买 了 衣服， 弟弟 买 了 书。',
      'Tā mǎi le yīfu, dìdi mǎi le shū.',
      'She bought clothes and my younger brother bought books.',
    ],
    ['姐姐 买 了 什么？', 'Jiějie mǎi le shénme?', 'What did my sister buy?'],
  ),
  item(
    '漂亮',
    '妹妹的',
    [
      ['妹妹的', 'mèimei de'],
      ['我的', 'wǒ de'],
      ['妈妈的', 'māma de'],
    ],
    '漂亮 describes the younger sister’s cup. The speaker uses 大 for their own cup.',
    ['我 的 杯子 很 大。', 'Wǒ de bēizi hěn dà.', 'My cup is very big.'],
    [
      '妹妹 的 杯子 很 漂亮。',
      'Mèimei de bēizi hěn piàoliang.',
      'My little sister’s cup is very pretty.',
    ],
    ['谁 的 杯子 很 漂亮？', 'Shéi de bēizi hěn piàoliang?', 'Whose cup is very pretty?'],
  ),
]

// School and university
const bank7 = 'bookshop chair tv computer phone school'
const paper7 = [
  // Picture phrases
  item(
    '大学',
    'school',
    'school shop cinema',
    '大学 means university. The school building represents this place of study.',
    ['去 大学', 'Qù dàxué', 'Go to the university'],
  ),
  item(
    '读书',
    'book',
    'tv book phone',
    '读书 means to read or study. The book is what you read here.',
    ['坐 下 读书', 'Zuò xia dúshū', 'Sit down to read'],
  ),
  item(
    '课',
    'clock830',
    'clock3 clock7 clock830',
    '课 means class. The class takes place at 八点半, eight thirty.',
    ['八 点 半 的 课', 'Bā diǎn bàn de kè', 'The eight thirty class'],
  ),
  item(
    '老师',
    'table',
    'table chair computer',
    '老师的 identifies the owner. 桌子 is the table used as a desk.',
    ['老师 的 桌子', 'Lǎoshī de zhuōzi', 'The teacher’s desk'],
  ),
  item(
    '学生',
    'books2',
    'book books2 books3',
    'The books belong to a student. 两本 gives the count of two.',
    ['学生 的 两 本 书', 'Xuéshēng de liǎng běn shū', 'A student’s two books'],
  ),

  // Spoken questions
  item(
    '同学',
    '是，我们是同学。',
    [
      ['我喜欢吃饭。', 'Wǒ xǐhuan chī fàn.'],
      ['今天八号。', 'Jīntiān bā hào.'],
      ['是，我们是同学。', 'Shì, wǒmen shì tóngxué.'],
    ],
    '同学 means classmates. 是 confirms that the two people study together.',
    ['你 和 小 月 是 同学 吗？', 'Nǐ hé Xiǎoyuè shì tóngxué ma?', 'Are you and Xiaoyue classmates?'],
  ),
  item(
    '小学生',
    '我弟弟。',
    [
      ['在小学。', 'Zài xiǎoxué.'],
      ['七点上学。', 'Qī diǎn shàngxué.'],
      ['我弟弟。', 'Wǒ dìdi.'],
    ],
    '谁 asks for the identity of the pupil. 我弟弟 means my younger brother.',
    [
      '那个 读书 的 小学生 是 谁？',
      'Nàge dúshū de xiǎoxuéshēng shì shéi?',
      'Who is that primary school pupil reading?',
    ],
  ),
  item(
    '上学',
    '我坐车去。',
    [
      ['我在家休息。', 'Wǒ zài jiā xiūxi.'],
      ['我坐车去。', 'Wǒ zuò chē qù.'],
      ['我的学校很大。', 'Wǒ de xuéxiào hěn dà.'],
    ],
    '怎么去上学 asks how the student travels to school. 坐车 gives a way to travel.',
    ['你 怎么 去 上学？', 'Nǐ zěnme qù shàngxué?', 'How do you get to school?'],
  ),
  item(
    '听见',
    '听见了。',
    [
      ['听见了。', 'Tīngjiàn le.'],
      ['我会写。', 'Wǒ huì xiě.'],
      ['我去上课。', 'Wǒ qù shàngkè.'],
    ],
    '听见 asks whether the listener heard the teacher. 听见了 confirms that they did.',
    [
      '你 听见 老师 说话 了 吗？',
      'Nǐ tīngjiàn lǎoshī shuōhuà le ma?',
      'Did you hear the teacher speak?',
    ],
  ),
  item(
    '下课',
    '十点半。',
    [
      ['十点半。', 'Shí diǎn bàn.'],
      ['十个学生。', 'Shí ge xuéshēng.'],
      ['十本书。', 'Shí běn shū.'],
    ],
    '下课 means class ends. 几点 asks for a time of day, given here as ten thirty.',
    [
      '你们 上午 几 点 下课？',
      'Nǐmen shàngwǔ jǐ diǎn xiàkè?',
      'What time do you finish class in the morning?',
    ],
  ),

  // Conversations
  item(
    '男',
    'phone',
    bank7,
    '男学生 identifies the male student. He is looking for a mobile phone.',
    [
      '那个 男 学生 在 做 什么？',
      'Nàge nán xuéshēng zài zuò shénme?',
      'What is that male student doing?',
    ],
    ['他 在 找 手机。', 'Tā zài zhǎo shǒujī.', 'He’s looking for a phone.'],
  ),
  item(
    '女',
    'chair',
    bank7,
    '女老师 means a female teacher. 椅子 is the seat mentioned in the question.',
    ['这 是 谁 的 椅子？', 'Zhè shì shéi de yǐzi?', 'Whose chair is this?'],
    ['是 那个 女 老师 的。', 'Shì nàge nǚ lǎoshī de.', 'It belongs to that female teacher.'],
  ),
  item(
    '小学',
    'school',
    bank7,
    '小学 is a primary school. The speaker confirms that their child studies there.',
    ['那 是 小学 吗？', 'Nà shì xiǎoxué ma?', 'Is that a primary school?'],
    ['是， 我 儿子 在 那里 上学。', 'Shì, wǒ érzi zài nàlǐ shàngxué.', 'Yes, my son goes there.'],
  ),
  item(
    '中学',
    'bookshop',
    bank7,
    'The middle school, 中学, locates the shop. 书店 identifies the destination.',
    [
      '中学 前 边 有 什么 店？',
      'Zhōngxué qiánbian yǒu shénme diàn?',
      'What shop is in front of the middle school?',
    ],
    ['有 一 家 书店。', 'Yǒu yì jiā shūdiàn.', 'There’s a bookshop.'],
  ),
  item(
    '学习',
    'computer',
    bank7,
    '学习 means to study. The machine named in the question is a computer, 电脑.',
    ['你 在 电脑 上 做 什么？', 'Nǐ zài diànnǎo shang zuò shénme?', 'What do you do on your computer?'],
    ['我 在 电脑 上 学习 中文。', 'Wǒ zài diànnǎo shang xuéxí Zhōngwén.', 'I study Chinese on it.'],
  ),

  // Listening for detail
  item(
    '十',
    '十个',
    [
      ['五个', 'wǔ ge'],
      ['十个', 'shí ge'],
      ['十五个', 'shíwǔ ge'],
    ],
    '十个 is the total number of students. 五个 of them are girls.',
    ['我们 有 十 个 学生。', 'Wǒmen yǒu shí ge xuéshēng.', 'We have ten students.'],
    ['五 个 是 女 学生。', 'Wǔ ge shì nǚ xuéshēng.', 'Five are female students.'],
    ['我们 有 几 个 学生？', 'Wǒmen yǒu jǐ ge xuéshēng?', 'How many students do we have?'],
  ),
  item(
    '学校',
    '学校',
    [
      ['学校', 'xuéxiào'],
      ['家', 'jiā'],
      ['书店', 'shūdiàn'],
    ],
    'The place linked to reading is 学校. Writing takes place at home.',
    ['我 在 学校 读书。', 'Wǒ zài xuéxiào dúshū.', 'I read at school.'],
    ['回 家 写 字。', 'Huí jiā xiě zì.', 'I go home to write characters.'],
    ['我 在 哪儿 读书？', 'Wǒ zài nǎr dúshū?', 'Where do I read?'],
  ),
  item(
    '汉语',
    '上午',
    [
      ['下午', 'xiàwǔ'],
      ['晚上', 'wǎnshang'],
      ['上午', 'shàngwǔ'],
    ],
    '上午 is paired with studying Mandarin. 下午 is when they sing.',
    ['我们 上午 学 汉语。', 'Wǒmen shàngwǔ xué Hànyǔ.', 'We study Mandarin in the morning.'],
    ['下午 唱 歌。', 'Xiàwǔ chàng gē.', 'We sing in the afternoon.'],
    ['我们 什么 时候 学 汉语？', 'Wǒmen shénme shíhou xué Hànyǔ?', 'When do we study Mandarin?'],
  ),
  item(
    '五',
    '五个',
    [
      ['三个', 'sān ge'],
      ['五个', 'wǔ ge'],
      ['八个', 'bā ge'],
    ],
    '五个 counts the characters the speaker can read. 三个 refers to writing.',
    ['我 会 读 五 个 汉字。', 'Wǒ huì dú wǔ ge Hànzì.', 'I can read five Chinese characters.'],
    ['会 写 三 个。', 'Huì xiě sān ge.', 'I can write three.'],
    ['我 会 读 几 个？', 'Wǒ huì dú jǐ ge?', 'How many can I read?'],
  ),
  item(
    '两',
    '两本',
    [
      ['一本', 'yì běn'],
      ['三本', 'sān běn'],
      ['两本', 'liǎng běn'],
    ],
    '两本 refers to the books the teacher gave out. 一本 is the book the student bought.',
    ['老师 给 我 两 本 书。', 'Lǎoshī gěi wǒ liǎng běn shū.', 'The teacher gave me two books.'],
    ['我 买 了 一 本。', 'Wǒ mǎi le yì běn.', 'I bought one.'],
    ['老师 给 了 几 本？', 'Lǎoshī gěi le jǐ běn?', 'How many did the teacher give me?'],
  ),
]

// Travel and directions
const bank8 = 'hospital home shop train cinema taxi'
const paper8 = [
  // Picture phrases
  item(
    '车',
    'taxi',
    'phone taxi tv',
    '车 is a road vehicle here. The taxi is the vehicle among the three pictures.',
    ['坐 车 回 家', 'Zuò chē huí jiā', 'Get a ride home'],
  ),
  item(
    '去',
    'bookshop',
    'hospital cinema bookshop',
    '去 introduces a destination. 书店 is the place to buy books.',
    ['去 书店 买 书', 'Qù shūdiàn mǎi shū', 'Go to the bookshop to buy books'],
  ),
  item('雨', 'rain', 'rain snow shirt', '雨 means rain. 很大 describes how heavily it is falling.', [
    '很 大 的 雨',
    'Hěn dà de yǔ',
    'Heavy rain',
  ]),
  item(
    '看',
    'plane',
    'plane train taxi',
    '看 draws attention to something. 飞机 tells you to choose the airplane.',
    ['看， 飞机！', 'Kàn, fēijī!', 'Look, a plane!'],
  ),
  item(
    '电影',
    'cinema',
    'school shop cinema',
    '电影 means movie. Choose the place where people go to watch one.',
    ['去 看 电影', 'Qù kàn diànyǐng', 'Go to the movies'],
  ),

  // Spoken questions
  item(
    '请问',
    '在学校前边。',
    [
      ['我八点上班。', 'Wǒ bā diǎn shàngbān.'],
      ['在学校前边。', 'Zài xuéxiào qiánbian.'],
      ['我喜欢喝茶。', 'Wǒ xǐhuan hē chá.'],
    ],
    '请问 introduces a polite request. 在哪儿 asks for the hospital’s location.',
    ['请问， 医院 在 哪儿？', 'Qǐngwèn, yīyuàn zài nǎr?', 'Excuse me, where is the hospital?'],
  ),
  item(
    '开车',
    '会，我会开。',
    [
      ['在车里。', 'Zài chē li.'],
      ['车很大。', 'Chē hěn dà.'],
      ['会，我会开。', 'Huì, wǒ huì kāi.'],
    ],
    '会 asks about the ability to drive. 会开 says the speaker knows how.',
    ['你 会 开车 吗？', 'Nǐ huì kāichē ma?', 'Can you drive?'],
  ),
  item(
    '去年',
    '我去了中国。',
    [
      ['我去了中国。', 'Wǒ qù le Zhōngguó.'],
      ['明天见。', 'Míngtiān jiàn.'],
      ['我会开车。', 'Wǒ huì kāichē.'],
    ],
    '去年 means last year. 去了中国 answers the question about the destination.',
    ['你 去年 去 了 哪儿？', 'Nǐ qùnián qù le nǎr?', 'Where did you go last year?'],
  ),
  item(
    '中国',
    '坐飞机。',
    [
      ['十月。', 'Shí yuè.'],
      ['坐飞机。', 'Zuò fēijī.'],
      ['两个人。', 'Liǎng ge rén.'],
    ],
    'The destination is China. 怎么去 calls for a way to get there, such as flying.',
    ['你们 怎么 去 中国？', 'Nǐmen zěnme qù Zhōngguó?', 'How are you traveling to China?'],
  ),
  item(
    '人',
    '三个人。',
    [
      ['三天。', 'Sān tiān.'],
      ['三点。', 'Sān diǎn.'],
      ['三个人。', 'Sān ge rén.'],
    ],
    '几个人 asks for the number of people. 三个人 counts three passengers.',
    ['车 上 有 几 个 人？', 'Chē shang yǒu jǐ ge rén?', 'How many people are in the car?'],
  ),

  // Conversations
  item(
    '上班',
    'train',
    bank8,
    '上班 means going to work. The reply specifies the train, 火车.',
    ['你 坐 什么 车 上班？', 'Nǐ zuò shénme chē shàngbān?', 'What do you take to work?'],
    ['我 坐 火车。', 'Wǒ zuò huǒchē.', 'I take the train.'],
  ),
  item(
    '看病',
    'hospital',
    bank8,
    '看病 means to see a doctor. The destination named in the reply is the hospital.',
    ['你 去 哪儿 看病？', 'Nǐ qù nǎr kànbìng?', 'Where are you going to see a doctor?'],
    ['去 那边 的 医院。', 'Qù nàbiān de yīyuàn.', 'To the hospital over there.'],
  ),
  item(
    '商店',
    'shop',
    bank8,
    '商店 is a shop. 买东西 confirms the speaker is going shopping.',
    ['这儿 有 商店 吗？', 'Zhèr yǒu shāngdiàn ma?', 'Is there a shop here?'],
    ['有， 你 要 买 东西 吗？', 'Yǒu, nǐ yào mǎi dōngxi ma?', 'Yes. Are you going to buy something?'],
  ),
  item(
    '生病',
    'taxi',
    bank8,
    '生病 means to be ill. The other speaker suggests taking a taxi, 出租车.',
    [
      '我 生病 了， 不 想 开车。',
      'Wǒ shēngbìng le, bù xiǎng kāichē.',
      'I’m ill and don’t want to drive.',
    ],
    ['坐 出租车 吧。', 'Zuò chūzūchē ba.', 'Let’s take a taxi.'],
  ),
  item(
    '休息',
    'home',
    bank8,
    '休息 means to rest. 在家 identifies the place where they will take a break.',
    ['我们 在 哪儿 休息？', 'Wǒmen zài nǎr xiūxi?', 'Where shall we rest?'],
    ['去 我 家 吧。', 'Qù wǒ jiā ba.', 'Let’s go to my place.'],
  ),

  // Listening for detail
  item(
    '天气',
    '下雨',
    [
      ['很热', 'hěn rè'],
      ['下雨', 'xià yǔ'],
      ['下雪', 'xià xuě'],
    ],
    'Listen for 今天. The speaker mentions rain today, after yesterday’s hot weather.',
    ['昨天 天气 很 热。', 'Zuótiān tiānqì hěn rè.', 'It was hot yesterday.'],
    ['今天 下雨 了。', 'Jīntiān xià yǔ le.', 'It’s raining today.'],
    ['今天 天气 怎么样？', 'Jīntiān tiānqì zěnmeyàng?', 'What’s the weather like today?'],
  ),
  item(
    '外',
    '学校外',
    [
      ['学校里', 'xuéxiào li'],
      ['学校外', 'xuéxiào wài'],
      ['车上', 'chē shang'],
    ],
    '外 places Dad outside the school. His son is inside, marked by 里.',
    ['儿子 在 学校 里。', 'Érzi zài xuéxiào li.', 'The son is inside the school.'],
    ['爸爸 在 学校 外。', 'Bàba zài xuéxiào wài.', 'The father is outside the school.'],
    ['爸爸 在 哪儿？', 'Bàba zài nǎr?', 'Where is the father?'],
  ),
  item(
    '二',
    '二月',
    [
      ['二月', 'èr yuè'],
      ['三月', 'sān yuè'],
      ['二号', 'èr hào'],
    ],
    '二月 is February, the month the friends arrive. 三月 is when they leave.',
    ['朋友 二 月 来。', 'Péngyou èr yuè lái.', 'My friends are coming in February.'],
    ['三 月 回 家。', 'Sān yuè huí jiā.', 'They go home in March.'],
    ['朋友 几 月 来？', 'Péngyou jǐ yuè lái?', 'What month are my friends coming?'],
  ),
  item(
    '前',
    '医院前边',
    [
      ['医院后边', 'yīyuàn hòubian'],
      ['学校后边', 'xuéxiào hòubian'],
      ['医院前边', 'yīyuàn qiánbian'],
    ],
    '前边 means in front. That is where the bookshop is. 后边 locates the school.',
    [
      '医院 前 边 是 书店。',
      'Yīyuàn qiánbian shì shūdiàn.',
      'The bookshop is in front of the hospital.',
    ],
    ['后 边 是 学校。', 'Hòubian shì xuéxiào.', 'The school is behind it.'],
    ['书店 在 哪儿？', 'Shūdiàn zài nǎr?', 'Where is the bookshop?'],
  ),
  item(
    '回',
    '坐飞机',
    [
      ['坐飞机', 'zuò fēijī'],
      ['坐火车', 'zuò huǒchē'],
      ['坐出租车', 'zuò chūzūchē'],
    ],
    '回家 marks the return journey. The speaker took a train to get here and will fly home.',
    ['我 坐 火车 来。', 'Wǒ zuò huǒchē lái.', 'I came by train.'],
    ['明天 我 坐 飞机 回 家。', 'Míngtiān wǒ zuò fēijī huí jiā.', 'Tomorrow I’m flying home.'],
    ['我 怎么 回 家？', 'Wǒ zěnme huí jiā?', 'How am I going home?'],
  ),
]

// Mixed practice
const bank9 = 'bread milk plane hospital tv cinema'
const paper9 = [
  // Picture phrases
  item(
    '里',
    'chair',
    'phone cat chair',
    'The phrase 房间里 means in the room. 椅子 names the object inside.',
    ['房间 里 的 椅子', 'Fángjiān li de yǐzi', 'The chair in the room'],
  ),
  item('外边', 'snow', 'rain snow train', '外边 means outside. 雪 tells you to look for snow.', [
    '外边 的 雪',
    'Wàibian de xuě',
    'The snow outside',
  ]),
  item(
    '看见',
    'dog',
    'cat tv dog',
    '看见 means to catch sight of something. Listen for 狗 to identify the animal.',
    ['看见 一 只 狗', 'Kànjiàn yì zhī gǒu', 'See a dog'],
  ),
  item(
    '一半',
    'milk',
    'milk water tea',
    '一半 means half. The drink the speaker has half of is 牛奶, milk.',
    ['牛奶 喝 了 一半', 'Niúnǎi hē le yíbàn', 'Half the milk is gone'],
  ),
  item(
    '昨天',
    'bread',
    'buns bread dumplings',
    '昨天 places the purchase yesterday. 面包 identifies the food.',
    ['昨天 买 的 面包', 'Zuótiān mǎi de miànbāo', 'The bread bought yesterday'],
  ),

  // Spoken questions
  item(
    '电话',
    '是我的。',
    [
      ['很好吃。', 'Hěn hǎochī.'],
      ['我去上课。', 'Wǒ qù shàngkè.'],
      ['是我的。', 'Shì wǒ de.'],
    ],
    '电话 means telephone. 谁的 asks who it belongs to. 我的 means mine.',
    ['这 是 谁 的 电话？', 'Zhè shì shéi de diànhuà?', 'Whose telephone is this?'],
  ),
  item(
    '零',
    '对，九点零五分。',
    [
      ['九个人。', 'Jiǔ ge rén.'],
      ['对，九点零五分。', 'Duì, jiǔ diǎn líng wǔ fēn.'],
      ['五本书。', 'Wǔ běn shū.'],
    ],
    '零 separates the hour and a single digit of minutes. 九点零五分 means five past nine.',
    ['现在 是 九 点 零 五 分 吗？', 'Xiànzài shì jiǔ diǎn líng wǔ fēn ma?', 'Is it nine oh five now?'],
  ),
  item(
    '公司',
    '在学校后边。',
    [
      ['在学校后边。', 'Zài xuéxiào hòubian.'],
      ['我去上班。', 'Wǒ qù shàngbān.'],
      ['他是我同学。', 'Tā shì wǒ tóngxué.'],
    ],
    '公司 means company. 在哪儿 asks for a location, such as behind the school.',
    ['你们 公司 在 哪儿？', 'Nǐmen gōngsī zài nǎr?', 'Where is your company?'],
  ),
  item(
    '打电话',
    '给我爸爸。',
    [
      ['给我爸爸。', 'Gěi wǒ bàba.'],
      ['我九点来。', 'Wǒ jiǔ diǎn lái.'],
      ['我买了手机。', 'Wǒ mǎi le shǒujī.'],
    ],
    '给谁 before 打电话 asks who will receive the call. 给我爸爸 identifies Dad.',
    ['你 要 给 谁 打电话？', 'Nǐ yào gěi shéi dǎ diànhuà?', 'Who are you going to call?'],
  ),
  item(
    '认识',
    '认识，他是我老师。',
    [
      ['我住在这里。', 'Wǒ zhù zài zhèlǐ.'],
      ['是星期天。', 'Shì xīngqītiān.'],
      ['认识，他是我老师。', 'Rènshi, tā shì wǒ lǎoshī.'],
    ],
    '认识 asks if the speaker knows someone. The reply confirms it and identifies the man.',
    [
      '你 认识 那边 的 先生 吗？',
      'Nǐ rènshi nàbiān de xiānsheng ma?',
      'Do you know that gentleman over there?',
    ],
  ),

  // Conversations
  item(
    '医院',
    'hospital',
    bank9,
    'The place is 医院. The reply confirms that the person who works there is a doctor.',
    ['他 在 医院 工作 吗？', 'Tā zài yīyuàn gōngzuò ma?', 'Does he work in a hospital?'],
    ['对， 他 是 医生。', 'Duì, tā shì yīshēng.', 'Yes, he’s a doctor.'],
  ),
  item(
    '电视',
    'tv',
    bank9,
    '电视 is the item both speakers want to watch after dinner.',
    [
      '吃 了 晚饭， 我们 做 什么？',
      'Chī le wǎnfàn, wǒmen zuò shénme?',
      'What shall we do after dinner?',
    ],
    ['看 电视 吧。', 'Kàn diànshì ba.', 'Let’s watch TV.'],
  ),
  item(
    '面包',
    'bread',
    bank9,
    '面包 names the food that is still available. 有 confirms there is some left.',
    ['还 有 面包 吗？', 'Hái yǒu miànbāo ma?', 'Is there any bread left?'],
    ['有， 你 吃 吧。', 'Yǒu, nǐ chī ba.', 'Yes, help yourself.'],
  ),
  item(
    '星期',
    'cinema',
    bank9,
    '星期几 asks which day. The destination in the question is the cinema, 电影院.',
    ['星期 几 去 电影院？', 'Xīngqījǐ qù diànyǐngyuàn?', 'What day are we going to the cinema?'],
    ['星期 四 去。', 'Xīngqīsì qù.', 'We’re going on Thursday.'],
  ),
  item(
    '牛奶',
    'milk',
    bank9,
    '牛奶 is the drink in the question. The reply asks for a little of it.',
    ['你 要 牛奶 吗？', 'Nǐ yào niúnǎi ma?', 'Would you like some milk?'],
    ['给 我 一点儿 吧。', 'Gěi wǒ yìdiǎnr ba.', 'I’ll have a little, please.'],
  ),

  // Listening for detail
  item(
    '叫',
    '小雨',
    [
      ['小雨', 'Xiǎoyǔ'],
      ['小月', 'Xiǎoyuè'],
      ['小天', 'Xiǎotiān'],
    ],
    '叫 introduces a name. 小雨 is the younger sister. 小月 is the speaker.',
    ['我 叫 小 月。', 'Wǒ jiào Xiǎoyuè.', 'My name is Xiaoyue.'],
    ['我 妹妹 叫 小 雨。', 'Wǒ mèimei jiào Xiǎoyǔ.', 'My younger sister’s name is Xiaoyu.'],
    ['我 妹妹 叫 什么？', 'Wǒ mèimei jiào shénme?', 'What’s my younger sister’s name?'],
  ),
  item(
    '谁',
    '老师',
    [
      ['同学', 'tóngxué'],
      ['老师', 'lǎoshī'],
      ['姐姐', 'jiějie'],
    ],
    '谁 asks for a person. The teacher supplied the book and the classmate supplied the cup.',
    ['老师 给 我 书。', 'Lǎoshī gěi wǒ shū.', 'The teacher gives me a book.'],
    ['同学 给 我 杯子。', 'Tóngxué gěi wǒ bēizi.', 'A classmate gives me a cup.'],
    ['谁 给 我 书？', 'Shéi gěi wǒ shū?', 'Who gives me a book?'],
  ),
  item(
    '哪儿',
    '车上',
    [
      ['车上', 'chē shang'],
      ['家里', 'jiā li'],
      ['店里', 'diàn li'],
    ],
    '哪儿 asks where. The phone is in the car and the computer is at home.',
    ['电脑 在 家 里。', 'Diànnǎo zài jiā li.', 'The computer is at home.'],
    ['手机 在 车 上。', 'Shǒujī zài chē shang.', 'The phone is in the car.'],
    ['手机 在 哪儿？', 'Shǒujī zài nǎr?', 'Where is the phone?'],
  ),
  item(
    '在',
    '书店',
    [
      ['学校', 'xuéxiào'],
      ['家', 'jiā'],
      ['书店', 'shūdiàn'],
    ],
    '在 shows location. The speaker is at school in the morning and at the bookshop in the afternoon.',
    ['我 上午 在 学校。', 'Wǒ shàngwǔ zài xuéxiào.', 'I’m at school in the morning.'],
    ['下午 在 书店 工作。', 'Xiàwǔ zài shūdiàn gōngzuò.', 'In the afternoon I work at a bookshop.'],
    ['我 下午 在 哪儿？', 'Wǒ xiàwǔ zài nǎr?', 'Where am I in the afternoon?'],
  ),
  item(
    '也',
    '哥哥和弟弟',
    [
      ['哥哥和爸爸', 'gēge hé bàba'],
      ['哥哥和弟弟', 'gēge hé dìdi'],
      ['爸爸和妈妈', 'bàba hé māma'],
    ],
    '也 means also. Both brothers know how to drive.',
    ['哥哥 会 开车。', 'Gēge huì kāichē.', 'My older brother can drive.'],
    ['弟弟 也 会 开车。', 'Dìdi yě huì kāichē.', 'My younger brother can drive too.'],
    ['谁 会 开车？', 'Shéi huì kāichē?', 'Who can drive?'],
  ),
]

// Final review
const bank10 = 'apples2 dog shirt book chair cup'
const paper10 = [
  // Picture phrases
  item(
    '书',
    'books2',
    'book books2 books3',
    'The measure word 本 goes with books. 两本 specifies two of them.',
    ['买 了 两 本 书', 'Mǎi le liǎng běn shū', 'Bought two books'],
  ),
  item(
    '鸡蛋',
    'eggs3',
    'eggs3 eggs2 apples3',
    '鸡蛋 names the food. 三个 tells you to look for a group of three eggs.',
    ['早饭 的 三 个 鸡蛋', 'Zǎofàn de sān ge jīdàn', 'Three eggs for breakfast'],
  ),
  item(
    '茶',
    'tea',
    'water milk tea',
    '茶 means tea. The words before 的 tell you that Dad likes to drink it.',
    ['爸爸 爱 喝 的 茶', 'Bàba ài hē de chá', 'The tea Dad likes to drink'],
  ),
  item('雪', 'snow', 'rain sun snow', '下雪 means it is snowing. 了 signals a change in the weather.', [
    '下 雪 了',
    'Xià xuě le',
    'It’s started snowing',
  ]),
  item('猫', 'cat', 'cat dog plane', '小猫 means kitten. 我家的 tells you it is the family pet.', [
    '我 家 的 小 猫',
    'Wǒ jiā de xiǎo māo',
    'Our family’s kitten',
  ]),

  // Spoken questions
  item(
    '坐',
    '可以，您坐吧。',
    [
      ['我去买书。', 'Wǒ qù mǎi shū.'],
      ['可以，您坐吧。', 'Kěyǐ, nín zuò ba.'],
      ['我们下课了。', 'Wǒmen xiàkè le.'],
    ],
    '坐 means to sit. 可以 grants permission to sit in the indicated place.',
    ['我 能 坐 在 这里 吗？', 'Wǒ néng zuò zài zhèlǐ ma?', 'Can I sit here?'],
  ),
  item(
    '给',
    '给我妈妈。',
    [
      ['八点半。', 'Bā diǎn bàn.'],
      ['在商店。', 'Zài shāngdiàn.'],
      ['给我妈妈。', 'Gěi wǒ māma.'],
    ],
    '给谁 asks who the gift is for. The response identifies the speaker’s mother.',
    ['这 件 衣服 是 给 谁 的？', 'Zhè jiàn yīfu shì gěi shéi de?', 'Who are these clothes for?'],
  ),
  item(
    '觉得',
    '很好看。',
    [
      ['很好看。', 'Hěn hǎokàn.'],
      ['我喜欢喝水。', 'Wǒ xǐhuan hē shuǐ.'],
      ['我是中学生。', 'Wǒ shì zhōngxuéshēng.'],
    ],
    '觉得…怎么样 asks for an opinion. 很好看 is a positive evaluation of a film.',
    [
      '你 觉得 今天 的 电影 怎么样？',
      'Nǐ juéde jīntiān de diànyǐng zěnmeyàng?',
      'What did you think of today’s movie?',
    ],
  ),
  item(
    '请',
    '好，我来读。',
    [
      ['我是医生。', 'Wǒ shì yīshēng.'],
      ['好，我来读。', 'Hǎo, wǒ lái dú.'],
      ['我不喝茶。', 'Wǒ bù hē chá.'],
    ],
    '请 makes the request polite. 我来读 volunteers to read the characters aloud.',
    [
      '请 你 读 一下 这些 字， 好 吗？',
      'Qǐng nǐ dú yíxià zhèxiē zì, hǎo ma?',
      'Could you read these characters aloud, please?',
    ],
  ),
  item(
    '不要',
    '我要喝水。',
    [
      ['我要喝水。', 'Wǒ yào hē shuǐ.'],
      ['我要吃米饭。', 'Wǒ yào chī mǐfàn.'],
      ['我要写字。', 'Wǒ yào xiě zì.'],
    ],
    '要不要 presents a choice. 我要喝水 accepts the offer of water.',
    ['你 要 不要 喝 水？', 'Nǐ yào búyào hē shuǐ?', 'Would you like some water?'],
  ),

  // Conversations
  item(
    '找',
    'cup',
    bank10,
    '找 means looking for something. 杯子 identifies the missing object.',
    ['你 在 找 你 的 杯子 吗？', 'Nǐ zài zhǎo nǐ de bēizi ma?', 'Are you looking for your cup?'],
    ['是， 你 看见 了 吗？', 'Shì, nǐ kànjiàn le ma?', 'Yes. Have you seen it?'],
  ),
  item(
    '这',
    'shirt',
    bank10,
    '这件 points to a single item of clothing. The reply identifies its owner.',
    ['这 件 衣服 是 你 的 吗？', 'Zhè jiàn yīfu shì nǐ de ma?', 'Is this garment yours?'],
    ['不 是， 是 我 朋友 的。', 'Bú shì, shì wǒ péngyou de.', 'No, it’s my friend’s.'],
  ),
  item(
    '椅子',
    'chair',
    bank10,
    '椅子 is a chair. The reply says that the chair here is new.',
    ['你 想 坐 哪个 椅子？', 'Nǐ xiǎng zuò nǎge yǐzi?', 'Which chair do you want to sit on?'],
    ['这个 吧， 这个 是 新 的。', 'Zhège ba, zhège shì xīn de.', 'This one. It’s new.'],
  ),
  item(
    '只',
    'dog',
    bank10,
    '只 counts an animal. 小狗 names the puppy, and the reply tells you whose it is.',
    ['那 只 小 狗 是 谁 的？', 'Nà zhī xiǎo gǒu shì shéi de?', 'Whose puppy is that?'],
    ['是 我 同学 的。', 'Shì wǒ tóngxué de.', 'It belongs to my classmate.'],
  ),
  item(
    '苹果',
    'apples2',
    bank10,
    '苹果 is the fruit. Listen for 两个 in the reply to get the number.',
    ['你 买 了 几 个 苹果？', 'Nǐ mǎi le jǐ ge píngguǒ?', 'How many apples did you buy?'],
    ['买 了 两 个。', 'Mǎi le liǎng ge.', 'I bought two.'],
  ),

  // Listening for detail
  item(
    '今天',
    '在家',
    [
      ['在公司', 'zài gōngsī'],
      ['在家', 'zài jiā'],
      ['在医院', 'zài yīyuàn'],
    ],
    '今天 refers to today. The speaker is at home today and will work at the office tomorrow.',
    ['我 今天 在 家 工作。', 'Wǒ jīntiān zài jiā gōngzuò.', 'I’m working from home today.'],
    ['明天 去 公司。', 'Míngtiān qù gōngsī.', 'I’m going to the office tomorrow.'],
    ['我 今天 在 哪儿 工作？', 'Wǒ jīntiān zài nǎr gōngzuò?', 'Where am I working today?'],
  ),
  item(
    '还',
    '一个',
    [
      ['一个', 'yí ge'],
      ['两个', 'liǎng ge'],
      ['三个', 'sān ge'],
    ],
    '还 means still. There were three apples and I ate two, leaving one.',
    ['有 三 个 苹果。', 'Yǒu sān ge píngguǒ.', 'There are three apples.'],
    ['我 吃 了 两 个。', 'Wǒ chī le liǎng ge.', 'I ate two.'],
    ['还 有 几 个？', 'Hái yǒu jǐ ge?', 'How many are left?'],
  ),
  item(
    '和',
    '同学',
    [
      ['哥哥', 'gēge'],
      ['老师', 'lǎoshī'],
      ['同学', 'tóngxué'],
    ],
    '和 joins the speaker and a classmate on the trip. The older brother stays home.',
    [
      '我 和 同学 去 书店。',
      'Wǒ hé tóngxué qù shūdiàn.',
      'I’m going to the bookshop with a classmate.',
    ],
    ['哥哥 在 家 学习。', 'Gēge zài jiā xuéxí.', 'My older brother is studying at home.'],
    ['谁 和 我 去 书店？', 'Shéi hé wǒ qù shūdiàn?', 'Who is going to the bookshop with me?'],
  ),
  item(
    '现在',
    '吃饭',
    [
      ['上课', 'shàngkè'],
      ['上班', 'shàngbān'],
      ['吃饭', 'chī fàn'],
    ],
    '现在 means now. The speaker is eating now. Class starts at one.',
    ['我 现在 在 吃 饭。', 'Wǒ xiànzài zài chī fàn.', 'I’m eating now.'],
    ['一 点 上课。', 'Yì diǎn shàngkè.', 'Class starts at one.'],
    ['我 现在 在 做 什么？', 'Wǒ xiànzài zài zuò shénme?', 'What am I doing now?'],
  ),
  item(
    '明天',
    '明天',
    [
      ['今天', 'jīntiān'],
      ['明天', 'míngtiān'],
      ['昨天', 'zuótiān'],
    ],
    '今天 describes the teacher’s illness. 明天 tells you when she will come to school.',
    ['老师 今天 生病 了。', 'Lǎoshī jīntiān shēngbìng le.', 'The teacher is sick today.'],
    ['她 明天 来 学校。', 'Tā míngtiān lái xuéxiào.', 'She’s coming to school tomorrow.'],
    [
      '老师 什么 时候 来 学校？',
      'Lǎoshī shénme shíhou lái xuéxiào?',
      'When is the teacher coming to school?',
    ],
  ),
]

export const listeningExtra = [paper4, paper5, paper6, paper7, paper8, paper9, paper10]
