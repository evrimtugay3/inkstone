// Original listening papers. Each script is split at the boundaries of local
// recordings. A line break separates turns and the final recorded question.
// The answer stays beside the script and is resolved against the option text.
export function item(focus, key, options, explanation, ...lines) {
  const choices =
    typeof options === 'string'
      ? options.split(' ').map((text) => ({ text, py: '' }))
      : options.map(([text, py]) => ({ text, py }))
  return {
    prompt: lines.map(([cn]) => cn.replaceAll(' ', '').replace(/~\d+/g, '')).join('\n'),
    py: lines.map(([, py]) => py).join('\n'),
    english: lines.map(([, , en]) => en).join('\n'),
    choices,
    answer: choices.findIndex((opt) => opt.text === key),
    explanation,
    focus,
    audio: lines.map(([cn]) => cn.split(/[\s\p{P}]+/u).filter(Boolean)),
  }
}

const firstBank1 = 'hospital shop school bookshop cinema home'
const secondBank1 = 'tea milk rice water eggs2 noodles'
const paper1 = [
  // Sentences and pictures
  item(
    '打车',
    'taxi',
    'train taxi plane',
    '打车 means to take a taxi. 回 家 tells you where they are going.',
    [
      '下雨 了， 我们 打车 回 家 吧。',
      'Xià yǔ le, wǒmen dǎchē huí jiā ba.',
      'It’s raining. Let’s take a taxi home.',
    ],
  ),
  item(
    '晴',
    'sun',
    'sun rain snow',
    '昨天 introduces yesterday’s rain. 晴 describes the weather today.',
    [
      '昨天 下雨， 今天 晴 了。',
      'Zuótiān xià yǔ, jīntiān qíng le.',
      'It rained yesterday, but today it’s sunny.',
    ],
  ),
  item(
    '书包',
    'books3',
    'books2 book books3',
    '书包 tells you where to look. 三本 gives the number of books.',
    [
      '她 的 书包 里 有 三 本 书。',
      'Tā de shūbāo li yǒu sān běn shū.',
      'There are three books in her schoolbag.',
    ],
  ),
  item(
    '快要',
    'clock830',
    'clock7 clock830 clock3',
    '半 adds half an hour to 八点. 快要 says class will start soon.',
    [
      '八 点 半 了， 快要 上课 了。',
      'Bā diǎn bàn le, kuàiyào shàngkè le.',
      'It’s half past eight. Class is about to start.',
    ],
  ),
  item(
    '奶奶',
    'dumplings',
    'buns bread dumplings',
    '奶奶做的 tells you who cooked. The food after 的 is 饺子, dumplings.',
    [
      '我 最 喜欢 吃 奶奶 做 的 饺子。',
      'Wǒ zuì xǐhuan chī nǎinai zuò de jiǎozi.',
      'My favorite food is the dumplings Grandma makes.',
    ],
  ),
  // Dialogue matching
  item(
    '门票',
    'cinema',
    firstBank1,
    '门票 means admission tickets. 看电影 identifies the cinema.',
    ['你 买 好 门票 了 吗？', 'Nǐ mǎi hǎo ménpiào le ma?', 'Have you bought the tickets?'],
    [
      '买 好 了， 我们 去 看 电影 吧。',
      'Mǎi hǎo le, wǒmen qù kàn diànyǐng ba.',
      'Yes, let’s go see the movie.',
    ],
  ),
  item(
    '教',
    'school',
    firstBank1,
    '教中文 means teaching Chinese, and 小学 specifies a school.',
    ['你 妈妈 在 哪儿 工作？', 'Nǐ māma zài nǎr gōngzuò?', 'Where does your mom work?'],
    [
      '她 在 小学 教 中文。',
      'Tā zài xiǎoxué jiāo Zhōngwén.',
      'She teaches Chinese at a primary school.',
    ],
  ),
  item(
    '疼',
    'hospital',
    firstBank1,
    'The second speaker still has a headache and says 去医院, go to the hospital.',
    ['你 头 还 疼 吗？', 'Nǐ tóu hái téng ma?', 'Does your head still hurt?'],
    ['疼， 我 现在 去 医院。', 'Téng, wǒ xiànzài qù yīyuàn.', 'Yes, I’m going to the hospital now.'],
  ),
  item(
    '回去',
    'home',
    firstBank1,
    '已经回家了 means the speaker has reached home. 回去 refers to going back to work.',
    ['你 还 在 公司 吗？', 'Nǐ hái zài gōngsī ma?', 'Are you still at work?'],
    [
      '我 已经 回 家 了， 今天 不 回去 了。',
      'Wǒ yǐjīng huí jiā le, jīntiān bù huíqù le.',
      'I’m already home. I’m not going back today.',
    ],
  ),
  item(
    '旁边',
    'bookshop',
    firstBank1,
    '旁边 locates the shop next to the school. 书店 names the place.',
    [
      '学校 旁边 是 什么 店？',
      'Xuéxiào pángbiān shì shénme diàn?',
      'What kind of shop is next to the school?',
    ],
    [
      '是 书店， 我 经常 在 那里 买 书。',
      'Shì shūdiàn, wǒ jīngcháng zài nàlǐ mǎi shū.',
      'It’s a bookshop. I often buy books there.',
    ],
  ),
  item(
    '跑步',
    'water',
    secondBank1,
    '水 is water. 就好 tells you the speaker needs nothing else.',
    [
      '你 去 跑步 了， 想 喝 什么？',
      'Nǐ qù pǎobù le, xiǎng hē shénme?',
      'You went for a run. What would you like to drink?',
    ],
    ['一点儿 水 就 好。', 'Yìdiǎnr shuǐ jiù hǎo.', 'Just a little water.'],
  ),
  item(
    '绿茶',
    'tea',
    secondBank1,
    '不喝 turns down coffee. The second speaker prefers 绿茶.',
    ['你 喝 咖啡 吗？', 'Nǐ hē kāfēi ma?', 'Do you drink coffee?'],
    ['不 喝， 我 喜欢 绿茶。', 'Bù hē, wǒ xǐhuan lǜchá.', 'No, I like green tea.'],
  ),
  item(
    '每',
    'eggs2',
    secondBank1,
    '每天 means every day. 两个鸡蛋 gives both the food and the number.',
    [
      '你 每 天 早饭 吃 什么？',
      'Nǐ měitiān zǎofàn chī shénme?',
      'What do you have for breakfast every day?',
    ],
    ['我 吃 两 个 鸡蛋。', 'Wǒ chī liǎng ge jīdàn.', 'I have two eggs.'],
  ),
  item(
    '面',
    'noodles',
    secondBank1,
    '面 here names a dish. The speaker made the noodles the listener likes.',
    ['今天 中午 吃 什么？', 'Jīntiān zhōngwǔ chī shénme?', 'What’s for lunch today?'],
    ['我 做 了 你 爱 吃 的 面。', 'Wǒ zuò le nǐ ài chī de miàn.', 'I made your favorite noodles.'],
  ),
  item(
    '饭馆',
    'rice',
    secondBank1,
    '米饭 is the dish being discussed. 还想吃一些 means the diner wants more.',
    [
      '这 家 饭馆 的 米饭 怎么样？',
      'Zhè jiā fànguǎn de mǐfàn zěnmeyàng?',
      'How’s the rice at this restaurant?',
    ],
    [
      '很 好吃， 我 还 想 吃 一些。',
      'Hěn hǎochī, wǒ hái xiǎng chī yìxiē.',
      'It’s delicious. I’d like some more.',
    ],
  ),
  // Dialogue and spoken question
  item(
    '近',
    '学校',
    [
      ['学校', 'xuéxiào'],
      ['医院', 'yīyuàn'],
      ['车站', 'chēzhàn'],
    ],
    '学校 is the place named in the question. The short walk confirms it is nearby.',
    ['你 家 离 学校 远 吗？', 'Nǐ jiā lí xuéxiào yuǎn ma?', 'Is your home far from school?'],
    [
      '很 近， 走路 五 分钟 就 到 了。',
      'Hěn jìn, zǒulù wǔ fēnzhōng jiù dào le.',
      'It’s close. It’s only a five-minute walk.',
    ],
    ['他 家 离 哪儿 很 近？', 'Tā jiā lí nǎr hěn jìn?', 'What is his home close to?'],
  ),
  item(
    '开始',
    '九点',
    [
      ['七点', 'qī diǎn'],
      ['八点', 'bā diǎn'],
      ['九点', 'jiǔ diǎn'],
    ],
    '八点 is the arrival time. 九点开始 gives the actual start.',
    ['考试 八 点 开始 吗？', 'Kǎoshì bā diǎn kāishǐ ma?', 'Does the exam start at eight?'],
    [
      '九 点 开始， 八 点 到 教室 就 可以。',
      'Jiǔ diǎn kāishǐ, bā diǎn dào jiàoshì jiù kěyǐ.',
      'It starts at nine. You can get to the classroom at eight.',
    ],
    ['考试 几 点 开始？', 'Kǎoshì jǐ diǎn kāishǐ?', 'What time does the exam start?'],
  ),
  item(
    '颜色',
    '白色',
    [
      ['黑色', 'hēisè'],
      ['白色', 'báisè'],
      ['红色', 'hóngsè'],
    ],
    '我喜欢白色的 gives the speaker’s preference. 不喜欢 rules out black.',
    [
      '你 喜欢 什么 颜色 的 裤子？',
      'Nǐ xǐhuan shénme yánsè de kùzi?',
      'What color trousers do you like?',
    ],
    [
      '我 喜欢 白色 的， 不 喜欢 黑色 的。',
      'Wǒ xǐhuan báisè de, bù xǐhuan hēisè de.',
      'I like white ones. I don’t like black ones.',
    ],
    [
      '她 喜欢 什么 颜色 的 裤子？',
      'Tā xǐhuan shénme yánsè de kùzi?',
      'What color trousers does she like?',
    ],
  ),
  item(
    '教室',
    '教室里',
    [
      ['教室里', 'jiàoshì li'],
      ['车上', 'chē shang'],
      ['家里', 'jiā li'],
    ],
    '在教室里 identifies the place where the second speaker saw the watch.',
    ['我 的 手表 在 你 那儿 吗？', 'Wǒ de shǒubiǎo zài nǐ nàr ma?', 'Do you have my watch?'],
    [
      '没有， 我 在 教室 里 看见 了。',
      'Méiyǒu, wǒ zài jiàoshì li kànjiàn le.',
      'No, I saw it in the classroom.',
    ],
    ['他 在 哪儿 看见 了 手表？', 'Tā zài nǎr kànjiàn le shǒubiǎo?', 'Where did he see the watch?'],
  ),
  item(
    '生日',
    '星期天',
    [
      ['星期五', 'xīngqīwǔ'],
      ['星期六', 'xīngqīliù'],
      ['星期天', 'xīngqītiān'],
    ],
    '不是 corrects the guess of Saturday. 星期天 is Sunday.',
    ['你 的 生日 是 星期 六 吗？', 'Nǐ de shēngrì shì xīngqīliù ma?', 'Is your birthday on Saturday?'],
    [
      '不 是， 我 的 生日 是 星期天。',
      'Bú shì, wǒ de shēngrì shì xīngqītiān.',
      'No, my birthday is Sunday.',
    ],
    ['她 的 生日 是 星期 几？', 'Tā de shēngrì shì xīngqījǐ?', 'What day is her birthday?'],
  ),
  item(
    '游泳',
    '游泳',
    [
      ['跑步', 'pǎobù'],
      ['游泳', 'yóuyǒng'],
      ['踢足球', 'tī zúqiú'],
    ],
    'The reply changes the plan because of the heat. 游泳 means to swim.',
    ['你 想 去 跑步 吗？', 'Nǐ xiǎng qù pǎobù ma?', 'Do you want to go running?'],
    [
      '今天 太 热 了， 我 想 去 游泳。',
      'Jīntiān tài rè le, wǒ xiǎng qù yóuyǒng.',
      'It’s too hot today. I’d rather go swimming.',
    ],
    ['他 今天 想 做 什么？', 'Tā jīntiān xiǎng zuò shénme?', 'What does he want to do today?'],
  ),
  item(
    '累',
    '太累了',
    [
      ['太忙了', 'tài máng le'],
      ['太累了', 'tài lèi le'],
      ['生病了', 'shēngbìng le'],
    ],
    '两个小时 describes the long walk. 太累了 explains why he needs a rest.',
    [
      '你 怎么 不 去 打 篮球？',
      'Nǐ zěnme bú qù dǎ lánqiú?',
      'Why aren’t you going to play basketball?',
    ],
    [
      '我 今天 走 了 两 个 小时， 太 累 了。',
      'Wǒ jīntiān zǒu le liǎng ge xiǎoshí, tài lèi le.',
      'I walked for two hours today. I’m exhausted.',
    ],
    [
      '他 为什么 不 去 打 篮球？',
      'Tā wèi shénme bú qù dǎ lánqiú?',
      'Why isn’t he going to play basketball?',
    ],
  ),
  item(
    '比',
    '二十元',
    [
      ['二十元', 'èrshí yuán'],
      ['三十元', 'sānshí yuán'],
      ['五十元', 'wǔshí yuán'],
    ],
    'The item before 比 is cheaper. Its price is 二十元.',
    [
      '这 件 衣服 五 十 元， 那 件 呢？',
      'Zhè jiàn yīfu wǔshí yuán, nà jiàn ne?',
      'This one is fifty yuan. What about that one?',
    ],
    [
      '那 件 比 这 件 便宜， 二 十 元。',
      'Nà jiàn bǐ zhè jiàn piányi, èrshí yuán.',
      'That one is cheaper than this one. Twenty yuan.',
    ],
    ['便宜 的 那 件 多少 钱？', 'Piányi de nà jiàn duōshao qián?', 'How much is the cheaper one?'],
  ),
  item(
    '告诉',
    '老师',
    [
      ['爸爸', 'bàba'],
      ['同学', 'tóngxué'],
      ['老师', 'lǎoshī'],
    ],
    'The person before 告诉 is the source of the news. 老师 means teacher.',
    [
      '你 怎么 知道 明天 没有 课？',
      'Nǐ zěnme zhīdào míngtiān méiyǒu kè?',
      'How did you know we have no class tomorrow?',
    ],
    ['老师 昨天 告诉 我 的。', 'Lǎoshī zuótiān gàosu wǒ de.', 'The teacher told me yesterday.'],
    [
      '谁 告诉 他 明天 没有 课？',
      'Shéi gàosu tā míngtiān méiyǒu kè?',
      'Who told him there is no class tomorrow?',
    ],
  ),
  item(
    '机场',
    '坐地铁',
    [
      ['坐地铁', 'zuò dìtiě'],
      ['坐公交车', 'zuò gōngjiāochē'],
      ['打车', 'dǎchē'],
    ],
    'The choice comes before 比. The bus is the slower option in the comparison.',
    ['你 怎么 去 机场？', 'Nǐ zěnme qù jīchǎng?', 'How will you get to the airport?'],
    [
      '我 坐 地铁， 比 坐 公交车 快。',
      'Wǒ zuò dìtiě, bǐ zuò gōngjiāochē kuài.',
      'I’ll take the subway. It’s faster than the bus.',
    ],
    ['她 怎么 去 机场？', 'Tā zěnme qù jīchǎng?', 'How will she get to the airport?'],
  ),
]

const firstBank2 = 'shirt chair phone table computer tv'
const secondBank2 = 'dog apple cat book egg cup'
const paper2 = [
  // Sentences and pictures
  item('正', 'phone', 'phone tv computer', '打电话 means to make a phone call. Choose the phone.', [
    '她 正 给 妈妈 打电话。',
    'Tā zhèng gěi māma dǎ diànhuà.',
    'She’s calling her mom right now.',
  ]),
  item('外面', 'snow', 'sun rain snow', '外面 tells you where to look. 下雪 means snow is falling.', [
    '快 来 看， 外面 下 雪 了！',
    'Kuài lái kàn, wàimiàn xià xuě le!',
    'Come and look, it’s snowing outside!',
  ]),
  item('上面', 'cups2', 'cup cups2 cups3', '还有 tells you what remains. 两个 means exactly two.', [
    '桌子 上面 还 有 两 个 杯子。',
    'Zhuōzi shàngmiàn hái yǒu liǎng ge bēizi.',
    'There are still two cups on the table.',
  ]),
  item('自己', 'bread', 'bread buns dumplings', '自己做的 means homemade. 面包 is the loaf of bread.', [
    '这 是 我 自己 做 的 面包。',
    'Zhè shì wǒ zìjǐ zuò de miànbāo.',
    'This is the bread I made myself.',
  ]),
  item(
    '车站',
    'train',
    'plane train taxi',
    'The speaker has arrived at a station and can see a 火车, a train.',
    [
      '到 车站 了， 我 看见 火车 了。',
      'Dào chēzhàn le, wǒ kànjiàn huǒchē le.',
      'We’re at the station. I can see the train.',
    ],
  ),
  // Dialogue matching
  item(
    '舒服',
    'chair',
    firstBank2,
    '椅子 is the seat. 坐着舒服 describes how it feels to sit on it.',
    [
      '这儿 的 椅子 坐 着 舒服 吗？',
      'Zhèr de yǐzi zuò zhe shūfu ma?',
      'Is this chair comfortable to sit on?',
    ],
    ['很 舒服， 我 想 买。', 'Hěn shūfu, wǒ xiǎng mǎi.', 'Very comfortable. I want to buy it.'],
  ),
  item(
    '打开',
    'tv',
    firstBank2,
    '打开 means switch on here. Both speakers want to watch television.',
    ['我 可以 打开 电视 吗？', 'Wǒ kěyǐ dǎkāi diànshì ma?', 'May I turn on the TV?'],
    ['可以， 我 也 想 看。', 'Kěyǐ, wǒ yě xiǎng kàn.', 'Sure, I’d like to watch too.'],
  ),
  item(
    '坏',
    'phone',
    firstBank2,
    '手机坏了 explains why the call went unanswered. Choose the mobile phone.',
    [
      '我 给 你 打电话 了， 你 知道 吗？',
      'Wǒ gěi nǐ dǎ diànhuà le, nǐ zhīdào ma?',
      'Did you know I called you?',
    ],
    ['对不起， 我 的 手机 坏 了。', 'Duìbuqǐ, wǒ de shǒujī huài le.', 'Sorry, my phone is broken.'],
  ),
  item(
    '长',
    'table',
    firstBank2,
    '长 describes the length of the 桌子. Choose the table.',
    ['房间 里 的 桌子 怎么样？', 'Fángjiān li de zhuōzi zěnmeyàng?', 'How is the table in the room?'],
    [
      '太 长 了， 我 想 买 小 一点儿 的。',
      'Tài cháng le, wǒ xiǎng mǎi xiǎo yìdiǎnr de.',
      'It’s too long. I’d like to buy a smaller one.',
    ],
  ),
  item(
    '上网',
    'computer',
    firstBank2,
    '上网 means to go online. The first speaker asks about a computer.',
    ['你 家 有 电脑 吗？', 'Nǐ jiā yǒu diànnǎo ma?', 'Do you have a computer at home?'],
    [
      '有， 我 经常 在 家 上网。',
      'Yǒu, wǒ jīngcháng zài jiā shàngwǎng.',
      'Yes. I often go online at home.',
    ],
  ),
  item(
    '洗',
    'apple',
    secondBank2,
    '洗好了 means the washing is done. 苹果 names the fruit.',
    ['苹果 洗 好 了 吗？', 'Píngguǒ xǐ hǎo le ma?', 'Have you washed the apple?'],
    ['洗 好 了， 你 吃 吧。', 'Xǐ hǎo le, nǐ chī ba.', 'Yes, go ahead and eat it.'],
  ),
  item(
    '眼睛',
    'cat',
    secondBank2,
    '眼睛 refers to the eyes of a 猫. Choose the cat.',
    ['你 的 猫 眼睛 大 吗？', 'Nǐ de māo yǎnjing dà ma?', 'Does your cat have big eyes?'],
    ['很 大， 也 很 漂亮。', 'Hěn dà, yě hěn piàoliang.', 'Yes, and they’re beautiful.'],
  ),
  item(
    '拿',
    'cup',
    secondBank2,
    '拿一下 is a request to fetch something. 杯子 identifies what to bring.',
    ['帮 我 拿 一下 杯子， 好 吗？', 'Bāng wǒ ná yíxià bēizi, hǎo ma?', 'Could you get my cup for me?'],
    ['好， 是 这 个 吗？', 'Hǎo, shì zhè ge ma?', 'Sure. Is it this one?'],
  ),
  item(
    '有意思',
    'book',
    secondBank2,
    '本 counts books. Here the speakers are discussing a book worth reading.',
    ['这 本 书 有意思 吗？', 'Zhè běn shū yǒu yìsi ma?', 'Is this book interesting?'],
    [
      '非常 有意思， 你 也 看 看 吧。',
      'Fēicháng yǒu yìsi, nǐ yě kànkan ba.',
      'Very interesting. You should read it too.',
    ],
  ),
  item(
    '跑',
    'dog',
    secondBank2,
    '跑出去 describes running out. 它 refers to the dog in the first line.',
    ['你们 家 的 狗 呢？', 'Nǐmen jiā de gǒu ne?', 'Where’s your dog?'],
    ['它 跑 出去 了。', 'Tā pǎo chūqù le.', 'It ran outside.'],
  ),
  // Dialogue and spoken question
  item(
    '姓',
    '高老师',
    [
      ['高先生', 'Gāo xiānsheng'],
      ['高女士', 'Gāo nǚshì'],
      ['高老师', 'Gāo lǎoshī'],
    ],
    '姓 introduces the family name. The class addresses him as 高老师.',
    [
      '请问， 新 来 的 老师 姓 什么？',
      'Qǐngwèn, xīn lái de lǎoshī xìng shénme?',
      'Excuse me, what’s the new teacher’s surname?',
    ],
    [
      '他 姓 高， 我们 都 叫 他 高 老师。',
      'Tā xìng Gāo, wǒmen dōu jiào tā Gāo lǎoshī.',
      'His surname is Gao. We all call him Teacher Gao.',
    ],
    ['大家 怎么 叫 他？', 'Dàjiā zěnme jiào tā?', 'What does everyone call him?'],
  ),
  item(
    '开学',
    '九月',
    [
      ['九月', 'jiǔ yuè'],
      ['十月', 'shí yuè'],
      ['八月', 'bā yuè'],
    ],
    'Listen for the correction 九月一号. The month before 一号 is September.',
    ['你们 八 月 开学 吗？', 'Nǐmen bā yuè kāixué ma?', 'Does your school start in August?'],
    [
      '不， 我们 九 月 一 号 开学。',
      'Bù, wǒmen jiǔ yuè yī hào kāixué.',
      'No, we start on September first.',
    ],
    ['他们 几 月 开学？', 'Tāmen jǐ yuè kāixué?', 'Which month does their school start?'],
  ),
  item(
    '离',
    '十分钟',
    [
      ['五分钟', 'wǔ fēnzhōng'],
      ['十分钟', 'shí fēnzhōng'],
      ['半小时', 'bàn xiǎoshí'],
    ],
    '走路十分钟 gives the duration on foot. 十 means ten.',
    [
      '你 家 离 地铁 站 远 吗？',
      'Nǐ jiā lí dìtiě zhàn yuǎn ma?',
      'Is your home far from the subway station?',
    ],
    ['不 远， 走路 十 分钟。', 'Bù yuǎn, zǒulù shí fēnzhōng.', 'No, it’s a ten-minute walk.'],
    [
      '从 他 家 走 到 地铁 站 要 多 长 时间？',
      'Cóng tā jiā zǒu dào dìtiě zhàn yào duō cháng shíjiān?',
      'How long is the walk from his home to the subway station?',
    ],
  ),
  item(
    '妻子',
    '妻子',
    [
      ['女儿', 'nǚ’ér'],
      ['妻子', 'qīzi'],
      ['姐姐', 'jiějie'],
    ],
    '不是 rejects the guess about a sister. 妻子 means wife.',
    ['这 是 你 姐姐 吗？', 'Zhè shì nǐ jiějie ma?', 'Is this your older sister?'],
    ['不 是， 这 是 我 妻子。', 'Bú shì, zhè shì wǒ qīzi.', 'No, this is my wife.'],
    ['这 位 女士 是 他 的 谁？', 'Zhè wèi nǚshì shì tā de shéi?', 'Who is this woman to him?'],
  ),
  item(
    '机票',
    '网上',
    [
      ['网上', 'wǎngshang'],
      ['机场', 'jīchǎng'],
      ['酒店', 'jiǔdiàn'],
    ],
    '在网上 gives the place of purchase. The airport was only a suggestion.',
    [
      '你 的 机票 在 机场 买 的 吗？',
      'Nǐ de jīpiào zài jīchǎng mǎi de ma?',
      'Did you buy your plane ticket at the airport?',
    ],
    [
      '我 在 网上 买 的， 很 便宜。',
      'Wǒ zài wǎngshang mǎi de, hěn piányi.',
      'I bought it online. It was cheap.',
    ],
    ['她 在 哪儿 买 的 机票？', 'Tā zài nǎr mǎi de jīpiào?', 'Where did she buy the plane ticket?'],
  ),
  item(
    '没意思',
    '没意思',
    [
      ['太长', 'tài cháng'],
      ['有意思', 'yǒu yìsi'],
      ['没意思', 'méi yìsi'],
    ],
    '没意思 means boring. She lost interest and did not finish the film.',
    [
      '昨天 的 电影 你 觉得 怎么样？',
      'Zuótiān de diànyǐng nǐ juéde zěnmeyàng?',
      'What did you think of yesterday’s film?',
    ],
    [
      '我 觉得 没意思， 没有 看 完。',
      'Wǒ juéde méi yìsi, méiyǒu kàn wán.',
      'I found it boring and didn’t finish it.',
    ],
    [
      '她 觉得 电影 怎么样？',
      'Tā juéde diànyǐng zěnmeyàng?',
      'What did the speaker think of the film?',
    ],
  ),
  item(
    '等',
    '门口',
    [
      ['里面', 'lǐmiàn'],
      ['门口', 'ménkǒu'],
      ['楼上', 'lóu shang'],
    ],
    '门口 is the entrance. 里面 in the question gives the first guess only.',
    ['你 在 饭馆 里面 吗？', 'Nǐ zài fànguǎn lǐmiàn ma?', 'Are you inside the restaurant?'],
    [
      '没有， 我 在 门口 等 你。',
      'Méiyǒu, wǒ zài ménkǒu děng nǐ.',
      'No, I’m waiting for you at the entrance.',
    ],
    ['他 在 哪儿 等 人？', 'Tā zài nǎr děng rén?', 'Where is he waiting?'],
  ),
  item(
    '踢',
    '踢足球',
    [
      ['打篮球', 'dǎ lánqiú'],
      ['游泳', 'yóuyǒng'],
      ['踢足球', 'tī zúqiú'],
    ],
    '最爱 marks his favorite sport. 踢 is the verb used with 足球.',
    [
      '你 弟弟 爱 打 篮球 吗？',
      'Nǐ dìdi ài dǎ lánqiú ma?',
      'Does your younger brother like basketball?',
    ],
    ['他 最 爱 踢 足球。', 'Tā zuì ài tī zúqiú.', 'What he loves most is playing soccer.'],
    [
      '弟弟 最 爱 什么 运动？',
      'Dìdi zuì ài shénme yùndòng?',
      'Which sport does the younger brother love most?',
    ],
  ),
  item(
    '准备',
    '考试',
    [
      ['考试', 'kǎoshì'],
      ['旅游', 'lǚyóu'],
      ['生日', 'shēngrì'],
    ],
    '旅游 is what everyone else is doing. 准备 is followed by tomorrow’s exam.',
    [
      '大家 都 去 旅游 了， 你 呢？',
      'Dàjiā dōu qù lǚyóu le, nǐ ne?',
      'Everyone went traveling. What about you?',
    ],
    [
      '我 在 家 准备 明天 的 考试。',
      'Wǒ zài jiā zhǔnbèi míngtiān de kǎoshì.',
      'I’m at home preparing for tomorrow’s exam.',
    ],
    ['她 在 准备 什么？', 'Tā zài zhǔnbèi shénme?', 'What is she preparing for?'],
  ),
  item(
    '周',
    '下周',
    [
      ['今天', 'jīntiān'],
      ['明天', 'míngtiān'],
      ['下周', 'xiàzhōu'],
    ],
    '这周 is the busy week. 下周 is the week when he will visit.',
    ['你 爷爷 明天 来 吗？', 'Nǐ yéye míngtiān lái ma?', 'Is your grandfather coming tomorrow?'],
    [
      '他 这 周 很 忙， 下 周 来。',
      'Tā zhèzhōu hěn máng, xiàzhōu lái.',
      'He’s busy this week. He’s coming next week.',
    ],
    ['爷爷 什么 时候 来？', 'Yéye shénme shíhou lái?', 'When is Grandpa coming?'],
  ),
]

const firstBank3 = 'rice buns bread noodles egg dumplings'
const secondBank3 = 'plane train taxi sun rain snow'
const paper3 = [
  // Sentences and pictures
  item(
    '出国',
    'plane',
    'taxi train plane',
    '出国 means going abroad. 坐飞机 tells you they will fly.',
    [
      '明年 我们 坐 飞机 出国 旅游。',
      'Míngnián wǒmen zuò fēijī chūguó lǚyóu.',
      'Next year we’re flying abroad on vacation.',
    ],
  ),
  item('下面', 'dog', 'dog cat chair', '下面 describes the position. 小狗 identifies the animal.', [
    '桌子 下面 有 一 只 小 狗。',
    'Zhuōzi xiàmiàn yǒu yì zhī xiǎo gǒu.',
    'There’s a puppy under the table.',
  ]),
  item('记得', 'egg', 'eggs3 egg eggs2', '记得 introduces a reminder. 一个鸡蛋 means a single egg.', [
    '记得 给 我 买 一 个 鸡蛋。',
    'Jìde gěi wǒ mǎi yí ge jīdàn.',
    'Remember to buy me one egg.',
  ]),
  item(
    '出来',
    'clock3',
    'clock830 clock7 clock3',
    '下午三点 tells you when he came out. Look for the hour hand at three.',
    [
      '下午 三 点， 他 从 教室 里 走 了 出来。',
      'Xiàwǔ sān diǎn, tā cóng jiàoshì li zǒu le chūlái.',
      'At three in the afternoon he came out of the classroom.',
    ],
  ),
  item(
    '送',
    'apples3',
    'apples3 apple apples2',
    '送 means to give as a gift. 三个 counts the apples.',
    [
      '朋友 送 了 我 三 个 苹果。',
      'Péngyou sòng le wǒ sān ge píngguǒ.',
      'A friend gave me three apples.',
    ],
  ),
  // Dialogue matching
  item(
    '肉',
    'buns',
    firstBank3,
    '肉 tells you the filling. 包子 means steamed buns.',
    ['早饭 想 吃 什么？', 'Zǎofàn xiǎng chī shénme?', 'What would you like for breakfast?'],
    ['我 想 吃 肉 包子。', 'Wǒ xiǎng chī ròu bāozi.', 'I’d like steamed buns filled with meat.'],
  ),
  item(
    '一起',
    'dumplings',
    firstBank3,
    '一起 means together. They’re planning to make 饺子 together.',
    [
      '今天 我们 一起 做 饺子 吧。',
      'Jīntiān wǒmen yìqǐ zuò jiǎozi ba.',
      'Let’s make dumplings together today.',
    ],
    ['好 啊， 我 来 帮忙。', 'Hǎo a, wǒ lái bāngmáng.', 'Great, I’ll help.'],
  ),
  item(
    '但是',
    'egg',
    firstBank3,
    '会 expresses ability. Listen for the food after 做 in the answer.',
    ['你 会 做饭 吗？', 'Nǐ huì zuò fàn ma?', 'Can you cook?'],
    [
      '不 太 会， 但是 我 会 做 鸡蛋。',
      'Bú tài huì, dànshì wǒ huì zuò jīdàn.',
      'Not really, but I can cook eggs.',
    ],
  ),
  item(
    '还是',
    'noodles',
    firstBank3,
    '还是 links two alternatives. The diner chooses noodles.',
    [
      '晚上 吃 米饭 还是 面条儿？',
      'Wǎnshang chī mǐfàn háishi miàntiáor?',
      'Rice or noodles for dinner?',
    ],
    ['我 想 吃 面条儿。', 'Wǒ xiǎng chī miàntiáor.', 'I’d like noodles.'],
  ),
  item(
    '有时',
    'bread',
    firstBank3,
    '有时 means sometimes. 面包 is the only food mentioned.',
    [
      '你 每 天 早上 都 吃 什么？',
      'Nǐ měitiān zǎoshang dōu chī shénme?',
      'What do you usually have in the morning?',
    ],
    [
      '有时 吃 面包， 有时 不 吃 早饭。',
      'Yǒushí chī miànbāo, yǒushí bù chī zǎofàn.',
      'Sometimes I eat bread and sometimes I skip breakfast.',
    ],
  ),
  item(
    '阴',
    'rain',
    secondBank3,
    '现在 moves the focus to the present. 下雨 gives the current weather.',
    ['今天 天气 怎么样？', 'Jīntiān tiānqì zěnmeyàng?', 'How’s the weather today?'],
    [
      '早上 是 阴 天， 现在 下雨 了。',
      'Zǎoshang shì yīntiān, xiànzài xià yǔ le.',
      'It was cloudy this morning. Now it’s raining.',
    ],
  ),
  item(
    '次',
    'plane',
    secondBank3,
    'The first speaker asks about 坐飞机. The number counts flights.',
    ['你 第 一 次 坐 飞机 吗？', 'Nǐ dìyī cì zuò fēijī ma?', 'Is this your first flight?'],
    ['不， 这 是 第 三 次 了。', 'Bù, zhè shì dìsān cì le.', 'No, it’s my third.'],
  ),
  item(
    '路上',
    'taxi',
    secondBank3,
    '路上 means on the way. The second speaker blames the slow taxi.',
    ['你 怎么 还 在 路上？', 'Nǐ zěnme hái zài lùshang?', 'Why are you still on the way?'],
    ['出租车 开 得 太 慢 了。', 'Chūzūchē kāi de tài màn le.', 'The taxi is going too slowly.'],
  ),
  item(
    '希望',
    'snow',
    secondBank3,
    '希望 introduces a wish. The weather being wished for is snow.',
    ['你 喜欢 什么 天气？', 'Nǐ xǐhuan shénme tiānqì?', 'What kind of weather do you like?'],
    ['我 希望 明天 下 雪。', 'Wǒ xīwàng míngtiān xià xuě.', 'I hope it snows tomorrow.'],
  ),
  item(
    '票',
    'train',
    secondBank3,
    '火车票 means train tickets. Seven is the time they leave.',
    [
      '明天 的 火车 票 买 好 了 吗？',
      'Míngtiān de huǒchē piào mǎi hǎo le ma?',
      'Did you buy the train tickets for tomorrow?',
    ],
    [
      '买 好 了， 明天 七 点 走。',
      'Mǎi hǎo le, míngtiān qī diǎn zǒu.',
      'Yes, we leave at seven tomorrow.',
    ],
  ),
  // Dialogue and spoken question
  item(
    '右边',
    '右边',
    [
      ['左边', 'zuǒbian'],
      ['右边', 'yòubian'],
      ['前面', 'qiánmiàn'],
    ],
    'The reply corrects 左边 to 右边, the right side.',
    ['洗手间 在 左边 吗？', 'Xǐshǒujiān zài zuǒbian ma?', 'Is the restroom on the left?'],
    [
      '在 右边， 就 在 那 个 门 旁边。',
      'Zài yòubian, jiù zài nà ge mén pángbiān.',
      'It’s on the right, beside that door.',
    ],
    ['洗手间 在 哪 边？', 'Xǐshǒujiān zài nǎbiān?', 'Which side is the restroom on?'],
  ),
  item(
    '笔',
    '爸爸的',
    [
      ['妈妈的', 'māma de'],
      ['妹妹的', 'mèimei de'],
      ['爸爸的', 'bàba de'],
    ],
    '爸爸 owns the pen being shown. The other pen is in the schoolbag.',
    ['这 是 你 的 笔 吗？', 'Zhè shì nǐ de bǐ ma?', 'Is this your pen?'],
    [
      '是 我 爸爸 的， 我 的 在 书包 里。',
      'Shì wǒ bàba de, wǒ de zài shūbāo li.',
      'It’s my dad’s. Mine is in my schoolbag.',
    ],
    ['这 是 谁 的 笔？', 'Zhè shì shéi de bǐ?', 'Whose pen is this?'],
  ),
  item(
    '考试',
    '三次',
    [
      ['两次', 'liǎng cì'],
      ['三次', 'sān cì'],
      ['四次', 'sì cì'],
    ],
    '三次 is this month’s count. 两次 belongs to next month.',
    [
      '你们 这 个 月 考试 多 吗？',
      'Nǐmen zhè ge yuè kǎoshì duō ma?',
      'Do you have many exams this month?',
    ],
    [
      '有 三 次， 下 个 月 有 两 次。',
      'Yǒu sān cì, xià ge yuè yǒu liǎng cì.',
      'Three. There are two next month.',
    ],
    [
      '这 个 月 有 几 次 考试？',
      'Zhè ge yuè yǒu jǐ cì kǎoshì?',
      'How many exams are there this month?',
    ],
  ),
  item(
    '丈夫',
    '医生',
    [
      ['医生', 'yīshēng'],
      ['老师', 'lǎoshī'],
      ['学生', 'xuéshēng'],
    ],
    '医生 is the profession. 医院 confirms where her husband works.',
    [
      '你 丈夫 也 在 学校 工作 吗？',
      'Nǐ zhàngfu yě zài xuéxiào gōngzuò ma?',
      'Does your husband work at the school too?',
    ],
    [
      '他 是 医生， 在 医院 工作。',
      'Tā shì yīshēng, zài yīyuàn gōngzuò.',
      'He’s a doctor. He works at the hospital.',
    ],
    ['她 丈夫 做 什么 工作？', 'Tā zhàngfu zuò shénme gōngzuò?', 'What does her husband do?'],
  ),
  item(
    '运动',
    '跳舞',
    [
      ['游泳', 'yóuyǒng'],
      ['打篮球', 'dǎ lánqiú'],
      ['跳舞', 'tiàowǔ'],
    ],
    '有时 describes occasional swimming. 最喜欢 identifies dancing as her favorite.',
    [
      '你 最 喜欢 的 运动 是 游泳 吗？',
      'Nǐ zuì xǐhuan de yùndòng shì yóuyǒng ma?',
      'Is swimming your favorite exercise?',
    ],
    [
      '我 有时 游泳， 但 我 最 喜欢 跳舞。',
      'Wǒ yǒushí yóuyǒng, dàn wǒ zuì xǐhuan tiàowǔ.',
      'I swim sometimes, but I like dancing best.',
    ],
    [
      '她 最 喜欢 什么 运动？',
      'Tā zuì xǐhuan shénme yùndòng?',
      'What kind of exercise does she like most?',
    ],
  ),
  item(
    '忘',
    '书包',
    [
      ['书包', 'shūbāo'],
      ['手机', 'shǒujī'],
      ['电脑', 'diànnǎo'],
    ],
    '忘了拿 means forgot to take. The noun that follows is 书包.',
    ['你 怎么 回来 了？', 'Nǐ zěnme huílái le?', 'Why did you come back?'],
    ['我 忘 了 拿 书包。', 'Wǒ wàng le ná shūbāo.', 'I forgot to get my schoolbag.'],
    ['他 忘 了 拿 什么？', 'Tā wàng le ná shénme?', 'What did he forget to get?'],
  ),
  item(
    '从小',
    '画画',
    [
      ['唱歌', 'chàng gē'],
      ['画画', 'huàhuà'],
      ['跳舞', 'tiàowǔ'],
    ],
    '从小 tells you when the interest began. 画画 is drawing.',
    ['你 画 得 真 好！', 'Nǐ huà de zhēn hǎo!', 'You draw so well!'],
    [
      '谢谢， 我 从小 就 喜欢 画 画。',
      'Xièxie, wǒ cóngxiǎo jiù xǐhuan huàhuà.',
      'Thanks. I’ve loved drawing since I was little.',
    ],
    [
      '他 从小 就 喜欢 做 什么？',
      'Tā cóngxiǎo jiù xǐhuan zuò shénme?',
      'What has he liked doing since childhood?',
    ],
  ),
  item(
    '个子',
    '姐姐',
    [
      ['哥哥', 'gēge'],
      ['姐姐', 'jiějie'],
      ['妹妹', 'mèimei'],
    ],
    'The speaker is taller than the younger sister. The older sister is taller still.',
    [
      '你 妹妹 个子 比 你 高 吗？',
      'Nǐ mèimei gèzi bǐ nǐ gāo ma?',
      'Is your little sister taller than you?',
    ],
    [
      '没有， 我 比 妹妹 高， 姐姐 比 我 高。',
      'Méiyǒu, wǒ bǐ mèimei gāo, jiějie bǐ wǒ gāo.',
      'No. I’m taller than my younger sister, and my older sister is taller than me.',
    ],
    ['谁 个子 最 高？', 'Shéi gèzi zuì gāo?', 'Who’s the tallest?'],
  ),
  item(
    '药店',
    '药店',
    [
      ['医院', 'yīyuàn'],
      ['酒店', 'jiǔdiàn'],
      ['药店', 'yàodiàn'],
    ],
    'The hospital is suggested, but the speaker decides on 药店, the pharmacy.',
    ['你 要 去 医院 吗？', 'Nǐ yào qù yīyuàn ma?', 'Are you going to the hospital?'],
    [
      '不 去 了， 我 去 药店 买 药。',
      'Bú qù le, wǒ qù yàodiàn mǎi yào.',
      'No, I’ll go to the pharmacy for medicine.',
    ],
    ['他 要 去 哪儿？', 'Tā yào qù nǎr?', 'Where is he going?'],
  ),
  item(
    '出门',
    '八点',
    [
      ['八点', 'bā diǎn'],
      ['九点', 'jiǔ diǎn'],
      ['十点', 'shí diǎn'],
    ],
    'The film begins at nine. The trip starts at eight because the cinema is far away.',
    [
      '电影 九 点 开始， 我们 几 点 出门？',
      'Diànyǐng jiǔ diǎn kāishǐ, wǒmen jǐ diǎn chūmén?',
      'The film starts at nine. When should we leave?',
    ],
    [
      '八 点 吧， 电影院 离 这儿 很 远。',
      'Bā diǎn ba, diànyǐngyuàn lí zhèr hěn yuǎn.',
      'At eight. The cinema is far from here.',
    ],
    ['他们 几 点 出门？', 'Tāmen jǐ diǎn chūmén?', 'What time will they leave?'],
  ),
]

const firstBank4 = 'cup books2 eggs3 cups3 apples2 book'
const secondBank4 = 'school home bookshop hospital cinema shop'
const paper4 = [
  // Sentences and pictures
  item('男孩儿', 'shirt', 'chair shirt book', '穿 means to wear. Pick the item of clothing.', [
    '男孩儿 今天 穿 了 我 送 的 衣服。',
    'Nánháir jīntiān chuān le wǒ sòng de yīfu.',
    'The boy wore the shirt I gave him today.',
  ]),
  item('包', 'apples2', 'apple apples3 apples2', '里面 means inside. Count 两个, two apples.', [
    '包 里面 有 两 个 苹果。',
    'Bāo lǐmiàn yǒu liǎng ge píngguǒ.',
    'There are two apples in the bag.',
  ]),
  item('可能', 'rain', 'rain sun snow', '可能 signals a possibility. The forecast mentions rain.', [
    '今天 是 阴 天， 一会儿 可能 要 下雨。',
    'Jīntiān shì yīntiān, yíhuìr kěnéng yào xià yǔ.',
    'It’s cloudy out. It might rain soon.',
  ]),
  item(
    '红茶',
    'tea',
    'milk water tea',
    '红茶 is black tea. 不错 is Grandpa’s positive opinion of it.',
    [
      '爷爷 说 这 家 店 的 红茶 不错。',
      'Yéye shuō zhè jiā diàn de hóngchá búcuò.',
      'Grandpa says this shop has good black tea.',
    ],
  ),
  item(
    '小时候',
    'cat',
    'dog cat egg',
    '小时候 looks back to childhood. The subject of the drawing is a cat.',
    [
      '这 是 我 小时候 画 的 猫。',
      'Zhè shì wǒ xiǎoshíhou huà de māo.',
      'This is a cat I drew as a child.',
    ],
  ),
  // Dialogue matching
  item(
    '帮忙',
    'cups3',
    firstBank4,
    '帮我 asks for help. Listen for 三个杯子, three cups.',
    ['大家 都 到 了 吗？', 'Dàjiā dōu dào le ma?', 'Is everyone here?'],
    [
      '都 到 了， 帮忙 拿 三 个 杯子 吧。',
      'Dōu dào le, bāngmáng ná sān ge bēizi ba.',
      'Yes, please get me three cups.',
    ],
  ),
  item(
    '本子',
    'books2',
    firstBank4,
    'The answer corrects the guess about notebooks. 两本 gives the number of books.',
    [
      '这 两 本 是 你 的 本子 吗？',
      'Zhè liǎng běn shì nǐ de běnzi ma?',
      'Are these two your notebooks?',
    ],
    ['不 是， 是 妹妹 的 书。', 'Bú shì, shì mèimei de shū.', 'No, they’re my little sister’s books.'],
  ),
  item(
    '小孩儿',
    'apples2',
    firstBank4,
    'The gift for the child is 两个大苹果. Find the pair of apples.',
    ['你 给 小孩儿 买 了 什么？', 'Nǐ gěi xiǎoháir mǎi le shénme?', 'What did you buy for the child?'],
    ['买 了 两 个 大 苹果。', 'Mǎi le liǎng ge dà píngguǒ.', 'Two big apples.'],
  ),
  item(
    '别',
    'cup',
    firstBank4,
    '别 tells the listener to stop. 我的杯子 identifies a single cup.',
    ['别 拿 我 的 杯子。', 'Bié ná wǒ de bēizi.', 'Don’t take my cup.'],
    ['不好意思， 我 拿 错 了。', 'Bù hǎoyìsi, wǒ ná cuò le.', 'Sorry, I took the wrong one.'],
  ),
  item(
    '完',
    'eggs3',
    firstBank4,
    '完 marks completion. The question tells you how many eggs were eaten.',
    [
      '三 个 鸡蛋 你 都 吃 完 了 吗？',
      'Sān ge jīdàn nǐ dōu chī wán le ma?',
      'Did you finish all three eggs?',
    ],
    ['是 啊， 都 吃 完 了。', 'Shì a, dōu chī wán le.', 'Yes, I finished them all.'],
  ),
  item(
    '进去',
    'shop',
    secondBank4,
    '商店 is a general store. The second speaker plans to shop for water.',
    [
      '门口 的 商店 开 门 了 吗？',
      'Ménkǒu de shāngdiàn kāi mén le ma?',
      'Is the shop by the entrance open?',
    ],
    [
      '开 了， 我 正 准备 进去 买 水。',
      'Kāi le, wǒ zhèng zhǔnbèi jìnqù mǎi shuǐ.',
      'Yes. I’m about to go in to buy some water.',
    ],
  ),
  item(
    '过年',
    'home',
    secondBank4,
    '回家 means going home. 跟爸爸妈妈 tells you who will be there.',
    [
      '今年 你 在 哪儿 过年？',
      'Jīnnián nǐ zài nǎr guònián?',
      'Where will you celebrate the New Year this year?',
    ],
    [
      '我 要 回 家 跟 爸爸 妈妈 一起 过年。',
      'Wǒ yào huí jiā gēn bàba māma yìqǐ guònián.',
      'I’ll go home to celebrate with my parents.',
    ],
  ),
  item(
    '高中',
    'school',
    secondBank4,
    '高中 is high school. 一个班 places the two classmates together.',
    ['你们 什么 时候 认识 的？', 'Nǐmen shénme shíhou rènshi de?', 'When did you meet?'],
    [
      '上 高中 的 时候， 我们 在 一 个 班。',
      'Shàng gāozhōng de shíhou, wǒmen zài yí ge bān.',
      'In high school. We were in the same class.',
    ],
  ),
  item(
    '身体',
    'hospital',
    secondBank4,
    '还在 means still at. Grandpa is recovering in the hospital.',
    ['爷爷 身体 怎么样？', 'Yéye shēntǐ zěnmeyàng?', 'How is Grandpa’s health?'],
    [
      '他 还 在 医院， 但是 已经 好 多 了。',
      'Tā hái zài yīyuàn, dànshì yǐjīng hǎo duō le.',
      'He’s still in the hospital but he’s much better.',
    ],
  ),
  item(
    '过来',
    'cinema',
    secondBank4,
    '电影院门口 tells you the meeting place. 过来 means coming over.',
    [
      '我 到 电影院 门口 了， 你 呢？',
      'Wǒ dào diànyǐngyuàn ménkǒu le, nǐ ne?',
      'I’m at the cinema entrance. Where are you?',
    ],
    ['我 现在 过来。', 'Wǒ xiànzài guòlái.', 'I’m coming right over.'],
  ),
  // Dialogue and spoken question
  item(
    '上来',
    '三楼',
    [
      ['三楼', 'sān lóu'],
      ['四楼', 'sì lóu'],
      ['五楼', 'wǔ lóu'],
    ],
    '一楼 is the starting point. The reply invites the visitor to the third floor.',
    [
      '我 在 一 楼， 你 在 几 楼？',
      'Wǒ zài yī lóu, nǐ zài jǐ lóu?',
      'I’m on the first floor. Which floor are you on?',
    ],
    ['三 楼， 你 上来 吧。', 'Sān lóu, nǐ shànglái ba.', 'The third. Come on up.'],
    ['他 要 去 几 楼？', 'Tā yào qù jǐ lóu?', 'Which floor should he go up to?'],
  ),
  item(
    '爱好',
    '游泳',
    [
      ['画画', 'huàhuà'],
      ['唱歌', 'chàng gē'],
      ['游泳', 'yóuyǒng'],
    ],
    '她 refers to the younger sister. Her hobby is swimming.',
    [
      '你 和 妹妹 有 什么 爱好？',
      'Nǐ hé mèimei yǒu shénme àihào?',
      'What are your hobbies and your sister’s hobbies?',
    ],
    [
      '我 喜欢 唱 歌， 她 爱 游泳。',
      'Wǒ xǐhuan chàng gē, tā ài yóuyǒng.',
      'I like singing and she loves swimming.',
    ],
    ['妹妹 的 爱好 是 什么？', 'Mèimei de àihào shì shénme?', 'What’s the younger sister’s hobby?'],
  ),
  item(
    '下去',
    '二楼',
    [
      ['三楼', 'sān lóu'],
      ['二楼', 'èr lóu'],
      ['五楼', 'wǔ lóu'],
    ],
    '下去 means going down. The first speaker is waiting on the second floor.',
    ['我 在 二 楼 等 你。', 'Wǒ zài èr lóu děng nǐ.', 'I’m waiting for you on the second floor.'],
    ['好， 我 现在 下去。', 'Hǎo, wǒ xiànzài xiàqù.', 'Okay, I’m heading down now.'],
    ['他们 在 几 楼 见？', 'Tāmen zài jǐ lóu jiàn?', 'On which floor are they meeting?'],
  ),
  item(
    '飞',
    '两个小时',
    [
      ['两个小时', 'liǎng ge xiǎoshí'],
      ['一个小时', 'yí ge xiǎoshí'],
      ['三个小时', 'sān ge xiǎoshí'],
    ],
    '三个小时 is the train journey. 飞两个小时 gives the shorter flight.',
    [
      '坐 火车 要 三 个 小时， 坐 飞机 呢？',
      'Zuò huǒchē yào sān ge xiǎoshí, zuò fēijī ne?',
      'The train takes three hours. What about a flight?',
    ],
    ['飞 两 个 小时 就 到 了。', 'Fēi liǎng ge xiǎoshí jiù dào le.', 'It’s a two-hour flight.'],
    ['坐 飞机 要 多 长 时间？', 'Zuò fēijī yào duō cháng shíjiān?', 'How long does it take by plane?'],
  ),
  item(
    '题',
    '第三题',
    [
      ['第一题', 'dìyī tí'],
      ['第二题', 'dì’èr tí'],
      ['第三题', 'dìsān tí'],
    ],
    '第 introduces an ordinal. 第三题 means the third question.',
    ['你 哪 一 题 不 懂？', 'Nǐ nǎ yì tí bù dǒng?', 'Which question don’t you understand?'],
    [
      '第 三 题， 你 可以 帮 我 吗？',
      'Dìsān tí, nǐ kěyǐ bāng wǒ ma?',
      'Question three. Can you help me?',
    ],
    ['他 不 懂 哪 一 题？', 'Tā bù dǒng nǎ yì tí?', 'Which question is he stuck on?'],
  ),
  item(
    '前面',
    '酒店前面',
    [
      ['酒店后面', 'jiǔdiàn hòumiàn'],
      ['酒店前面', 'jiǔdiàn qiánmiàn'],
      ['酒店里面', 'jiǔdiàn lǐmiàn'],
    ],
    '后面 means behind. The reply corrects the location to 前面, in front.',
    [
      '你 的 车 在 酒店 后面 吗？',
      'Nǐ de chē zài jiǔdiàn hòumiàn ma?',
      'Is your car behind the hotel?',
    ],
    ['不 在 后面， 在 前面。', 'Bú zài hòumiàn, zài qiánmiàn.', 'It’s in front, not behind.'],
    ['车 在 哪儿？', 'Chē zài nǎr?', 'Where’s the car?'],
  ),
  item(
    '懂',
    '慢一点儿',
    [
      ['快一点儿', 'kuài yìdiǎnr'],
      ['大一点儿', 'dà yìdiǎnr'],
      ['慢一点儿', 'màn yìdiǎnr'],
    ],
    '听不懂 describes difficulty understanding. 慢一点儿 means a little more slowly.',
    ['老师， 我 听 不 懂。', 'Lǎoshī, wǒ tīng bu dǒng.', 'Teacher, I can’t understand.'],
    ['好， 我 说 得 慢 一点儿。', 'Hǎo, wǒ shuō de màn yìdiǎnr.', 'Okay, I’ll speak a little slower.'],
    ['老师 要 怎么 说？', 'Lǎoshī yào zěnme shuō?', 'How will the teacher speak?'],
  ),
  item(
    '错',
    '名字',
    [
      ['名字', 'míngzi'],
      ['班', 'bān'],
      ['时间', 'shíjiān'],
    ],
    'He entered his brother’s name. 写错 means to write something incorrectly.',
    ['你 这儿 写 错 了。', 'Nǐ zhèr xiě cuò le.', 'You wrote this part incorrectly.'],
    [
      '我 知道， 我 写 了 我 哥哥 的 名字。',
      'Wǒ zhīdào, wǒ xiě le wǒ gēge de míngzi.',
      'I know. I wrote my older brother’s name.',
    ],
    ['他 写 错 了 什么？', 'Tā xiě cuò le shénme?', 'What did he write incorrectly?'],
  ),
  item(
    '跟',
    '奶奶',
    [
      ['爷爷', 'yéye'],
      ['奶奶', 'nǎinai'],
      ['姐姐', 'jiějie'],
    ],
    'The person after 跟 is his companion. 爷爷 is staying home.',
    [
      '你 跟 谁 一起 去 商场？',
      'Nǐ gēn shéi yìqǐ qù shāngchǎng?',
      'Who are you going to the mall with?',
    ],
    [
      '我 跟 奶奶 一起 去， 爷爷 在 家。',
      'Wǒ gēn nǎinai yìqǐ qù, yéye zài jiā.',
      'I’m going with Grandma. Grandpa’s at home.',
    ],
    ['谁 和 他 一起 去 商场？', 'Shéi hé tā yìqǐ qù shāngchǎng?', 'Who’s going to the mall with him?'],
  ),
  item(
    '就',
    '六点半',
    [
      ['六点半', 'liù diǎn bàn'],
      ['七点', 'qī diǎn'],
      ['七点半', 'qī diǎn bàn'],
    ],
    '七点 is when he leaves. 六点半 is when he gets up.',
    [
      '你 每 天 七 点 起床 吗？',
      'Nǐ měitiān qī diǎn qǐchuáng ma?',
      'Do you get up at seven every day?',
    ],
    [
      '我 六 点 半 就 起床 了， 七 点 出门。',
      'Wǒ liù diǎn bàn jiù qǐchuáng le, qī diǎn chūmén.',
      'I get up at six thirty. I leave at seven.',
    ],
    ['他 每 天 几 点 起床？', 'Tā měitiān jǐ diǎn qǐchuáng?', 'What time does he get up every day?'],
  ),
]

const firstBank5 = 'rice tea noodles milk water dumplings'
const secondBank5 = 'tv taxi computer plane phone train'
const paper5 = [
  // Sentences and pictures
  item(
    '女孩儿',
    'books2',
    'book books2 books3',
    '女孩儿 identifies the buyer. 两本 tells you to look for two books.',
    [
      '这 个 女孩儿 买 了 两 本 书。',
      'Zhè ge nǚháir mǎi le liǎng běn shū.',
      'This girl bought two books.',
    ],
  ),
  item(
    '起来',
    'clock7',
    'clock7 clock3 clock830',
    '快起来 urges someone to get up. 七点 gives the time.',
    ['快 起来， 已经 七 点 了！', 'Kuài qǐlái, yǐjīng qī diǎn le!', 'Get up, it’s already seven!'],
  ),
  item(
    '外国',
    'plane',
    'train taxi plane',
    '外国 describes the friend. 坐飞机 tells you how the friend will travel.',
    [
      '我 的 外国 朋友 坐 飞机 来 看 我。',
      'Wǒ de wàiguó péngyou zuò fēijī lái kàn wǒ.',
      'My friend from abroad is flying in to see me.',
    ],
  ),
  item(
    '虽然',
    'sun',
    'rain snow sun',
    '晴天 tells you it is sunny. 但是 introduces a contrast with the cold.',
    [
      '今天 虽然 是 晴 天， 但是 很 冷。',
      'Jīntiān suīrán shì qíngtiān, dànshì hěn lěng.',
      'Although it’s sunny today, it’s cold.',
    ],
  ),
  item(
    '床',
    'chair',
    'table chair shirt',
    '床旁边 tells you where the object is. The object is a chair.',
    ['床 旁边 有 椅子。', 'Chuáng pángbiān yǒu yǐzi.', 'There is a chair by the bed.'],
  ),
  // Dialogue matching
  item(
    '鱼',
    'dumplings',
    firstBank5,
    '鱼肉 is the filling. The speakers are talking about 饺子, dumplings.',
    [
      '这些 饺子 里面 是 鱼 肉 吗？',
      'Zhèxiē jiǎozi lǐmiàn shì yú ròu ma?',
      'Are these dumplings filled with fish?',
    ],
    ['是 的， 你 吃 一 个 吧。', 'Shì de, nǐ chī yí ge ba.', 'Yes, try one.'],
  ),
  item(
    '让',
    'milk',
    firstBank5,
    '让 introduces what Mom asked for. 牛奶 names the drink.',
    ['妈妈 让 你 买 什么？', 'Māma ràng nǐ mǎi shénme?', 'What did Mom ask you to buy?'],
    ['牛奶， 明天 早饭 喝。', 'Niúnǎi, míngtiān zǎofàn hē.', 'Milk for breakfast tomorrow.'],
  ),
  item(
    '那么',
    'noodles',
    firstBank5,
    '那么多 refers to the large amount of food. 面条儿 means noodles.',
    [
      '你 怎么 做 了 那么 多 面条儿？',
      'Nǐ zěnme zuò le nàme duō miàntiáor?',
      'Why did you make so many noodles?',
    ],
    ['有 三 个 朋友 要 来。', 'Yǒu sān ge péngyou yào lái.', 'Three friends are coming.'],
  ),
  item(
    '下来',
    'water',
    firstBank5,
    '下来 means come down. 水 is the drink that the first speaker offers.',
    [
      '你 从 楼 上 下来 喝 水 吧。',
      'Nǐ cóng lóu shang xiàlái hē shuǐ ba.',
      'Come downstairs and have some water.',
    ],
    ['好， 我 就 来。', 'Hǎo, wǒ jiù lái.', 'Okay, I’m coming.'],
  ),
  item(
    '奶茶',
    'tea',
    firstBank5,
    'The reply chooses 绿茶. Look for a cup of tea.',
    ['你 要 奶茶 吗？', 'Nǐ yào nǎichá ma?', 'Would you like milk tea?'],
    ['不， 我 要 绿茶。', 'Bù, wǒ yào lǜchá.', 'No, I’ll have green tea.'],
  ),
  item(
    '路',
    'taxi',
    secondBank5,
    'The station is their destination. 出租车 is how they plan to get there.',
    ['去 火车 站 的 路 远 吗？', 'Qù huǒchē zhàn de lù yuǎn ma?', 'Is it far to the train station?'],
    [
      '有点儿 远， 我们 坐 出租车 吧。',
      'Yǒudiǎnr yuǎn, wǒmen zuò chūzūchē ba.',
      'A little far. Let’s take a taxi.',
    ],
  ),
  item(
    '进来',
    'phone',
    secondBank5,
    'The visitor has to wait because the speaker is making a phone call.',
    ['我 能 进来 吗？', 'Wǒ néng jìnlái ma?', 'May I come in?'],
    [
      '等 一下， 我 正在 打电话。',
      'Děng yíxià, wǒ zhèngzài dǎ diànhuà.',
      'Just a moment. I’m on the phone.',
    ],
  ),
  item(
    '事情',
    'computer',
    secondBank5,
    '电脑坏了 names the problem. The computer has stopped working.',
    ['你 的 事情 做 完 了 吗？', 'Nǐ de shìqing zuò wán le ma?', 'Have you finished your work?'],
    [
      '电脑 坏 了， 什么 都 不 能 做。',
      'Diànnǎo huài le, shénme dōu bù néng zuò.',
      'The computer broke. I can’t do anything.',
    ],
  ),
  item(
    '笑',
    'tv',
    secondBank5,
    '笑 means to laugh. The source of the laughter is a program on TV.',
    ['大家 怎么 都 在 笑？', 'Dàjiā zěnme dōu zài xiào?', 'Why is everyone laughing?'],
    [
      '电视 里 的 小孩儿 太 好玩儿 了。',
      'Diànshì li de xiǎoháir tài hǎowánr le.',
      'The child on TV is so funny.',
    ],
  ),
  item(
    '过去',
    'train',
    secondBank5,
    '过去 means to go over there. 坐火车 gives the transport.',
    ['你 怎么 去 他 那儿？', 'Nǐ zěnme qù tā nàr?', 'How will you get to his place?'],
    ['我 坐 火车 过去。', 'Wǒ zuò huǒchē guòqù.', 'I’ll go there by train.'],
  ),
  // Dialogue and spoken question
  item(
    '词',
    '老师',
    [
      ['老师', 'lǎoshī'],
      ['同学', 'tóngxué'],
      ['爸爸', 'bàba'],
    ],
    'The suggestion at the end is 问老师, ask the teacher.',
    ['这 个 词 是 什么 意思？', 'Zhè ge cí shì shénme yìsi?', 'What does this word mean?'],
    [
      '我 也 不 知道， 去 问 老师 吧。',
      'Wǒ yě bù zhīdào, qù wèn lǎoshī ba.',
      'I don’t know either. Let’s ask the teacher.',
    ],
    ['他们 要 问 谁？', 'Tāmen yào wèn shéi?', 'Who will they ask?'],
  ),
  item(
    '因为',
    '下雨了',
    [
      ['太热了', 'tài rè le'],
      ['生病了', 'shēngbìng le'],
      ['下雨了', 'xià yǔ le'],
    ],
    '因为 introduces the reason. 下雨了 means it rained.',
    [
      '昨天 你们 怎么 没有 去 踢 足球？',
      'Zuótiān nǐmen zěnme méiyǒu qù tī zúqiú?',
      'Why didn’t you play soccer yesterday?',
    ],
    [
      '因为 下雨 了， 所以 我们 都 在 家。',
      'Yīnwèi xià yǔ le, suǒyǐ wǒmen dōu zài jiā.',
      'We all stayed home because it rained.',
    ],
    [
      '他们 为什么 没有 去 踢 足球？',
      'Tāmen wèi shénme méiyǒu qù tī zúqiú?',
      'Why didn’t they play soccer?',
    ],
  ),
  item(
    '名',
    '第二名',
    [
      ['第一名', 'dìyī míng'],
      ['第二名', 'dì’èr míng'],
      ['第三名', 'dìsān míng'],
    ],
    '没有 rejects first place. 第二名 gives the speaker’s result.',
    ['你 考 了 第 一 名 吗？', 'Nǐ kǎo le dìyī míng ma?', 'Did you come first in the exam?'],
    ['没有， 我 考 了 第 二 名。', 'Méiyǒu, wǒ kǎo le dì’èr míng.', 'No, I came second.'],
    ['他 考 了 第 几 名？', 'Tā kǎo le dì jǐ míng?', 'What place did the speaker get?'],
  ),
  item(
    '条',
    '两条',
    [
      ['两条', 'liǎng tiáo'],
      ['一条', 'yì tiáo'],
      ['三条', 'sān tiáo'],
    ],
    '条 counts trousers and 件 counts the other item. Listen for 两条.',
    ['你 买 了 三 条 裤子 吗？', 'Nǐ mǎi le sān tiáo kùzi ma?', 'Did you buy three pairs of trousers?'],
    [
      '我 买 了 两 条， 还 买 了 一 件 衣服。',
      'Wǒ mǎi le liǎng tiáo, hái mǎi le yí jiàn yīfu.',
      'I bought two pairs and a top.',
    ],
    ['她 买 了 几 条 裤子？', 'Tā mǎi le jǐ tiáo kùzi?', 'How many pairs of trousers did she buy?'],
  ),
  item(
    '左边',
    '左边',
    [
      ['右边', 'yòubian'],
      ['左边', 'zuǒbian'],
      ['后面', 'hòumiàn'],
    ],
    '左边 comes before 我的. The room on the right is empty.',
    ['你 的 房间 在 哪 边？', 'Nǐ de fángjiān zài nǎbiān?', 'Which side is your room on?'],
    [
      '左边 是 我 的， 右边 没有 人 住。',
      'Zuǒbian shì wǒ de, yòubian méiyǒu rén zhù.',
      'Mine is on the left. Nobody lives on the right.',
    ],
    ['他 的 房间 在 哪 边？', 'Tā de fángjiān zài nǎbiān?', 'Which side is his room on?'],
  ),
  item(
    '介绍',
    '同学',
    [
      ['老师', 'lǎoshī'],
      ['医生', 'yīshēng'],
      ['同学', 'tóngxué'],
    ],
    '介绍 signals an introduction. The person is identified as 我的同学.',
    [
      '我 给 你 介绍 一下， 这 是 我 的 同学。',
      'Wǒ gěi nǐ jièshào yíxià, zhè shì wǒ de tóngxué.',
      'Let me introduce my classmate.',
    ],
    ['你好， 很 高兴 认识 你。', 'Nǐ hǎo, hěn gāoxìng rènshi nǐ.', 'Hello, nice to meet you.'],
    ['他 介绍 的 是 谁？', 'Tā jièshào de shì shéi?', 'Who did he introduce?'],
  ),
  item(
    '手',
    '手',
    [
      ['手', 'shǒu'],
      ['头', 'tóu'],
      ['眼睛', 'yǎnjing'],
    ],
    '手 means hand. 有点儿疼 means it hurts a little.',
    ['你 身体 不 舒服 吗？', 'Nǐ shēntǐ bù shūfu ma?', 'Are you feeling unwell?'],
    ['我 的 手 有点儿 疼。', 'Wǒ de shǒu yǒudiǎnr téng.', 'My hand hurts a little.'],
    ['他 哪儿 疼？', 'Tā nǎr téng?', 'Where does he hurt?'],
  ),
  item(
    '往',
    '往右走',
    [
      ['往左走', 'wǎng zuǒ zǒu'],
      ['往右走', 'wǎng yòu zǒu'],
      ['往前走', 'wǎng qián zǒu'],
    ],
    'The direction follows 往. 右 means right, and five minutes is the walking time.',
    [
      '从 这儿 到 地铁 站 往 哪 边 走？',
      'Cóng zhèr dào dìtiě zhàn wǎng nǎbiān zǒu?',
      'Which way is the subway station from here?',
    ],
    [
      '往 右 走， 五 分钟 就 到 了。',
      'Wǎng yòu zǒu, wǔ fēnzhōng jiù dào le.',
      'Go right. You’ll be there in five minutes.',
    ],
    [
      '去 地铁 站 要 怎么 走？',
      'Qù dìtiě zhàn yào zěnme zǒu?',
      'How do you get to the subway station?',
    ],
  ),
  item(
    '快乐',
    '生日',
    [
      ['过年', 'guònián'],
      ['开学', 'kāixué'],
      ['生日', 'shēngrì'],
    ],
    '生日快乐 is the greeting for a birthday. The flowers are a birthday gift.',
    [
      '这 是 我 送 你 的 花~358， 生日 快乐！',
      'Zhè shì wǒ sòng nǐ de huā, shēngrì kuàilè!',
      'These flowers are for you. Happy birthday!',
    ],
    ['谢谢， 我 太 高兴 了！', 'Xièxie, wǒ tài gāoxìng le!', 'Thank you, I’m so happy!'],
    ['他们 在 过 什么？', 'Tāmen zài guò shénme?', 'What are they celebrating?'],
  ),
  item(
    '这么',
    '去上课',
    [
      ['去上课', 'qù shàngkè'],
      ['去上班', 'qù shàngbān'],
      ['去看病', 'qù kànbìng'],
    ],
    'The speaker has a Chinese class at school. 去上课 means to go to class.',
    ['你 这么 早 去 哪儿？', 'Nǐ zhème zǎo qù nǎr?', 'Where are you off to so early?'],
    [
      '我 今天 有 中文 课， 要 去 学校。',
      'Wǒ jīntiān yǒu Zhōngwén kè, yào qù xuéxiào.',
      'I have Chinese class today. I’m going to school.',
    ],
    ['她 这么 早 出门 做 什么？', 'Tā zhème zǎo chūmén zuò shénme?', 'Why is she leaving so early?'],
  ),
]

export const listeningTwo = [paper1, paper2, paper3, paper4, paper5]
