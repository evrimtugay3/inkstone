// Original HSK 2 listening scripts for papers 06–10. Spaces mark local audio boundaries.
import { item } from './exam2-listening.js'

// Campus life
const paper6 = [
  // Picture sentences
  item(
    '班',
    'clock7',
    'clock830 clock3 clock7',
    'The class starts at 七点. 早上 places it in the morning.',
    [
      '我们 班 早上 七 点 上课。',
      'Wǒmen bān zǎoshang qī diǎn shàngkè.',
      'Our class starts at seven in the morning.',
    ],
  ),
  item(
    '地铁',
    'train',
    'train taxi plane',
    '不 rules out the subway. The vehicle after 我坐 is 火车.',
    [
      '我 不 坐 地铁， 我 坐 火车。',
      'Wǒ bú zuò dìtiě, wǒ zuò huǒchē.',
      'I’m taking the train instead of the subway.',
    ],
  ),
  item('高', 'table', 'chair table tv', '高 describes the height of the 桌子, the table.', [
    '这儿 的 桌子 太 高 了。',
    'Zhèr de zhuōzi tài gāo le.',
    'The table here is too high.',
  ]),
  item('门', 'cat', 'cat dog apple', '门 is the door. The animal that ran in was the 小猫.', [
    '门 开 了， 小 猫 跑 进来 了。',
    'Mén kāi le, xiǎo māo pǎo jìnlái le.',
    'The door opened and the kitten ran in.',
  ]),
  item(
    '帮',
    'books2',
    'books3 books2 book',
    '帮我拿 is a request for help. 两本 specifies two books.',
    ['请 帮 我 拿 两 本 书。', 'Qǐng bāng wǒ ná liǎng běn shū.', 'Please get two books for me.'],
  ),
  // Picture dialogues, bank A
  item(
    '位',
    'hospital',
    'school home cinema shop hospital bookshop',
    '位 counts people politely. The doctor works at the 医院 next to the school.',
    [
      '那 位 医生 在 哪儿 工作？',
      'Nà wèi yīshēng zài nǎr gōngzuò?',
      'Where does that doctor work?',
    ],
    [
      '在 我们 学校 旁边 的 医院。',
      'Zài wǒmen xuéxiào pángbiān de yīyuàn.',
      'At the hospital next to our school.',
    ],
  ),
  item(
    '间',
    'school',
    'school home cinema shop hospital bookshop',
    '间 counts rooms. 教室 are classrooms in the school.',
    [
      '你们 学校 有 几 间 教室？',
      'Nǐmen xuéxiào yǒu jǐ jiān jiàoshì?',
      'How many classrooms are there in your school?',
    ],
    ['有 十 二 间。', 'Yǒu shí’èr jiān.', 'There are twelve.'],
  ),
  item(
    '考',
    'bookshop',
    'school home cinema shop hospital bookshop',
    '考汉语 explains why he needs a book. He names the 书店 as his destination.',
    [
      '明天 要 考 汉语， 你 去 哪儿？',
      'Míngtiān yào kǎo Hànyǔ, nǐ qù nǎr?',
      'We have a Chinese test tomorrow. Where are you going?',
    ],
    ['去 书店 买 本 书。', 'Qù shūdiàn mǎi běn shū.', 'To the bookshop to buy a book.'],
  ),
  item(
    '进',
    'cinema',
    'school home cinema shop hospital bookshop',
    '进 means to enter. 电影快开始了 confirms the setting.',
    [
      '我们 现在 能 进 电影院 吗？',
      'Wǒmen xiànzài néng jìn diànyǐngyuàn ma?',
      'Can we go into the cinema now?',
    ],
    [
      '可以， 电影 快 开始 了。',
      'Kěyǐ, diànyǐng kuài kāishǐ le.',
      'Yes. The movie is about to start.',
    ],
  ),
  item(
    '里面',
    'shop',
    'school home cinema shop hospital bookshop',
    '里面 means inside. The place selling bags and clothes is a 商店.',
    [
      '这 家 商店 里面 卖 什么？',
      'Zhè jiā shāngdiàn lǐmiàn mài shénme?',
      'What do they sell inside this shop?',
    ],
    ['卖 衣服 和 书包。', 'Mài yīfu hé shūbāo.', 'They sell clothes and schoolbags.'],
  ),
  // Picture dialogues, bank B
  item(
    '不错',
    'dumplings',
    'rice milk dumplings water tea bread',
    '不错 gives a positive opinion of the 饺子 in the question.',
    ['今天 的 饺子 怎么样？', 'Jīntiān de jiǎozi zěnmeyàng?', 'How are the dumplings today?'],
    [
      '不错， 比 昨天 的 好吃。',
      'Búcuò, bǐ zuótiān de hǎochī.',
      'Pretty good. They’re tastier than yesterday’s.',
    ],
  ),
  item(
    '点~336',
    'rice',
    'rice milk dumplings water tea bread',
    'Here 点 means to order food. 米饭 is rice.',
    ['你 点~336 了 什么？', 'Nǐ diǎn le shénme?', 'What did you order?'],
    ['米饭 和 鱼。', 'Mǐfàn hé yú.', 'Rice and fish.'],
  ),
  item(
    '已经',
    'bread',
    'rice milk dumplings water tea bread',
    '已经 means already. The question identifies what he has eaten as 面包.',
    ['你 还 要 面包 吗？', 'Nǐ hái yào miànbāo ma?', 'Would you like more bread?'],
    [
      '不要 了， 我 已经 吃 了 三 个 了。',
      'Búyào le, wǒ yǐjīng chī le sān ge le.',
      'No thanks. I’ve already had three.',
    ],
  ),
  item(
    '咖啡',
    'milk',
    'rice milk dumplings water tea bread',
    'The speaker turns down coffee. The drink after 我喝 is 牛奶.',
    ['你 早上 喝 咖啡 吗？', 'Nǐ zǎoshang hē kāfēi ma?', 'Do you drink coffee in the morning?'],
    ['不 喝， 我 喝 牛奶。', 'Bù hē, wǒ hē niúnǎi.', 'No. I drink milk.'],
  ),
  item(
    '一会儿',
    'tea',
    'rice milk dumplings water tea bread',
    'They will wait 一会儿 because the 茶 is still very hot.',
    ['现在 喝 茶 吗？', 'Xiànzài hē chá ma?', 'Shall we have tea now?'],
    [
      '等 一会儿 吧， 茶 还 很 热。',
      'Děng yíhuìr ba, chá hái hěn rè.',
      'Let’s wait a bit. The tea is still very hot.',
    ],
  ),
  // Listening for detail
  item(
    '右',
    '往右走',
    [
      ['往左走', 'wǎng zuǒ zǒu'],
      ['往前走', 'wǎng qián zǒu'],
      ['往右走', 'wǎng yòu zǒu'],
    ],
    "左 is the first speaker's guess. The correction after 不 is 往右走.",
    [
      '请问， 去 教室 要 往 左 走 吗？',
      'Qǐngwèn, qù jiàoshì yào wǎng zuǒ zǒu ma?',
      'Excuse me, do I turn left to get to the classroom?',
    ],
    ['不， 往 右 走。', 'Bù, wǎng yòu zǒu.', 'No, go right.'],
    ['去 教室 要 怎么 走？', 'Qù jiàoshì yào zěnme zǒu?', 'Which way is the classroom?'],
  ),
  item(
    '楼',
    '三楼',
    [
      ['三楼', 'sān lóu'],
      ['一楼', 'yì lóu'],
      ['二楼', 'èr lóu'],
    ],
    'The boy is on 二楼, but 书包 is the subject of the last clause, 在三楼.',
    [
      '你 的 书包 在 二 楼 吗？',
      'Nǐ de shūbāo zài èr lóu ma?',
      'Is your schoolbag on the second floor?',
    ],
    [
      '我 在 二 楼， 书包 在 三 楼。',
      'Wǒ zài èr lóu, shūbāo zài sān lóu.',
      'I’m on the second floor. My bag is on the third.',
    ],
    ['他 的 书包 在 几 楼？', 'Tā de shūbāo zài jǐ lóu?', 'What floor is his schoolbag on?'],
  ),
  item(
    '打',
    '打篮球',
    [
      ['踢足球', 'tī zúqiú'],
      ['打篮球', 'dǎ lánqiú'],
      ['跑步', 'pǎobù'],
    ],
    'The invitation is to run. His own plan is 打篮球.',
    ['下课 后 一起 跑步 吧。', 'Xiàkè hòu yìqǐ pǎobù ba.', 'Let’s go for a run after class.'],
    [
      '今天 我 要 和 同学 打 篮球。',
      'Jīntiān wǒ yào hé tóngxué dǎ lánqiú.',
      'I’m going to play basketball with my classmates today.',
    ],
    ['他 下课 后 要 做 什么？', 'Tā xiàkè hòu yào zuò shénme?', 'What will he do after class?'],
  ),
  item(
    '从',
    '八点',
    [
      ['九点', 'jiǔ diǎn'],
      ['十点', 'shí diǎn'],
      ['八点', 'bā diǎn'],
    ],
    '从 introduces the starting time, 八点. 到 introduces the ending time.',
    [
      '你 今天 几 点 开始 上课？',
      'Nǐ jīntiān jǐ diǎn kāishǐ shàngkè?',
      'When do your classes start today?',
    ],
    [
      '从 八 点 到 十 点 都 有 课。',
      'Cóng bā diǎn dào shí diǎn dōu yǒu kè.',
      'I have classes from eight to ten.',
    ],
    [
      '他 今天 几 点 开始 上课？',
      'Tā jīntiān jǐ diǎn kāishǐ shàngkè?',
      'What time do his classes start today?',
    ],
  ),
  item(
    '姓名',
    '姓名',
    [
      ['时间', 'shíjiān'],
      ['姓名', 'xìngmíng'],
      ['问题', 'wèntí'],
    ],
    '姓名 combines family and given names. The teacher asks for her full name.',
    ['老师， 这儿 写 什么？', 'Lǎoshī, zhèr xiě shénme?', 'Teacher, what do I write here?'],
    ['请 写 你 的 姓名。', 'Qǐng xiě nǐ de xìngmíng.', 'Please write your full name.'],
    [
      '老师 让 她 写 什么？',
      'Lǎoshī ràng tā xiě shénme?',
      'What does the teacher ask her to write?',
    ],
  ),
  item(
    '得',
    '太快',
    [
      ['太快', 'tài kuài'],
      ['太慢', 'tài màn'],
      ['太小', 'tài xiǎo'],
    ],
    '说得 introduces a description of the speaking. 太快 means too fast.',
    [
      '老师 说 的 你 都 听 懂 了 吗？',
      'Lǎoshī shuō de nǐ dōu tīng dǒng le ma?',
      'Did you understand everything the teacher said?',
    ],
    [
      '没有， 老师 说 得 太 快 了。',
      'Méiyǒu, lǎoshī shuō de tài kuài le.',
      'No. The teacher spoke too fast.',
    ],
    [
      '他 觉得 老师 说 得 怎么样？',
      'Tā juéde lǎoshī shuō de zěnmeyàng?',
      'What does he think of the way the teacher speaks?',
    ],
  ),
  item(
    '那样',
    '教汉语',
    [
      ['看病', 'kànbìng'],
      ['卖衣服', 'mài yīfu'],
      ['教汉语', 'jiāo Hànyǔ'],
    ],
    '那样的工作 refers to selling clothes. His own choice comes after 我想.',
    ['你 也 想 卖 衣服 吗？', 'Nǐ yě xiǎng mài yīfu ma?', 'Do you want to sell clothes too?'],
    [
      '我 不 喜欢 那样 的 工作， 我 想 教 汉语。',
      'Wǒ bù xǐhuan nàyàng de gōngzuò, wǒ xiǎng jiāo Hànyǔ.',
      'I don’t like that kind of work. I want to teach Chinese.',
    ],
    ['他 想 做 什么 工作？', 'Tā xiǎng zuò shénme gōngzuò?', 'What job does he want to do?'],
  ),
  item(
    '画',
    '一只鸟',
    [
      ['一只鸟', 'yì zhī niǎo'],
      ['一只猫', 'yì zhī māo'],
      ['一只狗', 'yì zhī gǒu'],
    ],
    'The guess about a cat is rejected. 画 means to draw, and 鸟 is a bird.',
    ['你 画 的 是 小 猫 吗？', 'Nǐ huà de shì xiǎo māo ma?', 'Is that a kitten you’re drawing?'],
    ['不 是， 是 一 只 鸟。', 'Bú shì, shì yì zhī niǎo.', 'No, it’s a bird.'],
    ['他 画 的 是 什么？', 'Tā huà de shì shénme?', 'What is he drawing?'],
  ),
  item(
    '意思',
    '问老师',
    [
      ['问妈妈', 'wèn māma'],
      ['问同学', 'wèn tóngxué'],
      ['问老师', 'wèn lǎoshī'],
    ],
    "The problem is a word's meaning, 意思. The suggestion is 问老师.",
    ['这 个 词 是 什么 意思？', 'Zhè ge cí shì shénme yìsi?', 'What does this word mean?'],
    [
      '我 也 不 懂， 我们 问 老师 吧。',
      'Wǒ yě bù dǒng, wǒmen wèn lǎoshī ba.',
      'I don’t understand it either. Let’s ask the teacher.',
    ],
    ['他们 要 问 谁？', 'Tāmen yào wèn shéi?', 'Whom will they ask?'],
  ),
  item(
    '左',
    '左边',
    [
      ['右边', 'yòubian'],
      ['左边', 'zuǒbian'],
      ['后面', 'hòumiàn'],
    ],
    'The right side is taken. He suggests his left side, 左边.',
    ['我 可以 坐 你 右边 吗？', 'Wǒ kěyǐ zuò nǐ yòubian ma?', 'May I sit on your right?'],
    [
      '右边 有 人 了， 请 坐 我 左 边 吧。',
      'Yòubian yǒu rén le, qǐng zuò wǒ zuǒbian ba.',
      'Someone’s on my right. Please sit on my left.',
    ],
    ['他 让 她 坐 哪 边？', 'Tā ràng tā zuò nǎbian?', 'Which side does he invite her to sit on?'],
  ),
]

// Getting around
const paper7 = [
  // Picture sentences
  item(
    '出',
    'rain',
    'rain sun snow',
    '一出门就 tells you when it happened. 下雨了 is the change in the weather.',
    [
      '我 一 出 门 就 下雨 了。',
      'Wǒ yì chū mén jiù xià yǔ le.',
      'It started raining as soon as I stepped out.',
    ],
  ),
  item(
    '酒店',
    'cups3',
    'cup cups2 cups3',
    'The room belongs to a 酒店. Count the 三个杯子 inside.',
    [
      '酒店 房间 里 有 三 个 杯子。',
      'Jiǔdiàn fángjiān li yǒu sān ge bēizi.',
      'There are three cups in the hotel room.',
    ],
  ),
  item(
    '快',
    'plane',
    'train plane taxi',
    '快 means fast. The suggestion after 我们坐 is to travel by plane.',
    [
      '飞机 比 火车 快， 我们 坐 飞机 吧。',
      'Fēijī bǐ huǒchē kuài, wǒmen zuò fēijī ba.',
      'Flying is faster than taking the train. Let’s fly.',
    ],
  ),
  item(
    '旅游',
    'shirt',
    'tv books2 shirt',
    '去中国旅游 explains the purchase. The new item is clothing, 衣服.',
    [
      '去 中国 旅游， 我 要 买 件 新 衣服。',
      'Qù Zhōngguó lǚyóu, wǒ yào mǎi jiàn xīn yīfu.',
      'I need to buy a new item of clothing for my trip to China.',
    ],
  ),
  item(
    '站',
    'clock830',
    'clock830 clock3 clock7',
    '到站 marks arrival at the station. 半 adds half an hour to 八点.',
    [
      '火车 八 点 半 到 站。',
      'Huǒchē bā diǎn bàn dào zhàn.',
      'The train arrives at the station at eight thirty.',
    ],
  ),
  // Picture dialogues, bank A
  item(
    '公交车',
    'hospital',
    'cinema home hospital bookshop school shop',
    'The bus reaches the place in the question, 医院, at the very next stop.',
    [
      '这儿 的 公交车 到 医院 吗？',
      'Zhèr de gōngjiāochē dào yīyuàn ma?',
      'Do the buses here go to the hospital?',
    ],
    ['到， 下 一 站 就 是。', 'Dào, xià yí zhàn jiù shì.', 'Yes. It’s the next stop.'],
  ),
  item(
    '下去',
    'shop',
    'cinema home hospital bookshop school shop',
    '下去 gives the direction. The place on the lower floor is a 商店.',
    ['一 楼 有 商店 吗？', 'Yì lóu yǒu shāngdiàn ma?', 'Is there a shop on the first floor?'],
    [
      '有， 你 下去 就 能 看见。',
      'Yǒu, nǐ xiàqù jiù néng kànjiàn.',
      'Yes. You’ll see it when you go down.',
    ],
  ),
  item(
    '远',
    'cinema',
    'cinema home hospital bookshop school shop',
    '不远 means nearby. They are discussing the distance to the 电影院.',
    ['电影院 离 这儿 远 吗？', 'Diànyǐngyuàn lí zhèr yuǎn ma?', 'Is the cinema far from here?'],
    [
      '不 远， 走路 五 分钟 就 到。',
      'Bù yuǎn, zǒulù wǔ fēnzhōng jiù dào.',
      'No. It’s a five-minute walk.',
    ],
  ),
  item(
    '回来',
    'home',
    'cinema home hospital bookshop school shop',
    '回来 means to come back. The destination after 到 is 家.',
    [
      '你 什么 时候 从 中国 回来？',
      'Nǐ shénme shíhou cóng Zhōngguó huílái?',
      'When will you be back from China?',
    ],
    [
      '我 明天 晚上 就 到 家 了。',
      'Wǒ míngtiān wǎnshang jiù dào jiā le.',
      'I’ll be home tomorrow evening.',
    ],
  ),
  item(
    '车站',
    'bookshop',
    'cinema home hospital bookshop school shop',
    'The station is the landmark. The place on its right is the 书店.',
    [
      '车站 旁边 有 书店 吗？',
      'Chēzhàn pángbiān yǒu shūdiàn ma?',
      'Is there a bookshop near the station?',
    ],
    [
      '有， 在 车站 的 右边。',
      'Yǒu, zài chēzhàn de yòubian.',
      'Yes, it’s to the right of the station.',
    ],
  ),
  // Picture dialogues, bank B
  item(
    '地',
    'taxi',
    'plane computer tv train taxi phone',
    '地 connects 高兴 to the way he runs. He’s heading toward a 出租车.',
    ['你 看， 他 在 做 什么？', 'Nǐ kàn, tā zài zuò shénme?', 'Look, what is he doing?'],
    [
      '他 正 高兴 地 往 出租车 那边 跑。',
      'Tā zhèng gāoxìng de wǎng chūzūchē nàbiān pǎo.',
      'He’s running happily toward the taxi.',
    ],
  ),
  item(
    '机票',
    'plane',
    'plane computer tv train taxi phone',
    '机票 is a plane ticket. 飞 confirms the way he will travel.',
    ['你 买 好 机票 了 吗？', 'Nǐ mǎi hǎo jīpiào le ma?', 'Have you bought your plane ticket?'],
    [
      '买 好 了， 明天 上午 飞。',
      'Mǎi hǎo le, míngtiān shàngwǔ fēi.',
      'Yes, I’m flying tomorrow morning.',
    ],
  ),
  item(
    '网上',
    'computer',
    'plane computer tv train taxi phone',
    '网上 describes how he bought it. 电脑 is what he bought.',
    ['你 在 网上 买 的 什么？', 'Nǐ zài wǎngshang mǎi de shénme?', 'What did you buy online?'],
    ['我 买 了 新 电脑。', 'Wǒ mǎi le xīn diànnǎo.', 'I bought a new computer.'],
  ),
  item(
    '但',
    'train',
    'plane computer tv train taxi phone',
    '但 introduces the problem with flying. The final suggestion is 火车.',
    ['我们 坐 飞机 去 吗？', 'Wǒmen zuò fēijī qù ma?', 'Are we flying there?'],
    [
      '飞机 快， 但 太 贵 了。 坐 火车 吧。',
      'Fēijī kuài, dàn tài guì le. Zuò huǒchē ba.',
      'Flying is fast, but it’s too expensive. Let’s take the train.',
    ],
  ),
  item(
    '出国',
    'phone',
    'plane computer tv train taxi phone',
    '出国 means to go abroad. 打电话 is the activity they agree on.',
    [
      '出国 了 也 要 给 我 打 电话 啊！',
      'Chūguó le yě yào gěi wǒ dǎ diànhuà a!',
      'Remember to call me even when you’re abroad!',
    ],
    [
      '好， 我 每 天 都 给 你 打。',
      'Hǎo, wǒ měi tiān dōu gěi nǐ dǎ.',
      'Of course. I’ll call you every day.',
    ],
  ),
  // Listening for detail
  item(
    '时',
    '十四时',
    [
      ['十五时', 'shíwǔ shí'],
      ['十四时', 'shísìshí'],
      ['十六时', 'shíliù shí'],
    ],
    '时 marks the hour on a timetable. 下午两点 corresponds to 十四时.',
    [
      '火车 票 上 写 的 是 十 四 时 吗？',
      'Huǒchē piào shang xiě de shì shísìshí ma?',
      'Does the train ticket say 14:00?',
    ],
    [
      '对， 就 是 下午 两 点。',
      'Duì, jiù shì xiàwǔ liǎng diǎn.',
      'Yes. That’s two in the afternoon.',
    ],
    [
      '火车 票 上 写 的 是 几 时？',
      'Huǒchē piào shang xiě de shì jǐ shí?',
      'What time is printed on the ticket?',
    ],
  ),
  item(
    '走',
    '五分钟',
    [
      ['十分钟', 'shí fēnzhōng'],
      ['五分钟', 'wǔ fēnzhōng'],
      ['十五分钟', 'shíwǔ fēnzhōng'],
    ],
    '再走五分钟 gives the time still needed. Ten minutes was the first estimate.',
    [
      '我们 还 要 走 十 分钟 吗？',
      'Wǒmen hái yào zǒu shí fēnzhōng ma?',
      'Do we still have ten minutes to walk?',
    ],
    [
      '没有 那么 远， 再 走 五 分钟 就 到 了。',
      'Méiyǒu nàme yuǎn, zài zǒu wǔ fēnzhōng jiù dào le.',
      'It’s closer than that. We’ll be there in another five minutes.',
    ],
    [
      '他们 还 要 走 多 长 时间？',
      'Tāmen hái yào zǒu duō cháng shíjiān?',
      'How much longer do they have to walk?',
    ],
  ),
  item(
    '走路',
    '走路',
    [
      ['坐车', 'zuò chē'],
      ['跑步', 'pǎobù'],
      ['走路', 'zǒulù'],
    ],
    '很近 is the reason he suggests 走路, going on foot.',
    [
      '明天 坐 车 去 书店 吧？',
      'Míngtiān zuò chē qù shūdiàn ba?',
      'Shall we go to the bookshop by car tomorrow?',
    ],
    [
      '书店 很 近， 走路 去 吧。',
      'Shūdiàn hěn jìn, zǒulù qù ba.',
      'The bookshop is very close. Let’s walk.',
    ],
    [
      '他 想 怎么 去 书店？',
      'Tā xiǎng zěnme qù shūdiàn?',
      'How does he want to go to the bookshop?',
    ],
  ),
  item(
    '为什么',
    '下雪了',
    [
      ['下雪了', 'xià xuě le'],
      ['生病了', 'shēngbìng le'],
      ['太贵了', 'tài guì le'],
    ],
    '为什么 asks for a reason. The weather outside explains his change of plans.',
    [
      '你 为什么 不 出去 玩 了？',
      'Nǐ wèi shénme bù chūqù wán le?',
      'Why aren’t you going out anymore?',
    ],
    [
      '外面 下 雪 了， 我 想 在 家 看 书。',
      'Wàimiàn xià xuě le, wǒ xiǎng zài jiā kàn shū.',
      'It’s snowing outside. I want to read at home.',
    ],
    [
      '他 为什么 想 在 家 看 书？',
      'Tā wèi shénme xiǎng zài jiā kàn shū?',
      'Why does he want to read at home?',
    ],
  ),
  item(
    '上去',
    '四楼',
    [
      ['二楼', 'èr lóu'],
      ['四楼', 'sì lóu'],
      ['一楼', 'yì lóu'],
    ],
    'The first speaker guesses 二楼. He names 四楼 before inviting her to go up.',
    ['你 要 去 二 楼 吗？', 'Nǐ yào qù èr lóu ma?', 'Are you going to the second floor?'],
    [
      '我 要 去 四 楼， 一起 上去 吧。',
      'Wǒ yào qù sì lóu, yìqǐ shàngqù ba.',
      'I’m going to the fourth floor. Let’s go up together.',
    ],
    ['他 要 上 几 楼？', 'Tā yào shàng jǐ lóu?', 'Which floor is he going up to?'],
  ),
  item(
    '进来',
    '弟弟',
    [
      ['弟弟', 'dìdi'],
      ['哥哥', 'gēge'],
      ['爸爸', 'bàba'],
    ],
    'The visitor identifies himself as 小高的弟弟. Xiao Gao is still outside.',
    [
      '请 进来。 你 是 小 高 吗？',
      'Qǐng jìnlái. Nǐ shì Xiǎo Gāo ma?',
      'Come in, please. Are you Xiao Gao?',
    ],
    [
      '我 是 他 的 弟弟， 他 在 外面。',
      'Wǒ shì tā de dìdi, tā zài wàimiàn.',
      'I’m his younger brother. He’s outside.',
    ],
    ['进来 的 是 谁？', 'Jìnlái de shì shéi?', 'Who came in?'],
  ),
  item(
    '过~351',
    '两次',
    [
      ['一次', 'yí cì'],
      ['三次', 'sān cì'],
      ['两次', 'liǎng cì'],
    ],
    '过 marks experience. 两次 counts past visits, before the future trip.',
    ['你 去 过~351 中国 吗？', 'Nǐ qù guo Zhōngguó ma?', 'Have you been to China?'],
    [
      '去 过~351 两 次， 明年 还 想 去。',
      'Qù guo liǎng cì, míngnián hái xiǎng qù.',
      'Twice. I’d like to go again next year.',
    ],
    [
      '他 去 过~351 几 次 中国？',
      'Tā qù guo jǐ cì Zhōngguó?',
      'How many times has he been to China?',
    ],
  ),
  item(
    '机场',
    '妈妈',
    [
      ['妈妈', 'māma'],
      ['爸爸', 'bàba'],
      ['妹妹', 'mèimei'],
    ],
    '爸爸不走 rules out his father. His mother is the person leaving.',
    [
      '今天 你 去 机场 送 爸爸 吗？',
      'Jīntiān nǐ qù jīchǎng sòng bàba ma?',
      'Are you going to see your father off at the airport today?',
    ],
    [
      '爸爸 不 走， 我 去 送 妈妈。',
      'Bàba bù zǒu, wǒ qù sòng māma.',
      'Dad isn’t leaving. I’m going to see Mom off.',
    ],
    ['他 去 机场 送 谁？', 'Tā qù jīchǎng sòng shéi?', 'Whom is he seeing off at the airport?'],
  ),
  item(
    '票',
    '六十元',
    [
      ['三十元', 'sānshí yuán'],
      ['九十元', 'jiǔshí yuán'],
      ['六十元', 'liùshí yuán'],
    ],
    '三十元 is for one person. The man gives the price for two as 六十元.',
    [
      '一 个 人 的 票 是 三 十 元 吗？',
      'Yí ge rén de piào shì sānshí yuán ma?',
      'Is a ticket for one person thirty yuan?',
    ],
    [
      '是， 我们 两 个 人 要 六 十 元。',
      'Shì, wǒmen liǎng ge rén yào liùshí yuán.',
      'Yes. For the two of us it’s sixty yuan.',
    ],
    [
      '两 个 人 的 票 要 多少 钱？',
      'Liǎng ge rén de piào yào duōshao qián?',
      'How much do two tickets cost altogether?',
    ],
  ),
  item(
    '洗手间',
    '一楼',
    [
      ['二楼', 'èr lóu'],
      ['一楼', 'yì lóu'],
      ['三楼', 'sān lóu'],
    ],
    '一楼 gives the floor. 往右走 is the direction to take after entering.',
    ['洗手间 在 哪儿？', 'Xǐshǒujiān zài nǎr?', 'Where’s the restroom?'],
    [
      '在 一 楼， 进 门 往 右 走。',
      'Zài yì lóu, jìn mén wǎng yòu zǒu.',
      'On the first floor. Turn right after you go in.',
    ],
    ['洗手间 在 几 楼？', 'Xǐshǒujiān zài jǐ lóu?', 'Which floor is the restroom on?'],
  ),
]

// Home and exercise
const paper8 = [
  // Picture sentences
  item('白色', 'dog', 'cat dog shirt', '白色 describes the color. 狗 identifies the animal.', [
    '我们 家 有 一 只 白色 的 狗。',
    'Wǒmen jiā yǒu yì zhī báisè de gǒu.',
    'We have a white dog at home.',
  ]),
  item(
    '门口',
    'chair',
    'chair table computer',
    '门口 means the doorway. 坐吧 is an invitation to sit on the 椅子.',
    [
      '门口 有 椅子， 你 坐 吧。',
      'Ménkǒu yǒu yǐzi, nǐ zuò ba.',
      'There’s a chair by the door. Have a seat.',
    ],
  ),
  item(
    '头',
    'water',
    'milk tea water',
    'The first part describes a headache. 水 is the drink requested.',
    [
      '我 头 有点儿 疼， 想 喝 一点儿 水。',
      'Wǒ tóu yǒudiǎnr téng, xiǎng hē yìdiǎnr shuǐ.',
      'I have a slight headache and would like some water.',
    ],
  ),
  item(
    '着',
    'apples3',
    'apples2 apples3 apple',
    '拿着 asks someone to take the fruit. 三个 tells you how many apples.',
    [
      '桌子 上 有 三 个 苹果， 你 拿 着 吧。',
      'Zhuōzi shang yǒu sān ge píngguǒ, nǐ ná zhe ba.',
      'There are three apples on the table. You can take them.',
    ],
  ),
  item(
    '经常',
    'snow',
    'rain sun snow',
    '经常 means often. 下雪 tells you which kind of weather to look for.',
    [
      '我 家 那儿 一 月 经常 下 雪。',
      'Wǒ jiā nàr yī yuè jīngcháng xià xuě.',
      'It often snows in January where I live.',
    ],
  ),
  // Picture dialogues, bank A
  item(
    '慢',
    'dog',
    'egg apple cat book dog cup',
    '走得慢 describes how the little dog walks. 它 refers back to 小狗.',
    [
      '你 家 的 小 狗 怎么 走 得 这么 慢？',
      'Nǐ jiā de xiǎo gǒu zěnme zǒu de zhème màn?',
      'Why is your dog walking so slowly?',
    ],
    ['它 今天 不 太 舒服。', 'Tā jīntiān bú tài shūfu.', 'It isn’t feeling very well today.'],
  ),
  item(
    '爷爷',
    'book',
    'egg apple cat book dog cup',
    '爷爷 is the reader. 一本书 gives the object he is reading.',
    ['爷爷 在 看 什么？', 'Yéye zài kàn shénme?', 'What’s Grandpa reading?'],
    ['一 本 中文 书。', 'Yì běn Zhōngwén shū.', 'A book in Chinese.'],
  ),
  item(
    '鸟',
    'cat',
    'egg apple cat book dog cup',
    'The bird is doing the looking. The animal after 看 is 猫.',
    ['鸟 在 看 什么？', 'Niǎo zài kàn shénme?', 'What is the bird looking at?'],
    ['在 看 那 只 猫。', 'Zài kàn nà zhī māo.', 'It’s looking at that cat.'],
  ),
  item(
    '出来',
    'egg',
    'egg apple cat book dog cup',
    '拿出来 means to take out. The speaker says 一个鸡蛋.',
    [
      '你 从 书包 里 拿 出来 的 是 什么？',
      'Nǐ cóng shūbāo li ná chūlái de shì shénme?',
      'What did you take out of your schoolbag?',
    ],
    ['是 一 个 鸡蛋， 给 你 的。', 'Shì yí ge jīdàn, gěi nǐ de.', 'It’s an egg. It’s for you.'],
  ),
  item(
    '床',
    'cup',
    'egg apple cat book dog cup',
    '床下面 gives the location. They are looking for a 杯子.',
    ['你 的 杯子 在 哪儿？', 'Nǐ de bēizi zài nǎr?', 'Where’s your cup?'],
    [
      '在 床 下面， 我 看见 了。',
      'Zài chuáng xiàmiàn, wǒ kànjiàn le.',
      'It’s under the bed. I can see it.',
    ],
  ),
  // Picture dialogues, bank B
  item(
    '出去',
    'phone',
    'phone chair shirt table tv computer',
    '出去 means to go out. The item he forgot is his 手机.',
    [
      '你 出去 怎么 不 拿 手机？',
      'Nǐ chūqù zěnme bù ná shǒujī?',
      'Why are you going out without your phone?',
    ],
    ['我 忘 了， 谢谢 你！', 'Wǒ wàng le, xièxie nǐ!', 'I forgot it. Thanks!'],
  ),
  item(
    '红色',
    'shirt',
    'phone chair shirt table tv computer',
    '红色 is a color. 穿 and 件 point to an item of clothing.',
    [
      '今天 穿 那 件 红色 的 衣服 吧？',
      'Jīntiān chuān nà jiàn hóngsè de yīfu ba?',
      'How about wearing that red item of clothing today?',
    ],
    ['好， 我 也 喜欢 红色。', 'Hǎo, wǒ yě xǐhuan hóngsè.', 'Sure. I like red too.'],
  ),
  item(
    '后面',
    'computer',
    'phone chair shirt table tv computer',
    '后面 means behind. The object the first speaker wants is a computer.',
    ['我 的 电脑 呢？', 'Wǒ de diànnǎo ne?', 'Where’s my computer?'],
    ['在 你 后面， 你 看。', 'Zài nǐ hòumiàn, nǐ kàn.', 'Behind you. Look.'],
  ),
  item(
    '所以',
    'tv',
    'phone chair shirt table tv computer',
    '所以 introduces their new plan. The object that broke is the 电视.',
    [
      '你们 怎么 不 看 电视 了？',
      'Nǐmen zěnme bú kàn diànshì le?',
      'Why aren’t you watching TV anymore?',
    ],
    [
      '电视 坏 了， 所以 我们 出去 玩。',
      'Diànshì huài le, suǒyǐ wǒmen chūqù wán.',
      'The TV broke, so we’re going out.',
    ],
  ),
  item(
    '舒服',
    'chair',
    'phone chair shirt table tv computer',
    '舒服 describes the seat. The invitation to sit points to 椅子.',
    [
      '这儿 的 椅子 坐 着 舒服 吗？',
      'Zhèr de yǐzi zuò zhe shūfu ma?',
      'Is the chair here comfortable to sit on?',
    ],
    [
      '很 舒服， 你 也 坐 坐 吧。',
      'Hěn shūfu, nǐ yě zuò zuò ba.',
      'Very comfortable. Have a seat too.',
    ],
  ),
  // Listening for detail
  item(
    '篮球',
    '星期三',
    [
      ['星期三', 'xīngqī sān'],
      ['星期二', 'xīngqī èr'],
      ['星期五', 'xīngqī wǔ'],
    ],
    'He has class on Tuesday. The day he suggests with 吧 is Wednesday.',
    [
      '明天 星期 二， 一起 打 篮球 吧。',
      'Míngtiān xīngqī èr, yìqǐ dǎ lánqiú ba.',
      'Tomorrow’s Tuesday. Let’s play basketball.',
    ],
    [
      '星期 二 我 有 课， 星期 三 吧。',
      'Xīngqī èr wǒ yǒu kè, xīngqī sān ba.',
      'I have class on Tuesday. How about Wednesday?',
    ],
    [
      '他 想 星期 几 打 篮球？',
      'Tā xiǎng xīngqī jǐ dǎ lánqiú?',
      'Which day does he want to play basketball?',
    ],
  ),
  item(
    '药',
    '饭后',
    [
      ['饭前', 'fàn qián'],
      ['早上', 'zǎoshang'],
      ['饭后', 'fàn hòu'],
    ],
    '吃完饭再 means the meal comes first. 饭后 means after the meal.',
    [
      '这 个 药 是 饭 前 吃 吗？',
      'Zhè ge yào shì fàn qián chī ma?',
      'Should I take this medicine before the meal?',
    ],
    [
      '不 是， 吃 完 饭 再 吃 药。',
      'Bú shì, chī wán fàn zài chī yào.',
      'No. Finish eating first and then take the medicine.',
    ],
    [
      '她 要 什么 时候 吃 药？',
      'Tā yào shénme shíhou chī yào?',
      'When should she take the medicine?',
    ],
  ),
  item(
    '跳舞',
    '姐姐',
    [
      ['妹妹', 'mèimei'],
      ['妈妈', 'māma'],
      ['姐姐', 'jiějie'],
    ],
    'He corrects the first speaker. 姐姐 is the dancer, and 妹妹 is at home.',
    [
      '你 妹妹 跳舞 真 好看！',
      'Nǐ mèimei tiàowǔ zhēn hǎokàn!',
      'Your younger sister dances really well!',
    ],
    [
      '那 是 我 姐姐， 妹妹 还 在 家。',
      'Nà shì wǒ jiějie, mèimei hái zài jiā.',
      'That’s my older sister. My younger sister is still at home.',
    ],
    ['谁 在 跳舞？', 'Shéi zài tiàowǔ?', 'Who is dancing?'],
  ),
  item(
    '游',
    '四十分钟',
    [
      ['二十分钟', 'èrshí fēnzhōng'],
      ['四十分钟', 'sìshí fēnzhōng'],
      ['十分钟', 'shí fēnzhōng'],
    ],
    'Add the two swims. 二十分钟 in the morning and again at night makes forty minutes.',
    [
      '你 每 天 游 多 长 时间？',
      'Nǐ měi tiān yóu duō cháng shíjiān?',
      'How long do you swim every day?',
    ],
    [
      '早上 游 二 十 分钟， 晚上 也 游 二 十 分钟。',
      'Zǎoshang yóu èrshí fēnzhōng, wǎnshang yě yóu èrshí fēnzhōng.',
      'I swim for twenty minutes in the morning and another twenty at night.',
    ],
    [
      '他 一 天 游 多 长 时间？',
      'Tā yì tiān yóu duō cháng shíjiān?',
      'How long does he swim in a day?',
    ],
  ),
  item(
    '球',
    '桌子下面',
    [
      ['桌子下面', 'zhuōzi xiàmiàn'],
      ['椅子上', 'yǐzi shang'],
      ['门后面', 'mén hòumiàn'],
    ],
    'The first speaker guesses 门后面. The answer gives 桌子下面, under the table.',
    ['球 在 门 后面 吗？', 'Qiú zài mén hòumiàn ma?', 'Is the ball behind the door?'],
    [
      '我 找 到 了， 在 桌子 下面！',
      'Wǒ zhǎo dào le, zài zhuōzi xiàmiàn!',
      'I’ve found it under the table!',
    ],
    ['球 在 哪儿？', 'Qiú zài nǎr?', 'Where’s the ball?'],
  ),
  item(
    '足球',
    '下午',
    [
      ['下午', 'xiàwǔ'],
      ['上午', 'shàngwǔ'],
      ['晚上', 'wǎnshang'],
    ],
    'The morning is for groceries. 下午再去 puts football in the afternoon.',
    [
      '你 上午 要 去 踢 足球 吗？',
      'Nǐ shàngwǔ yào qù tī zúqiú ma?',
      'Are you going to play football this morning?',
    ],
    [
      '上午 要 买 菜， 下午 再 去。',
      'Shàngwǔ yào mǎi cài, xiàwǔ zài qù.',
      'I have to shop for food this morning. I’ll go in the afternoon.',
    ],
    [
      '他 什么 时候 去 踢 足球？',
      'Tā shénme shíhou qù tī zúqiú?',
      'When will he go to play football?',
    ],
  ),
  item(
    '过',
    '在家',
    [
      ['在学校', 'zài xuéxiào'],
      ['在家', 'zài jiā'],
      ['在饭馆', 'zài fànguǎn'],
    ],
    '过生日 means to celebrate a birthday. 在家 identifies the place.',
    [
      '今年 你 在 哪儿 过 生日？',
      'Jīnnián nǐ zài nǎr guò shēngrì?',
      'Where are you celebrating your birthday this year?',
    ],
    [
      '我 想 在 家 过， 自己 做饭。',
      'Wǒ xiǎng zài jiā guò, zìjǐ zuò fàn.',
      'I’d like to celebrate at home and cook for myself.',
    ],
    [
      '他 想 在 哪儿 过 生日？',
      'Tā xiǎng zài nǎr guò shēngrì?',
      'Where would he like to celebrate his birthday?',
    ],
  ),
  item(
    '比',
    '哥哥',
    [
      ['弟弟', 'dìdi'],
      ['爸爸', 'bàba'],
      ['哥哥', 'gēge'],
    ],
    '哥哥比我快 puts the older brother first. The younger brother comes last.',
    [
      '你 和 哥哥 谁 跑 得 快？',
      'Nǐ hé gēge shéi pǎo de kuài?',
      'Who’s faster, you or your older brother?',
    ],
    [
      '哥哥 比 我 快， 我 比 弟弟 快。',
      'Gēge bǐ wǒ kuài, wǒ bǐ dìdi kuài.',
      'My older brother is faster than me, and I’m faster than my little brother.',
    ],
    [
      '他们 三 个 人 谁 跑 得 最 快？',
      'Tāmen sān ge rén shéi pǎo de zuì kuài?',
      'Which of the three runs fastest?',
    ],
  ),
  item(
    '黑色',
    '黑色',
    [
      ['黑色', 'hēisè'],
      ['白色', 'báisè'],
      ['红色', 'hóngsè'],
    ],
    'His sister owns the white schoolbag. 我的 introduces his own color, 黑色.',
    ['你 的 书包 是 白色 的 吗？', 'Nǐ de shūbāo shì báisè de ma?', 'Is your schoolbag white?'],
    [
      '白色 的 是 我 妹妹 的， 我 的 是 黑色 的。',
      'Báisè de shì wǒ mèimei de, wǒ de shì hēisè de.',
      'The white one is my little sister’s. Mine is black.',
    ],
    [
      '他 的 书包 是 什么 颜色 的？',
      'Tā de shūbāo shì shénme yánsè de?',
      'What color is his schoolbag?',
    ],
  ),
  item(
    '动',
    '手',
    [
      ['头', 'tóu'],
      ['手', 'shǒu'],
      ['眼睛', 'yǎnjing'],
    ],
    'The doctor tells her to keep still. 手 is the part of her body that hurts.',
    [
      '医生， 我 现在 可以 动 一下 吗？',
      'Yīshēng, wǒ xiànzài kěyǐ dòng yíxià ma?',
      'Doctor, can I move a little now?',
    ],
    [
      '你 的 手 还 很 疼， 别 动。',
      'Nǐ de shǒu hái hěn téng, bié dòng.',
      'Your hand still hurts a lot. Keep it still for now.',
    ],
    ['她 哪儿 疼？', 'Tā nǎr téng?', 'Where does she hurt?'],
  ),
]

// Shopping and meals
const paper9 = [
  // Picture sentences
  item(
    '花',
    'eggs3',
    'eggs2 egg eggs3',
    '花 tells you about the cost. 三个 is how many eggs were bought.',
    [
      '买 三 个 鸡蛋 花 了 六 元。',
      'Mǎi sān ge jīdàn huā le liù yuán.',
      'Three eggs cost me six yuan.',
    ],
  ),
  item(
    '万',
    'computer',
    'phone computer tv',
    '万 means ten thousand. The expensive item is a 电脑.',
    [
      '这儿 的 电脑 一 万 元， 太 贵 了。',
      'Zhèr de diànnǎo yí wàn yuán, tài guì le.',
      'A computer here costs ten thousand yuan. That’s too expensive.',
    ],
  ),
  item(
    '绿色',
    'tea',
    'tea water milk',
    '绿色 describes the clothes. Listen for 茶 after 喝 to identify the drink.',
    [
      '穿 绿色 衣服 的 人 在 喝 茶。',
      'Chuān lǜsè yīfu de rén zài hē chá.',
      'The person in green is drinking tea.',
    ],
  ),
  item(
    '裤子',
    'shirt',
    'shirt books2 phone',
    '裤子 is the rejected purchase. The speaker wants 这件衣服.',
    [
      '我 不 买 裤子， 我 想 买 这 件 衣服。',
      'Wǒ bù mǎi kùzi, wǒ xiǎng mǎi zhè jiàn yīfu.',
      'I’m not buying trousers. I’d like this item of clothing.',
    ],
  ),
  item(
    '商场',
    'taxi',
    'plane train taxi',
    '商场 is the destination. 打车 tells you the form of transport.',
    [
      '我们 打车 去 商场 买 东西 吧。',
      'Wǒmen dǎchē qù shāngchǎng mǎi dōngxi ba.',
      'Let’s take a taxi to the mall to do some shopping.',
    ],
  ),
  // Picture dialogues, bank A
  item(
    '花~358',
    'tea',
    'rice buns bread noodles dumplings tea',
    '花 here means flowers. They are in the tea that the second speaker offers.',
    ['这 茶 里 有 花~358 吗？', 'Zhè chá li yǒu huā ma?', 'Are there flowers in this tea?'],
    ['有， 你 喝 一下 吧。', 'Yǒu, nǐ hē yíxià ba.', 'Yes. Have a taste.'],
  ),
  item(
    '别',
    'rice',
    'rice buns bread noodles dumplings tea',
    '别再买 is a request to stop buying something. 米饭 identifies the food.',
    ['别 再 买 米饭 了。', 'Bié zài mǎi mǐfàn le.', 'Don’t buy any more rice.'],
    [
      '好， 家 里 还 有 很 多。',
      'Hǎo, jiā li hái yǒu hěn duō.',
      'All right. There’s still a lot at home.',
    ],
  ),
  item(
    '送',
    'bread',
    'rice buns bread noodles dumplings tea',
    '送 is the action of taking something to someone. Grandma will get 面包.',
    ['你 给 奶奶 送 什么 去？', 'Nǐ gěi nǎinai sòng shénme qù?', 'What are you taking Grandma?'],
    [
      '她 喜欢 吃 面包， 我 给 她 送 面包。',
      'Tā xǐhuan chī miànbāo, wǒ gěi tā sòng miànbāo.',
      'She likes bread, so I’m taking her some.',
    ],
  ),
  item(
    '啊',
    'noodles',
    'rice buns bread noodles dumplings tea',
    '啊 adds surprise. The long food she is reacting to is 面条儿.',
    ['好 长 的 面条儿 啊！', 'Hǎo cháng de miàntiáor a!', 'What long noodles!'],
    [
      '今天 是 你 的 生日， 多 吃 一点儿 吧。',
      'Jīntiān shì nǐ de shēngrì, duō chī yìdiǎnr ba.',
      'It’s your birthday today. Have some more.',
    ],
  ),
  item(
    '肉',
    'buns',
    'rice buns bread noodles dumplings tea',
    '肉 means meat. The question is about the filling in a 包子.',
    [
      '这 个 包子 里 有 肉 吗？',
      'Zhè ge bāozi li yǒu ròu ma?',
      'Is there meat in this steamed bun?',
    ],
    ['没有， 里面 都 是 菜。', 'Méiyǒu, lǐmiàn dōu shì cài.', 'No, it’s all vegetables inside.'],
  ),
  // Picture dialogues, bank B
  item(
    '这样',
    'cups2',
    'clock7 books3 clock3 apples2 cups2 clock830',
    '这样的 means like these. 两个 is the number of cups he wants.',
    ['你 要 这样 的 杯子 吗？', 'Nǐ yào zhèyàng de bēizi ma?', 'Would you like cups like these?'],
    ['对， 请 给 我 两 个。', 'Duì, qǐng gěi wǒ liǎng ge.', 'Yes. Two, please.'],
  ),
  item(
    '拿',
    'books3',
    'clock7 books3 clock3 apples2 cups2 clock830',
    '拿 means to take. 三本 and 都 together mean all three books.',
    ['你 要 拿 哪些 书？', 'Nǐ yào ná nǎxiē shū?', 'Which books do you want to take?'],
    [
      '桌子 上 的 三 本 我 都 要。',
      'Zhuōzi shang de sān běn wǒ dōu yào.',
      'I want all three on the table.',
    ],
  ),
  item(
    '不好意思',
    'clock830',
    'clock7 books3 clock3 apples2 cups2 clock830',
    '不好意思 politely introduces the question. 八点半 is 8:30.',
    [
      '不好意思， 现在 几 点 了？',
      'Bù hǎoyìsi, xiànzài jǐ diǎn le?',
      'Excuse me, what time is it now?',
    ],
    [
      '八 点 半， 你 的 车 快 来 了。',
      'Bā diǎn bàn, nǐ de chē kuài lái le.',
      'Eight thirty. Your ride will be here soon.',
    ],
  ),
  item(
    '手表',
    'clock3',
    'clock7 books3 clock3 apples2 cups2 clock830',
    'The picture shows the watch. 还是三点 means it still shows three.',
    ['你 的 手表 坏 了 吗？', 'Nǐ de shǒubiǎo huài le ma?', 'Is your watch broken?'],
    [
      '对， 都 五 点 了， 它 还 是 三 点。',
      'Duì, dōu wǔ diǎn le, tā hái shì sān diǎn.',
      'Yes. It’s five already, but it still says three.',
    ],
  ),
  item(
    '忘',
    'apples2',
    'clock7 books3 clock3 apples2 cups2 clock830',
    '别忘了 is a reminder. 两个苹果 describes what he bought.',
    [
      '别 忘 了 给 孩子 买 水果。',
      'Bié wàng le gěi háizi mǎi shuǐguǒ.',
      'Don’t forget to buy some fruit for the children.',
    ],
    [
      '我 已经 买 了 两 个 苹果。',
      'Wǒ yǐjīng mǎi le liǎng ge píngguǒ.',
      'I’ve already bought two apples.',
    ],
  ),
  // Listening for detail
  item(
    '笔',
    '五元',
    [
      ['十元', 'shí yuán'],
      ['五元', 'wǔ yuán'],
      ['十五元', 'shíwǔ yuán'],
    ],
    '十元 goes with the notebooks. The price after 笔 is 五元.',
    [
      '本子 和 笔 都 是 十 元 吗？',
      'Běnzi hé bǐ dōu shì shí yuán ma?',
      'Are the notebooks and pens both ten yuan each?',
    ],
    [
      '本子 十 元， 笔 五 元。',
      'Běnzi shí yuán, bǐ wǔ yuán.',
      'Notebooks are ten yuan, pens are five.',
    ],
    ['笔 多少 钱？', 'Bǐ duōshao qián?', 'How much is the pen?'],
  ),
  item(
    '一起',
    '同学',
    [
      ['同学', 'tóngxué'],
      ['哥哥', 'gēge'],
      ['爸爸', 'bàba'],
    ],
    'His brother is at work. The person after 和 in the reply is 同学.',
    [
      '你 和 哥哥 一起 去 买 书 吗？',
      'Nǐ hé gēge yìqǐ qù mǎi shū ma?',
      'Are you going to buy books with your older brother?',
    ],
    [
      '他 在 上班， 我 和 同学 一起 去。',
      'Tā zài shàngbān, wǒ hé tóngxué yìqǐ qù.',
      'He’s at work. I’m going with a classmate.',
    ],
    [
      '谁 和 他 一起 去 买 书？',
      'Shéi hé tā yìqǐ qù mǎi shū?',
      'Who’s going with him to buy books?',
    ],
  ),
  item(
    '条',
    '三条',
    [
      ['三条', 'sān tiáo'],
      ['两条', 'liǎng tiáo'],
      ['一条', 'yì tiáo'],
    ],
    '条 counts trousers. Include the two for him and the pair for his brother.',
    [
      '你 买 了 两 条 裤子 吗？',
      'Nǐ mǎi le liǎng tiáo kùzi ma?',
      'Did you buy two pairs of trousers?',
    ],
    [
      '给 我 自己 买 了 两 条， 还 给 弟弟 买 了 一 条。',
      'Gěi wǒ zìjǐ mǎi le liǎng tiáo, hái gěi dìdi mǎi le yì tiáo.',
      'I bought two for myself and another pair for my little brother.',
    ],
    ['他 买 了 几 条 裤子？', 'Tā mǎi le jǐ tiáo kùzi?', 'How many pairs of trousers did he buy?'],
  ),
  item(
    '颜色',
    '绿色',
    [
      ['白色', 'báisè'],
      ['绿色', 'lǜsè'],
      ['黑色', 'hēisè'],
    ],
    'Listen for 没有 in the question. He places 绿色 after 没有 in his reply.',
    [
      '这 件 衣服 有 哪些 颜色？',
      'Zhè jiàn yīfu yǒu nǎxiē yánsè?',
      'What colors does this come in?',
    ],
    [
      '有 白色 和 黑色， 没有 绿色。',
      'Yǒu báisè hé hēisè, méiyǒu lǜsè.',
      'We have white and black, but no green.',
    ],
    [
      '这 件 衣服 没有 什么 颜色？',
      'Zhè jiàn yīfu méiyǒu shénme yánsè?',
      'Which color isn’t available?',
    ],
  ),
  item(
    '身体',
    '多休息',
    [
      ['多吃肉', 'duō chī ròu'],
      ['多跑步', 'duō pǎobù'],
      ['多休息', 'duō xiūxi'],
    ],
    '身体 means health here. 多休息 is the advice that follows 让我.',
    ['你 今天 身体 怎么样？', 'Nǐ jīntiān shēntǐ zěnmeyàng?', 'How are you feeling today?'],
    [
      '还 有点儿 累， 医生 让 我 多 休息。',
      'Hái yǒudiǎnr lèi, yīshēng ràng wǒ duō xiūxi.',
      'Still a little tired. The doctor told me to get more rest.',
    ],
    ['医生 让 他 做 什么？', 'Yīshēng ràng tā zuò shénme?', 'What did the doctor tell him to do?'],
  ),
  item(
    '奶茶',
    '热的',
    [
      ['冷的', 'lěng de'],
      ['热的', 'rè de'],
      ['都不要', 'dōu búyào'],
    ],
    '冷 describes the weather outside. 热的 is his drink order.',
    [
      '你 要 热 的 奶茶 还是 冷 的？',
      'Nǐ yào rè de nǎichá háishi lěng de?',
      'Would you like your milk tea hot or cold?',
    ],
    [
      '外面 太 冷 了， 给 我 热 的 吧。',
      'Wàimiàn tài lěng le, gěi wǒ rè de ba.',
      'It’s so cold outside. I’ll have a hot one.',
    ],
    [
      '他 要 热 的 奶茶 还是 冷 的？',
      'Tā yào rè de nǎichá háishi lěng de?',
      'Would he like his milk tea hot or cold?',
    ],
  ),
  item(
    '跟',
    '妻子',
    [
      ['同学', 'tóngxué'],
      ['老师', 'lǎoshī'],
      ['妻子', 'qīzi'],
    ],
    '跟 introduces a companion. 妻子 means wife.',
    [
      '你 星期天 跟 谁 去 看 电影？',
      'Nǐ xīngqītiān gēn shéi qù kàn diànyǐng?',
      'Who are you going to the movies with on Sunday?',
    ],
    [
      '跟 我 妻子， 她 已经 买 好 票 了。',
      'Gēn wǒ qīzi, tā yǐjīng mǎi hǎo piào le.',
      'My wife. She’s already bought the tickets.',
    ],
    [
      '他 跟 谁 去 看 电影？',
      'Tā gēn shéi qù kàn diànyǐng?',
      'Who will go to the movies with him?',
    ],
  ),
  item(
    '饭馆',
    '学校旁边',
    [
      ['学校旁边', 'xuéxiào pángbiān'],
      ['车站后面', 'chēzhàn hòumiàn'],
      ['商场里', 'shāngchǎng li'],
    ],
    'He rejects 商场里. 学校旁边 places the restaurant beside the school.',
    [
      '你 说 的 饭馆 在 商场 里 吗？',
      'Nǐ shuō de fànguǎn zài shāngchǎng li ma?',
      'Is the restaurant you mentioned in the mall?',
    ],
    [
      '不 在， 就 在 学校 旁边。',
      'Bú zài, jiù zài xuéxiào pángbiān.',
      'No. It’s right next to the school.',
    ],
    ['饭馆 在 哪儿？', 'Fànguǎn zài nǎr?', 'Where’s the restaurant?'],
  ),
  item(
    '最',
    '鱼',
    [
      ['鸡蛋', 'jīdàn'],
      ['鱼', 'yú'],
      ['肉', 'ròu'],
    ],
    '最喜欢 identifies a favorite even though he likes both foods.',
    [
      '鱼 和 肉 你 都 喜欢 吃 吗？',
      'Yú hé ròu nǐ dōu xǐhuan chī ma?',
      'Do you like both fish and meat?',
    ],
    [
      '都 喜欢， 但是 我 最 喜欢 吃 鱼。',
      'Dōu xǐhuan, dànshì wǒ zuì xǐhuan chī yú.',
      'I like both, but fish is my favorite.',
    ],
    ['他 最 喜欢 吃 什么？', 'Tā zuì xǐhuan chī shénme?', 'What does he like eating most?'],
  ),
  item(
    '红茶',
    '两个杯子',
    [
      ['三个杯子', 'sān ge bēizi'],
      ['一个杯子', 'yí ge bēizi'],
      ['两个杯子', 'liǎng ge bēizi'],
    ],
    'Two cups contain 红茶, black tea. The third holds water.',
    [
      '桌子 上 有 三 个 杯子， 里面 都 是 红茶 吗？',
      'Zhuōzi shang yǒu sān ge bēizi, lǐmiàn dōu shì hóngchá ma?',
      'There are three cups on the table. Are they all filled with black tea?',
    ],
    [
      '两 个 是 红茶， 一 个 是 水。',
      'Liǎng ge shì hóngchá, yí ge shì shuǐ.',
      'Two have black tea and one has water.',
    ],
    ['几 个 杯子 里 有 红茶？', 'Jǐ ge bēizi li yǒu hóngchá?', 'How many cups contain black tea?'],
  ),
]

// A week with friends
const paper10 = [
  // Picture sentences
  item('外面', 'snow', 'snow rain sun', '外面 means outside. 雪真大 describes heavy snow.', [
    '快 看， 外面 的 雪 真 大！',
    'Kuài kàn, wàimiàn de xuě zhēn dà!',
    'Look, it’s snowing so heavily outside!',
  ]),
  item(
    '小时候',
    'cat',
    'dog cat apple',
    '小时候 takes us back to childhood. The playmate was a little cat.',
    [
      '我 小时候 最 喜欢 和 小 猫 玩。',
      'Wǒ xiǎoshíhou zuì xǐhuan hé xiǎo māo wán.',
      'As a child I loved playing with kittens.',
    ],
  ),
  item(
    '从小',
    'milk',
    'tea water milk',
    '从小 means since childhood. 牛奶 is the drink he has always liked.',
    [
      '他 从小 就 喜欢 喝 牛奶。',
      'Tā cóngxiǎo jiù xǐhuan hē niúnǎi.',
      'He’s liked drinking milk since he was little.',
    ],
  ),
  item('爱好', 'book', 'computer book tv', '爱好 introduces a hobby. 看书 means to read a book.', [
    '她 的 爱好 是 看 书。',
    'Tā de àihào shì kàn shū.',
    'Her hobby is reading books.',
  ]),
  item(
    '包',
    'phone',
    'phone cup egg',
    '包里 gives the location. The object in the bag is a 手机.',
    [
      '我 的 手机 在 妈妈 的 包 里。',
      'Wǒ de shǒujī zài māma de bāo li.',
      'My phone is in Mom’s bag.',
    ],
  ),
  // Picture dialogues, bank A
  item(
    '跑步',
    'school',
    'school cinema shop hospital bookshop home',
    '跑步 is their activity. The suggestion after 去 is 学校.',
    [
      '明天 早上 我们 去 哪儿 跑步？',
      'Míngtiān zǎoshang wǒmen qù nǎr pǎobù?',
      'Where shall we go running tomorrow morning?',
    ],
    [
      '去 学校 吧， 那儿 人 少。',
      'Qù xuéxiào ba, nàr rén shǎo.',
      'Let’s go to school. There won’t be many people there.',
    ],
  ),
  item(
    '疼',
    'hospital',
    'school cinema shop hospital bookshop home',
    '头疼 means a headache. He tells her he went to the 医院.',
    [
      '你 今天 怎么 没有 来 上课？',
      'Nǐ jīntiān zěnme méiyǒu lái shàngkè?',
      'Why didn’t you come to class today?',
    ],
    [
      '我 头 疼， 去 医院 看病 了。',
      'Wǒ tóu téng, qù yīyuàn kànbìng le.',
      'I had a headache and went to the hospital to see a doctor.',
    ],
  ),
  item(
    '门票',
    'cinema',
    'school cinema shop hospital bookshop home',
    '门票 gives the first clue. The meeting place is the cinema entrance.',
    ['门票 在 你 那儿 吗？', 'Ménpiào zài nǐ nàr ma?', 'Do you have the tickets?'],
    [
      '在， 我 在 电影院 门口 等 你。',
      'Zài, wǒ zài diànyǐngyuàn ménkǒu děng nǐ.',
      'Yes. I’m waiting for you outside the cinema.',
    ],
  ),
  item(
    '奶奶',
    'home',
    'school cinema shop hospital bookshop home',
    'The grandmother is teaching someone to cook. 在家 states her location.',
    ['你 奶奶 现在 在 哪儿？', 'Nǐ nǎinai xiànzài zài nǎr?', 'Where’s your grandmother now?'],
    [
      '她 在 家 教 我 妹妹 做饭。',
      'Tā zài jiā jiāo wǒ mèimei zuò fàn.',
      'She’s at home teaching my little sister to cook.',
    ],
  ),
  item(
    '开学',
    'bookshop',
    'school cinema shop hospital bookshop home',
    '开学 means the start of term. 书店 names his destination.',
    [
      '快 开学 了， 你 要 去 哪儿？',
      'Kuài kāixué le, nǐ yào qù nǎr?',
      'School starts soon. Where are you going?',
    ],
    [
      '去 书店 买 汉语 书。',
      'Qù shūdiàn mǎi Hànyǔ shū.',
      'To the bookshop to buy Chinese textbooks.',
    ],
  ),
  // Picture dialogues, bank B
  item(
    '考试',
    'clock3',
    'clock3 eggs2 apples3 clock830 books2 cups3',
    '三点 is the starting time. 一小时 tells you how much longer to wait.',
    [
      '今天 的 考试 几 点 开始？',
      'Jīntiān de kǎoshì jǐ diǎn kāishǐ?',
      'What time does today’s exam start?',
    ],
    [
      '下午 三 点， 还 有 一 个 小时。',
      'Xiàwǔ sān diǎn, hái yǒu yí ge xiǎoshí.',
      'At three in the afternoon. There’s an hour left.',
    ],
  ),
  item(
    '洗',
    'apples3',
    'clock3 eggs2 apples3 clock830 books2 cups3',
    '洗 means to wash. 三个苹果 is the fruit in the question.',
    [
      '这 三 个 苹果 要 洗 吗？',
      'Zhè sān ge píngguǒ yào xǐ ma?',
      'Do these three apples need washing?',
    ],
    [
      '我 已经 洗 好 了， 吃 吧。',
      'Wǒ yǐjīng xǐ hǎo le, chī ba.',
      'I’ve already washed them. Help yourself.',
    ],
  ),
  item(
    '书包',
    'books2',
    'clock3 eggs2 apples3 clock830 books2 cups3',
    'The schoolbag holds 两本中文书. Listen for the number attached to 书.',
    ['你 书包 里 是 什么？', 'Nǐ shūbāo li shì shénme?', 'What’s in your schoolbag?'],
    [
      '两 本 中文 书 和 一 个 本子。',
      'Liǎng běn Zhōngwén shū hé yí ge běnzi.',
      'Two Chinese books and a notebook.',
    ],
  ),
  item(
    '自己',
    'eggs2',
    'clock3 eggs2 apples3 clock830 books2 cups3',
    '自己 asks who cooked. The reply gives the food and its quantity, 两个鸡蛋.',
    ['早饭 你 自己 做 的 吗？', 'Zǎofàn nǐ zìjǐ zuò de ma?', 'Did you make breakfast yourself?'],
    ['对， 我 做 了 两 个 鸡蛋。', 'Duì, wǒ zuò le liǎng ge jīdàn.', 'Yes, I cooked two eggs.'],
  ),
  item(
    '旁边',
    'cups3',
    'clock3 eggs2 apples3 clock830 books2 cups3',
    '旁边 locates the chair. The objects on it are 三个新杯子.',
    [
      '桌子 旁边 的 椅子 上 有 什么？',
      'Zhuōzi pángbiān de yǐzi shang yǒu shénme?',
      'What’s on the chair next to the table?',
    ],
    ['有 三 个 新 杯子。', 'Yǒu sān ge xīn bēizi.', 'Three new cups.'],
  ),
  // Listening for detail
  item(
    '次',
    '三次',
    [
      ['三次', 'sān cì'],
      ['两次', 'liǎng cì'],
      ['五次', 'wǔ cì'],
    ],
    '次 counts occurrences. 三次 goes with swimming and 两次 with running.',
    [
      '你 每 周 游泳 几 次？',
      'Nǐ měi zhōu yóuyǒng jǐ cì?',
      'How many times do you swim each week?',
    ],
    [
      '我 每 周 游泳 三 次， 跑步 两 次。',
      'Wǒ měi zhōu yóuyǒng sān cì, pǎobù liǎng cì.',
      'I swim three times a week and run twice.',
    ],
    ['他 每 周 游泳 几 次？', 'Tā měi zhōu yóuyǒng jǐ cì?', 'How many times a week does he swim?'],
  ),
  item(
    '告诉',
    '星期六',
    [
      ['星期五', 'xīngqī wǔ'],
      ['星期天', 'xīngqītiān'],
      ['星期六', 'xīngqī liù'],
    ],
    '告诉我 is a request for information. He is free on 星期 六.',
    [
      '请 告诉 我， 你 什么 时候 有 时间？',
      'Qǐng gàosu wǒ, nǐ shénme shíhou yǒu shíjiān?',
      'Please tell me when you’re free.',
    ],
    [
      '星期 六 有 时间， 星期天 要 上班。',
      'Xīngqī liù yǒu shíjiān, xīngqītiān yào shàngbān.',
      'I’m free on Saturday. I have to work on Sunday.',
    ],
    ['他 星期 几 有 时间？', 'Tā xīngqī jǐ yǒu shíjiān?', 'What day is he free?'],
  ),
  item(
    '帮忙',
    '做饭',
    [
      ['买菜', 'mǎi cài'],
      ['洗衣服', 'xǐ yīfu'],
      ['做饭', 'zuò fàn'],
    ],
    'His father buys the groceries. The task he shares with his mother is 做饭.',
    [
      '你 在 家 帮忙 做 什么？',
      'Nǐ zài jiā bāngmáng zuò shénme?',
      'What do you help with at home?',
    ],
    [
      '爸爸 去 买 菜， 我 帮 妈妈 做饭。',
      'Bàba qù mǎi cài, wǒ bāng māma zuò fàn.',
      'Dad goes shopping for food. I help Mom cook.',
    ],
    ['他 帮 妈妈 做 什么？', 'Tā bāng māma zuò shénme?', 'What does he help his mother do?'],
  ),
  item(
    '外国',
    '女朋友',
    [
      ['老师', 'lǎoshī'],
      ['女朋友', 'nǚpéngyou'],
      ['同学', 'tóngxué'],
    ],
    '外国 describes where she is from. He introduces her as his 女朋友.',
    [
      '这 位 外国 女士 是 你 的 老师 吗？',
      'Zhè wèi wàiguó nǚshì shì nǐ de lǎoshī ma?',
      'Is this lady from abroad your teacher?',
    ],
    [
      '她 是 我 的 女朋友， 我们 在 中国 认识 的。',
      'Tā shì wǒ de nǚpéngyou, wǒmen zài Zhōngguó rènshi de.',
      'She’s my girlfriend. We met in China.',
    ],
    ['这 位 女士 是 他 的 谁？', 'Zhè wèi nǚshì shì tā de shéi?', 'Who is this woman to him?'],
  ),
  item(
    '踢',
    '弟弟',
    [
      ['爸爸', 'bàba'],
      ['哥哥', 'gēge'],
      ['弟弟', 'dìdi'],
    ],
    '踢 is the verb for playing football. 是我弟弟教我的 identifies his teacher.',
    [
      '你 爸爸 教 你 踢 足球 吗？',
      'Nǐ bàba jiāo nǐ tī zúqiú ma?',
      'Does your dad teach you to play football?',
    ],
    [
      '我 爸爸 不 会 踢， 是 我 弟弟 教 我 的。',
      'Wǒ bàba bú huì tī, shì wǒ dìdi jiāo wǒ de.',
      'My dad can’t play. My younger brother taught me.',
    ],
    ['谁 教 他 踢 足球？', 'Shéi jiāo tā tī zúqiú?', 'Who taught him to play football?'],
  ),
  item(
    '题',
    '第三题',
    [
      ['第一题', 'dì yī tí'],
      ['第二题', 'dì èr tí'],
      ['第三题', 'dì sān tí'],
    ],
    '都会 refers to the first two questions. He says 第三题 before 不会做.',
    [
      '第 一 题 和 第 二 题 你 都 会 做 吗？',
      'Dì yī tí hé dì èr tí nǐ dōu huì zuò ma?',
      'Can you do the first two questions?',
    ],
    [
      '都 会， 第 三 题 我 不 会 做。',
      'Dōu huì, dì sān tí wǒ bú huì zuò.',
      'Yes, both. I can’t do the third question.',
    ],
    ['他 哪 一 题 不 会 做？', 'Tā nǎ yì tí bú huì zuò?', 'Which question can’t he do?'],
  ),
  item(
    '近',
    '很近',
    [
      ['很近', 'hěn jìn'],
      ['很远', 'hěn yuǎn'],
      ['有点儿远', 'yǒudiǎnr yuǎn'],
    ],
    '很近 means very close. A two-minute walk supports that answer.',
    [
      '你 新 家 离 公司 远 吗？',
      'Nǐ xīn jiā lí gōngsī yuǎn ma?',
      'Is your new home far from work?',
    ],
    [
      '很 近， 走 两 分钟 就 到 了。',
      'Hěn jìn, zǒu liǎng fēnzhōng jiù dào le.',
      'Very close. I can walk there in two minutes.',
    ],
    [
      '他 家 离 公司 远 不 远？',
      'Tā jiā lí gōngsī yuǎn bù yuǎn?',
      'How far is his home from work?',
    ],
  ),
  item(
    '因为',
    '太忙了',
    [
      ['太冷了', 'tài lěng le'],
      ['太忙了', 'tài máng le'],
      ['生病了', 'shēngbìng le'],
    ],
    '因为 signals a reason. He describes how busy he was at work.',
    [
      '你 昨天 怎么 没有 给 我 打电话？',
      'Nǐ zuótiān zěnme méiyǒu gěi wǒ dǎ diànhuà?',
      'Why didn’t you call me yesterday?',
    ],
    [
      '因为 我 太 忙 了， 晚上 十 点 还 在 工作。',
      'Yīnwèi wǒ tài máng le, wǎnshang shí diǎn hái zài gōngzuò.',
      'Because I was so busy. I was still working at ten at night.',
    ],
    ['他 为什么 没有 打电话？', 'Tā wèi shénme méiyǒu dǎ diànhuà?', 'Why didn’t he call?'],
  ),
  item(
    '准备',
    '打车',
    [
      ['打车', 'dǎchē'],
      ['坐地铁', 'zuò dìtiě'],
      ['坐公交车', 'zuò gōngjiāochē'],
    ],
    '准备 marks his plan. 打车 is to take a taxi.',
    [
      '明天 准备 怎么 去 机场？',
      'Míngtiān zhǔnbèi zěnme qù jīchǎng?',
      'How are you planning to get to the airport tomorrow?',
    ],
    [
      '我 准备 和 同学 一起 打车 去。',
      'Wǒ zhǔnbèi hé tóngxué yìqǐ dǎchē qù.',
      'I’m planning to share a taxi with a classmate.',
    ],
    [
      '他 准备 怎么 去 机场？',
      'Tā zhǔnbèi zěnme qù jīchǎng?',
      'How does he plan to get to the airport?',
    ],
  ),
  item(
    '过年',
    '过年',
    [
      ['生日', 'shēngrì'],
      ['过年', 'guònián'],
      ['开学', 'kāixué'],
    ],
    'The greeting 过年好 marks New Year. The tea is a gift for Grandpa.',
    [
      '过年 好！ 你 也 来 看 爷爷 啊？',
      'Guònián hǎo! Nǐ yě lái kàn yéye a?',
      'Happy New Year! Are you visiting Grandpa too?',
    ],
    [
      '对， 我 还 给 他 买 了 他 爱 喝 的 茶。',
      'Duì, wǒ hái gěi tā mǎi le tā ài hē de chá.',
      'Yes. I also bought him his favorite tea.',
    ],
    ['今天 他们 在 过 什么？', 'Jīntiān tāmen zài guò shénme?', 'What are they celebrating today?'],
  ),
]

export const listeningTwoExtra = [paper6, paper7, paper8, paper9, paper10]
