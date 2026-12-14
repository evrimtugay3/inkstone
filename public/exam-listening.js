// Original listening practice. In the scripts, spaces mark the boundaries of
// bundled recordings. Each line is a separate turn, statement or question.
// The answer is written beside its script so reordering choices stays safe.
/**
 * @param {string} focus
 * @param {string} correct
 * @param {string | [string,string][]} options Picture keys or text and pinyin pairs.
 * @param {string} explanation
 * @param {...[string,string,string]} lines Tokenized Chinese, pinyin and English.
 */
function item(focus, correct, options, explanation, ...lines) {
  const choices =
    typeof options === 'string'
      ? options.split(' ').map((text) => ({ text, py: '' }))
      : options.map(([text, py]) => ({ text, py }))
  return {
    prompt: lines.map(([cn]) => cn.replaceAll(' ', '')).join('\n'),
    py: lines.map(([, py]) => py).join('\n'),
    english: lines.map(([, , en]) => en).join('\n'),
    choices,
    answer: choices.findIndex((choice) => choice.text === correct),
    explanation,
    focus,
    audio: lines.map(([cn]) => cn.split(/[\s\p{P}]+/u).filter(Boolean)),
  }
}

const meals = 'tea rice water noodles milk dumplings'
const places = 'school shop hospital bookshop cinema home'
const objects = 'computer table chair phone cup tv'

const first = [
  // Short phrases
  item(
    '本',
    'books2',
    'books3 books2 book',
    '两 means two and 本 counts books. Look for exactly two books.',
    ['两 本 书', 'Liǎng běn shū', 'Two books'],
  ),
  item(
    '苹果',
    'apple',
    'apples2 egg apple',
    '一个 gives the quantity, one. 苹果 tells you to choose the apple.',
    ['一 个 苹果', 'Yí ge píngguǒ', 'One apple'],
  ),
  item('火车', 'train', 'train taxi plane', '坐 introduces the means of travel. 火车 is a train.', [
    '坐 火车',
    'Zuò huǒchē',
    'Travel by train',
  ]),
  item(
    '鸡蛋',
    'eggs3',
    'apples3 eggs2 eggs3',
    '三 gives the number three. Listen for 鸡蛋, eggs, after the measure word 个.',
    ['三 个 鸡蛋', 'Sān ge jīdàn', 'Three eggs'],
  ),
  item(
    '七',
    'clock7',
    'clock7 clock3 clock830',
    '早上 means morning. 七点 tells you that the hour hand points to seven.',
    ['早上 七 点', 'Zǎoshang qī diǎn', 'Seven in the morning'],
  ),

  // Choose a reply
  item(
    '谁',
    '我妈妈。',
    [
      ['在学校。', 'Zài xuéxiào.'],
      ['我妈妈。', 'Wǒ māma.'],
      ['九点。', 'Jiǔ diǎn.'],
    ],
    '谁 asks for a person. 我妈妈 identifies the teacher as the speaker’s mother.',
    ['你 的 老师 是 谁？', 'Nǐ de lǎoshī shì shéi?', 'Who is your teacher?'],
  ),
  item(
    '起床',
    '六点半。',
    [
      ['六点半。', 'Liù diǎn bàn.'],
      ['六个人。', 'Liù ge rén.'],
      ['星期六。', 'Xīngqīliù.'],
    ],
    'Listen for 几点, which asks for a time of day. 六点半 is half past six.',
    [
      '你 早上 几 点 起床？',
      'Nǐ zǎoshang jǐ diǎn qǐchuáng?',
      'What time do you get up in the morning?',
    ],
  ),
  item(
    '钱',
    '十二块。',
    [
      ['十二本。', 'Shí’èr běn.'],
      ['十二岁。', 'Shí’èr suì.'],
      ['十二块。', 'Shí’èr kuài.'],
    ],
    '多少钱 asks for a price. 块 is the spoken unit for yuan. 本 counts books and 岁 gives an age.',
    ['这 本 书 多少 钱？', 'Zhè běn shū duōshao qián?', 'How much is this book?'],
  ),
  item(
    '喝',
    '我想喝水。',
    [
      ['我想吃米饭。', 'Wǒ xiǎng chī mǐfàn.'],
      ['我想喝水。', 'Wǒ xiǎng hē shuǐ.'],
      ['我想买书。', 'Wǒ xiǎng mǎi shū.'],
    ],
    '喝 means to drink. 水 is water, so 我想喝水 answers the question about a drink.',
    ['你 想 喝 什么？', 'Nǐ xiǎng hē shénme?', 'What would you like to drink?'],
  ),
  item(
    '可以',
    '可以，请坐。',
    [
      ['不客气。', 'Bú kèqi.'],
      ['明天见。', 'Míngtiān jiàn.'],
      ['可以，请坐。', 'Kěyǐ, qǐng zuò.'],
    ],
    '可以…吗 asks for permission. 可以 gives permission and 请坐 invites the person to sit down.',
    ['我 可以 坐 这儿 吗？', 'Wǒ kěyǐ zuò zhèr ma?', 'May I sit here?'],
  ),

  // Match each conversation to one of the same six pictures
  item(
    '牛奶',
    'milk',
    meals,
    'The second speaker answers the breakfast question with 牛奶, milk.',
    ['早饭 你 喝 什么？', 'Zǎofàn nǐ hē shénme?', 'What do you drink with breakfast?'],
    ['我 喝 牛奶。', 'Wǒ hē niúnǎi.', 'I drink milk.'],
  ),
  item(
    '面条儿',
    'noodles',
    meals,
    '面条儿 is the food named in the question. The reply confirms there are noodles at home.',
    ['家 里 有 面条儿 吗？', 'Jiā li yǒu miàntiáor ma?', 'Do we have noodles at home?'],
    ['有，我 给 你 做。', 'Yǒu, wǒ gěi nǐ zuò.', 'Yes. I’ll make you some.'],
  ),
  item(
    '茶',
    'tea',
    meals,
    'Listen to the end of the reply. 爸爸 likes to drink 茶, tea.',
    ['爸爸 喜欢 喝 什么？', 'Bàba xǐhuan hē shénme?', 'What does Dad like to drink?'],
    ['他 喜欢 喝 茶。', 'Tā xǐhuan hē chá.', 'He likes to drink tea.'],
  ),
  item(
    '饺子',
    'dumplings',
    meals,
    '都 tells you everyone wants the same dinner. 饺子 means dumplings.',
    [
      '你们 晚上 想 吃 什么？',
      'Nǐmen wǎnshang xiǎng chī shénme?',
      'What would you all like for dinner?',
    ],
    ['我们 都 想 吃 饺子。', 'Wǒmen dōu xiǎng chī jiǎozi.', 'We all want dumplings.'],
  ),
  item(
    '米饭',
    'rice',
    meals,
    '还有 asks whether any is left. The food named after it is 米饭, cooked rice.',
    ['还 有 米饭 吗？', 'Hái yǒu mǐfàn ma?', 'Is there any rice left?'],
    ['有，请 吃 吧。', 'Yǒu, qǐng chī ba.', 'Yes, help yourself.'],
  ),

  // Listen for the detail asked about in the final line
  item(
    '到',
    '七点',
    [
      ['六点', 'liù diǎn'],
      ['七点', 'qī diǎn'],
      ['八点', 'bā diǎn'],
    ],
    '八点 is when class begins. The question asks about 到学校, arriving at school, which happens at 七点.',
    ['姐姐 八 点 上课。', 'Jiějie bā diǎn shàngkè.', 'My older sister starts class at eight.'],
    ['她 七 点 到 学校。', 'Tā qī diǎn dào xuéxiào.', 'She gets to school at seven.'],
    [
      '姐姐 几 点 到 学校？',
      'Jiějie jǐ diǎn dào xuéxiào?',
      'When does my older sister get to school?',
    ],
  ),
  item(
    '下',
    '桌子下',
    [
      ['椅子上', 'yǐzi shang'],
      ['房间外', 'fángjiān wài'],
      ['桌子下', 'zhuōzi xia'],
    ],
    '下 follows the object used as a reference point. 桌子下 means under the table.',
    ['我 家 有 一 只 狗。', 'Wǒ jiā yǒu yì zhī gǒu.', 'My family has a dog.'],
    ['它 在 桌子 下。', 'Tā zài zhuōzi xia.', 'It is under the table.'],
    ['狗 在 哪儿？', 'Gǒu zài nǎr?', 'Where is the dog?'],
  ),
  item(
    '吃',
    '一个',
    [
      ['一个', 'yí ge'],
      ['两个', 'liǎng ge'],
      ['三个', 'sān ge'],
    ],
    '妈妈 bought three apples. Listen for the amount after 吃了 to find how many the younger brother ate.',
    ['妈妈 买 了 三 个 苹果。', 'Māma mǎi le sān ge píngguǒ.', 'Mom bought three apples.'],
    ['弟弟 吃 了 一 个。', 'Dìdi chī le yí ge.', 'My younger brother ate one.'],
    [
      '弟弟 吃 了 几 个 苹果？',
      'Dìdi chī le jǐ ge píngguǒ?',
      'How many apples did my younger brother eat?',
    ],
  ),
  item(
    '工作',
    '医院',
    [
      ['医院', 'yīyuàn'],
      ['学校', 'xuéxiào'],
      ['商店', 'shāngdiàn'],
    ],
    '在哪儿工作 asks for a workplace. 在医院工作 tells you he works in a hospital.',
    [
      '哥哥 是 医生，在 医院 工作。',
      'Gēge shì yīshēng, zài yīyuàn gōngzuò.',
      'My older brother is a doctor and works in a hospital.',
    ],
    ['哥哥 在 哪儿 工作？', 'Gēge zài nǎr gōngzuò?', 'Where does my older brother work?'],
  ),
  item(
    '明天',
    '明天',
    [
      ['今天', 'jīntiān'],
      ['明天', 'míngtiān'],
      ['昨天', 'zuótiān'],
    ],
    '今天 describes when Dad is busy. The trip to the bookshop comes after 明天, tomorrow.',
    ['爸爸 今天 很 忙。', 'Bàba jīntiān hěn máng.', 'Dad is busy today.'],
    [
      '他 明天 去 书店 买 书。',
      'Tā míngtiān qù shūdiàn mǎi shū.',
      'He is going to the bookshop tomorrow to buy books.',
    ],
    [
      '爸爸 什么 时候 去 书店？',
      'Bàba shénme shíhou qù shūdiàn?',
      'When is Dad going to the bookshop?',
    ],
  ),
]

const second = [
  item(
    '杯子',
    'cups2',
    'cups2 cup cups3',
    '杯子 is a cup. The number 两 before 个 tells you to look for two of them.',
    ['两 个 杯子', 'Liǎng ge bēizi', 'Two cups'],
  ),
  item(
    '三',
    'books3',
    'books2 books3 apples3',
    '三本 gives the count for books. The last word, 书, confirms what to count.',
    ['三 本 书', 'Sān běn shū', 'Three books'],
  ),
  item(
    '半',
    'clock830',
    'clock3 clock7 clock830',
    '半 after 点 adds half an hour. 八点半 means eight thirty.',
    ['早上 八 点 半', 'Zǎoshang bā diǎn bàn', 'Half past eight in the morning'],
  ),
  item(
    '猫',
    'cat',
    'cat dog egg',
    '只 is a measure word for animals. Listen for the final word 猫, cat.',
    ['一 只 小 猫', 'Yì zhī xiǎo māo', 'A little cat'],
  ),
  item(
    '飞机',
    'plane',
    'taxi train plane',
    '飞机 names the vehicle. 坐飞机 means to travel by plane.',
    ['坐 飞机', 'Zuò fēijī', 'Travel by plane'],
  ),

  item(
    '住',
    '我住在中国。',
    [
      ['我学中文。', 'Wǒ xué Zhōngwén.'],
      ['我是学生。', 'Wǒ shì xuéshēng.'],
      ['我住在中国。', 'Wǒ zhù zài Zhōngguó.'],
    ],
    '住在哪儿 asks where someone lives. 中国 is a place. 中文 is the name of a language.',
    ['你 住 在 哪儿？', 'Nǐ zhù zài nǎr?', 'Where do you live?'],
  ),
  item(
    '岁',
    '她六岁了。',
    [
      ['她六点来。', 'Tā liù diǎn lái.'],
      ['她六岁了。', 'Tā liù suì le.'],
      ['她有六本书。', 'Tā yǒu liù běn shū.'],
    ],
    'All three replies contain 六. The age word 岁 identifies the answer to 几岁.',
    ['你 妹妹 几 岁 了？', 'Nǐ mèimei jǐ suì le?', 'How old is your younger sister?'],
  ),
  item(
    '星期',
    '今天星期五。',
    [
      ['今天星期五。', 'Jīntiān xīngqīwǔ.'],
      ['现在五点。', 'Xiànzài wǔ diǎn.'],
      ['今天五号。', 'Jīntiān wǔ hào.'],
    ],
    '星期几 asks for a weekday. 星期五 means Friday, while 五号 means the fifth day of a month.',
    ['今天 星期 几？', 'Jīntiān xīngqījǐ?', 'What day of the week is it today?'],
  ),
  item(
    '怎么',
    '我坐出租车去。',
    [
      ['我在学校。', 'Wǒ zài xuéxiào.'],
      ['我坐出租车去。', 'Wǒ zuò chūzūchē qù.'],
      ['我下午有课。', 'Wǒ xiàwǔ yǒu kè.'],
    ],
    '怎么 asks how the trip is made. 坐出租车 means to take a taxi.',
    ['你 怎么 去 学校？', 'Nǐ zěnme qù xuéxiào?', 'How do you get to school?'],
  ),
  item(
    '会',
    '会，我会写一些。',
    [
      ['这是我的书。', 'Zhè shì wǒ de shū.'],
      ['我在大学。', 'Wǒ zài dàxué.'],
      ['会，我会写一些。', 'Huì, wǒ huì xiě yìxiē.'],
    ],
    '会 asks about a learned skill. The reply repeats 会 and says the speaker can write some characters.',
    ['你 会 写 汉字 吗？', 'Nǐ huì xiě Hànzì ma?', 'Can you write Chinese characters?'],
  ),

  item(
    '电影院',
    'cinema',
    places,
    'The question asks for a destination. 电影院 is the cinema, where the friend plans to see a movie.',
    ['你 去 哪儿？', 'Nǐ qù nǎr?', 'Where are you going?'],
    [
      '我 去 电影院 看 电影。',
      'Wǒ qù diànyǐngyuàn kàn diànyǐng.',
      'I’m going to the cinema to see a movie.',
    ],
  ),
  item(
    '学校',
    'school',
    places,
    'The place follows 在. 学校 is the school and 上课 is what the younger brother is doing there.',
    ['弟弟 在 哪里？', 'Dìdi zài nǎlǐ?', 'Where is my younger brother?'],
    ['他 在 学校 上课。', 'Tā zài xuéxiào shàngkè.', 'He’s in class at school.'],
  ),
  item(
    '家',
    'home',
    places,
    '回家 means to go home. 在家 confirms where Mom is cooking now.',
    ['妈妈 下班 了 吗？', 'Māma xiàbān le ma?', 'Has Mom finished work?'],
    [
      '她 回 家 了，在 家 做饭 呢。',
      'Tā huí jiā le, zài jiā zuò fàn ne.',
      'She’s home now, cooking.',
    ],
  ),
  item(
    '医院',
    'hospital',
    places,
    '生病了 means the speaker is ill. The destination in 去医院 is the hospital.',
    ['你 怎么 了？', 'Nǐ zěnme le?', 'What’s wrong?'],
    [
      '我 生病 了，要 去 医院 看病。',
      'Wǒ shēngbìng le, yào qù yīyuàn kànbìng.',
      'I’m sick and need to see a doctor at the hospital.',
    ],
  ),
  item(
    '书店',
    'bookshop',
    places,
    'The first word 书 in 书店 tells you this is specifically a bookshop. The speakers are checking whether it is open.',
    ['那 家 书店 开 了 吗？', 'Nà jiā shūdiàn kāi le ma?', 'Is that bookshop open yet?'],
    ['开 了，我们 去 吧。', 'Kāi le, wǒmen qù ba.', 'Yes, let’s go.'],
  ),

  item(
    '下午',
    '看电影',
    [
      ['看电影', 'kàn diànyǐng'],
      ['学汉语', 'xué Hànyǔ'],
      ['看书', 'kàn shū'],
    ],
    '上午 introduces the morning class. The question asks about 下午, when the group watches a movie.',
    [
      '上午 我们 学 汉语，下午 看 电影。',
      'Shàngwǔ wǒmen xué Hànyǔ, xiàwǔ kàn diànyǐng.',
      'We study Chinese in the morning and watch a movie in the afternoon.',
    ],
    ['我们 下午 做 什么？', 'Wǒmen xiàwǔ zuò shénme?', 'What do we do in the afternoon?'],
  ),
  item(
    '两',
    '两本',
    [
      ['一本', 'yì běn'],
      ['三本', 'sān běn'],
      ['两本', 'liǎng běn'],
    ],
    'There are three books altogether. 两本是姐姐的 assigns two of them to the older sister.',
    [
      '桌子 上 有 三 本 书。',
      'Zhuōzi shang yǒu sān běn shū.',
      'There are three books on the table.',
    ],
    [
      '两 本 是 姐姐 的，一 本 是 我 的。',
      'Liǎng běn shì jiějie de, yì běn shì wǒ de.',
      'Two are my older sister’s and one is mine.',
    ],
    [
      '几 本 书 是 姐姐 的？',
      'Jǐ běn shū shì jiějie de?',
      'How many books belong to my older sister?',
    ],
  ),
  item(
    '手机',
    '爸爸的',
    [
      ['妈妈的', 'māma de'],
      ['爸爸的', 'bàba de'],
      ['姐姐的', 'jiějie de'],
    ],
    'Listen for the owner before 的手机. 爸爸的手机 is paired with 在车上, in the car.',
    ['妈妈 的 手机 在 房间 里。', 'Māma de shǒujī zài fángjiān li.', 'Mom’s phone is in the room.'],
    ['爸爸 的 手机 在 车 上。', 'Bàba de shǒujī zài chē shang.', 'Dad’s phone is in the car.'],
    ['谁 的 手机 在 车 上？', 'Shéi de shǒujī zài chē shang?', 'Whose phone is in the car?'],
  ),
  item(
    '下雨',
    '下雨了。',
    [
      ['下雪了。', 'Xià xuě le.'],
      ['下雨了。', 'Xià yǔ le.'],
      ['很热。', 'Hěn rè.'],
    ],
    'Listen for 雨, rain, in 下雨了. The first sentence adds that it is a little cold.',
    ['外边 有点儿 冷。', 'Wàibian yǒudiǎnr lěng.', 'It’s a little cold outside.'],
    ['现在 下雨 了。', 'Xiànzài xià yǔ le.', 'It has started to rain.'],
    ['外边 的 天气 怎么样？', 'Wàibian de tiānqì zěnmeyàng?', 'What is the weather like outside?'],
  ),
  item(
    '贵',
    '太贵了。',
    [
      ['太贵了。', 'Tài guì le.'],
      ['很便宜。', 'Hěn piányi.'],
      ['太小了。', 'Tài xiǎo le.'],
    ],
    '一百块钱 gives the price. The opinion comes after 觉得. 太贵了 means it costs too much.',
    [
      '这 件 衣服 一 百 块 钱。',
      'Zhè jiàn yīfu yì bǎi kuài qián.',
      'This piece of clothing costs a hundred yuan.',
    ],
    [
      '哥哥 觉得 太 贵 了。',
      'Gēge juéde tài guì le.',
      'My older brother thinks it’s too expensive.',
    ],
    [
      '哥哥 觉得 这 件 衣服 怎么样？',
      'Gēge juéde zhè jiàn yīfu zěnmeyàng?',
      'What does my older brother think of this item?',
    ],
  ),
]

const third = [
  item(
    '苹果',
    'apples2',
    'apple apples3 apples2',
    '两 tells you to select two. 苹果 is the fruit being counted.',
    ['两 个 苹果', 'Liǎng ge píngguǒ', 'Two apples'],
  ),
  item(
    '衣服',
    'shirt',
    'shirt chair cup',
    '件 counts items of clothing here. The shirt is the only item you can wear.',
    ['一 件 衣服', 'Yí jiàn yīfu', 'An item of clothing'],
  ),
  item(
    '面包',
    'bread',
    'buns bread noodles',
    '买 means to buy. Listen for both syllables of 面包, bread. 包子 are steamed buns.',
    ['买 面包', 'Mǎi miànbāo', 'Buy bread'],
  ),
  item(
    '点',
    'clock3',
    'clock830 clock3 clock7',
    '下午 is the afternoon. 三点 gives the time as three o’clock.',
    ['下午 三 点', 'Xiàwǔ sān diǎn', 'Three in the afternoon'],
  ),
  item('鸡蛋', 'eggs2', 'eggs2 apples2 eggs3', 'Listen for both 两 and 鸡蛋. Choose two eggs.', [
    '两 个 鸡蛋',
    'Liǎng ge jīdàn',
    'Two eggs',
  ]),

  item(
    '号',
    '三月八号。',
    [
      ['三点半。', 'Sān diǎn bàn.'],
      ['三月八号。', 'Sān yuè bā hào.'],
      ['星期三。', 'Xīngqīsān.'],
    ],
    '几月几号 asks for the month and the day of the month. 三月八号 gives both, March 8.',
    ['今天 几 月 几 号？', 'Jīntiān jǐ yuè jǐ hào?', 'What is today’s date?'],
  ),
  item(
    '的',
    '是我的。',
    [
      ['在书店。', 'Zài shūdiàn.'],
      ['我会写。', 'Wǒ huì xiě.'],
      ['是我的。', 'Shì wǒ de.'],
    ],
    '你的书 means your book. In 是我的, 我的 means mine because both speakers know which book they mean.',
    ['这 是 你 的 书 吗？', 'Zhè shì nǐ de shū ma?', 'Is this your book?'],
  ),
  item(
    '哪儿',
    '在桌子上。',
    [
      ['在桌子上。', 'Zài zhuōzi shang.'],
      ['是新的。', 'Shì xīn de.'],
      ['是我的。', 'Shì wǒ de.'],
    ],
    '哪儿 asks for a place. 在桌子上 locates the phone on the table.',
    ['你 的 手机 在 哪儿？', 'Nǐ de shǒujī zài nǎr?', 'Where is your phone?'],
  ),
  item(
    '菜',
    '很好吃。',
    [
      ['我在家。', 'Wǒ zài jiā.'],
      ['我六点来。', 'Wǒ liù diǎn lái.'],
      ['很好吃。', 'Hěn hǎochī.'],
    ],
    '觉得…怎么样 asks for an opinion. 好吃 describes food that tastes good.',
    [
      '你 觉得 这个 菜 怎么样？',
      'Nǐ juéde zhège cài zěnmeyàng?',
      'What do you think of this dish?',
    ],
  ),
  item(
    '口',
    '四口人。',
    [
      ['四岁了。', 'Sì suì le.'],
      ['四口人。', 'Sì kǒu rén.'],
      ['四点了。', 'Sì diǎn le.'],
    ],
    '口 counts family members in this question. 四口人 means a household of four.',
    ['你 家 有 几 口 人？', 'Nǐ jiā yǒu jǐ kǒu rén?', 'How many people are in your family?'],
  ),

  item(
    '找',
    'phone',
    objects,
    '找 means to look for something. The missing object follows it in 找我的手机, looking for my phone.',
    ['你 在 找 什么？', 'Nǐ zài zhǎo shénme?', 'What are you looking for?'],
    ['我 在 找 我 的 手机。', 'Wǒ zài zhǎo wǒ de shǒujī.', 'I’m looking for my phone.'],
  ),
  item(
    '杯子',
    'cup',
    objects,
    'The price is ten yuan. Listen to the question to identify the item on sale, 杯子, a cup.',
    ['这个 杯子 多少 钱？', 'Zhège bēizi duōshao qián?', 'How much is this cup?'],
    ['十 块 钱。', 'Shí kuài qián.', 'Ten yuan.'],
  ),
  item(
    '电视',
    'tv',
    objects,
    '正在 introduces an action in progress. 看电视 means to watch TV.',
    ['你 弟弟 在 做 什么？', 'Nǐ dìdi zài zuò shénme?', 'What is your younger brother doing?'],
    ['他 正在 看 电视。', 'Tā zhèngzài kàn diànshì.', 'He’s watching TV.'],
  ),
  item(
    '椅子',
    'chair',
    objects,
    'The first speaker asks for a chair, 椅子. 请坐 means “please sit down”.',
    ['这儿 有 椅子 吗？', 'Zhèr yǒu yǐzi ma?', 'Is there a chair here?'],
    ['有，请 坐。', 'Yǒu, qǐng zuò.', 'Yes, please sit down.'],
  ),
  item(
    '电脑',
    'computer',
    objects,
    'Listen for 脑 in 电脑, computer. The second speaker says they bought it today.',
    ['这 是 你 的 电脑 吗？', 'Zhè shì nǐ de diànnǎo ma?', 'Is this your computer?'],
    ['是，我 今天 买 的。', 'Shì, wǒ jīntiān mǎi de.', 'Yes, I bought it today.'],
  ),

  item(
    '开',
    '三点',
    [
      ['两点', 'liǎng diǎn'],
      ['两点半', 'liǎng diǎn bàn'],
      ['三点', 'sān diǎn'],
    ],
    '开 means to depart when the subject is a train. The train leaves at 三点. 两点半 is the current time.',
    [
      '火车 下午 三 点 开。',
      'Huǒchē xiàwǔ sān diǎn kāi.',
      'The train leaves at three this afternoon.',
    ],
    ['现在 两 点 半。', 'Xiànzài liǎng diǎn bàn.', 'It’s half past two now.'],
    ['火车 几 点 开？', 'Huǒchē jǐ diǎn kāi?', 'What time does the train leave?'],
  ),
  item(
    '唱',
    '妹妹',
    [
      ['妹妹', 'mèimei'],
      ['姐姐', 'jiějie'],
      ['妈妈', 'māma'],
    ],
    '姐姐 likes to read. The phrase 唱歌, to sing, is linked to 妹妹, the younger sister.',
    ['姐姐 喜欢 看 书。', 'Jiějie xǐhuan kàn shū.', 'My older sister likes reading.'],
    ['妹妹 喜欢 唱 歌。', 'Mèimei xǐhuan chàng gē.', 'My younger sister likes singing.'],
    ['谁 喜欢 唱 歌？', 'Shéi xǐhuan chàng gē?', 'Who likes singing?'],
  ),
  item(
    '上',
    '椅子上',
    [
      ['椅子下', 'yǐzi xia'],
      ['椅子上', 'yǐzi shang'],
      ['桌子上', 'zhuōzi shang'],
    ],
    'The question asks about 小猫. 上 puts the cat on the chair. 下 describes the dog underneath it.',
    ['小 猫 在 椅子 上。', 'Xiǎo māo zài yǐzi shang.', 'The kitten is on the chair.'],
    ['小 狗 在 椅子 下。', 'Xiǎo gǒu zài yǐzi xia.', 'The puppy is under the chair.'],
    ['小 猫 在 哪儿？', 'Xiǎo māo zài nǎr?', 'Where is the kitten?'],
  ),
  item(
    '坐',
    '坐飞机',
    [
      ['坐飞机', 'zuò fēijī'],
      ['坐火车', 'zuò huǒchē'],
      ['坐出租车', 'zuò chūzūchē'],
    ],
    '怎么 asks how Dad travelled. 坐飞机 tells you he flew to China. 昨天 tells you when.',
    [
      '爸爸 昨天 坐 飞机 去 中国 了。',
      'Bàba zuótiān zuò fēijī qù Zhōngguó le.',
      'Dad flew to China yesterday.',
    ],
    ['爸爸 是 怎么 去 中国 的？', 'Bàba shì zěnme qù Zhōngguó de?', 'How did Dad travel to China?'],
  ),
  item(
    '饭店',
    '星期四',
    [
      ['星期二', 'xīngqī’èr'],
      ['星期三', 'xīngqīsān'],
      ['星期四', 'xīngqīsì'],
    ],
    '星期二 is today. The question asks about the restaurant visit, which is planned for 星期四, Thursday.',
    ['今天 星期 二。', 'Jīntiān xīngqī’èr.', 'Today is Tuesday.'],
    [
      '我们 星期 四 去 饭店 吃 饭。',
      'Wǒmen xīngqīsì qù fàndiàn chī fàn.',
      'We’re going to a restaurant on Thursday.',
    ],
    [
      '我们 星期 几 去 饭店？',
      'Wǒmen xīngqījǐ qù fàndiàn?',
      'What day of the week are we going to the restaurant?',
    ],
  ),
]

export const listeningPapers = [first, second, third]
