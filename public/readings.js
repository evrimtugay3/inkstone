import {shortOne} from './short-one.js'
import {shortTwo} from './short-two.js'
import {lifeReads} from './life-reads.js'
import { editions } from './editions.js'
import { dialogues } from './level2-dialogues.js'
// Spaces mark tappable vocabulary. Punctuation is its own token.
// Evidence uses zero-based line indices. Existing review plans use each first question.
const library = [
  {
    id: 'morning',
    title: 'Monday morning',
    topic: 'Campus',
    level: 'Starter',
    genre: 'Story',
    intro: 'A student has one hour to get from bed to school.',
    lines: [
      ['今天 星期 一 。', 'Jīntiān xīngqīyī.', 'Today is Monday.'],
      ['我 早上 七 点 起床 。', 'Wǒ zǎoshang qī diǎn qǐchuáng.', 'I get up at seven.'],
      ['我 八 点 到 学校 。', 'Wǒ bā diǎn dào xuéxiào.', 'I get to school at eight.'],
      ['我 上午 学 汉语 。', 'Wǒ shàngwǔ xué Hànyǔ.', 'I study Chinese in the morning.'],
    ],
    questions: [
      {
        question: 'What time does the student arrive at school?',
        answer: '八点',
        other: '七点',
        evidence: 2,
      },
      {
        question: 'What time does the student get up?',
        answer: '七点',
        other: '六点',
        evidence: 1,
      },
      {
        question: 'What does the student study before lunch?',
        answer: '汉语',
        other: '电影',
        evidence: 3,
      },
    ],
  },
  {
    id: 'lunch',
    title: 'Lunch for two',
    topic: 'Food & drink',
    level: 'Starter',
    genre: 'Story',
    intro: 'Two siblings sit down together with different dishes in mind.',
    lines: [
      [
        '我 和 弟弟 去 饭店 吃 午饭 。',
        'Wǒ hé dìdi qù fàndiàn chī wǔfàn.',
        'My younger brother and I go out for lunch.',
      ],
      ['弟弟 想 吃 饺子 。', 'Dìdi xiǎng chī jiǎozi.', 'He wants dumplings.'],
      ['我 想 吃 米饭 和 鸡蛋 。', 'Wǒ xiǎng chī mǐfàn hé jīdàn.', 'I want rice and eggs.'],
      ['我们 都 喝 茶 。', 'Wǒmen dōu hē chá.', 'We both drink tea.'],
    ],
    questions: [
      { question: 'What do they both drink?', answer: '茶', other: '水', evidence: 3 },
      { question: 'Who goes out with the narrator?', answer: '弟弟', other: '妹妹', evidence: 0 },
      {
        question: 'What does the younger brother want to eat?',
        answer: '饺子',
        other: '米饭',
        evidence: 1,
      },
    ],
  },
  {
    id: 'cat',
    title: 'Where is the cat?',
    topic: 'At home',
    level: 'Starter',
    genre: 'Story',
    intro: 'A little sister spots a sleepy hiding place.',
    lines: [
      ['我 的 猫 在 哪儿 ？', 'Wǒ de māo zài nǎr?', 'Where is my cat?'],
      ['我 在 房间 里 找 它 。', 'Wǒ zài fángjiān li zhǎo tā.', 'I look for it in the room.'],
      ['妹妹 说 ： “ 看 ！ ”', 'Mèimei shuō: “Kàn!”', 'My little sister says, “Look!”'],
      [
        '猫 在 椅子 下 睡觉 呢 。',
        'Māo zài yǐzi xià shuìjiào ne.',
        'The cat is asleep under the chair.',
      ],
    ],
    questions: [
      { question: 'Where is the cat?', answer: '椅子下', other: '桌子上', evidence: 3 },
      {
        question: 'Who calls the narrator’s attention to the cat?',
        answer: '妹妹',
        other: '姐姐',
        evidence: 2,
      },
      {
        question: 'Where does the narrator first look?',
        answer: '房间里',
        other: '店里',
        evidence: 1,
      },
    ],
  },
  {
    id: 'rain',
    title: 'A change of plans',
    topic: 'Weather and health',
    level: 'Starter',
    genre: 'Story',
    intro: 'A reader has to rethink an afternoon outing.',
    lines: [
      [
        '今天 下午 我 想 去 书店 。',
        'Jīntiān xiàwǔ wǒ xiǎng qù shūdiàn.',
        'I want to go to the bookstore this afternoon.',
      ],
      ['现在 下雨 了 。', 'Xiànzài xià yǔ le.', 'It has started raining.'],
      ['我 在 家 看 书 。', 'Wǒ zài jiā kàn shū.', 'I read at home.'],
      ['明天 再 去 吧 ！', 'Míngtiān zài qù ba!', 'Let’s go tomorrow instead!'],
    ],
    questions: [
      { question: 'Why did the plan change?', answer: '下雨了', other: '生病了', evidence: 1 },
      {
        question: 'Where did the narrator originally plan to go?',
        answer: '书店',
        other: '学校',
        evidence: 0,
      },
      {
        question: 'When could the outing happen instead?',
        answer: '明天',
        other: '今天晚上',
        evidence: 3,
      },
    ],
  },
  {
    id: 'shop',
    title: 'A present for Dad',
    topic: 'Shopping',
    level: 'Starter',
    genre: 'Story',
    intro: 'Two siblings go shopping for a gift they know will get used.',
    lines: [
      ['爸爸 喜欢 喝 茶 。', 'Bàba xǐhuan hē chá.', 'Dad likes to drink tea.'],
      [
        '我 和 姐姐 去 商店 。',
        'Wǒ hé jiějie qù shāngdiàn.',
        'My older sister and I go to the shop.',
      ],
      ['这个 杯子 二 十 块 钱 。', 'Zhège bēizi èrshí kuài qián.', 'This cup costs twenty yuan.'],
      [
        '我们 给 爸爸 买 了 这个 杯子 。',
        'Wǒmen gěi bàba mǎi le zhège bēizi.',
        'We buy this cup for Dad.',
      ],
    ],
    questions: [
      { question: 'Who is the cup for?', answer: '爸爸', other: '姐姐', evidence: 3 },
      { question: 'What does Dad like to drink?', answer: '茶', other: '牛奶', evidence: 0 },
      {
        question: 'How much does the cup cost?',
        answer: '二十块钱',
        other: '十二块钱',
        evidence: 2,
      },
    ],
  },
  {
    id: 'movie',
    title: 'Movie night',
    topic: 'Calls and leisure',
    level: 'Starter',
    genre: 'Dialogue',
    intro: 'A phone call turns into an evening out.',
    lines: [
      ['朋友 给 我 打电话 。', 'Péngyou gěi wǒ dǎ diànhuà.', 'A friend calls me.'],
      [
        '“ 晚上 去 看 电影 吗 ？ ”',
        '“Wǎnshang qù kàn diànyǐng ma?”',
        '“Shall we see a movie tonight?”',
      ],
      ['“ 好 ！ 几 点 见 ？ ”', '“Hǎo! Jǐ diǎn jiàn?”', '“Sure! What time shall we meet?”'],
      [
        '“ 六 点 半 ， 电影院 见 ！ ”',
        '“Liù diǎn bàn, diànyǐngyuàn jiàn!”',
        '“See you at the cinema at six thirty!”',
      ],
    ],
    questions: [
      {
        question: 'When do the friends plan to meet?',
        answer: '六点半',
        other: '七点半',
        evidence: 3,
      },
      { question: 'Who makes the call?', answer: '朋友', other: '妹妹', evidence: 0 },
      {
        question: 'What does the caller suggest doing?',
        answer: '看电影',
        other: '吃晚饭',
        evidence: 1,
      },
    ],
  },
  {
    id: 'breakfast',
    title: 'The last bun',
    topic: 'Meals',
    level: 'Starter',
    genre: 'Story',
    intro: 'Breakfast is nearly over, but someone is still in bed.',
    lines: [
      [
        '今天 早饭 有 三 个 包子 。',
        'Jīntiān zǎofàn yǒu sān ge bāozi.',
        'There are three steamed buns for breakfast today.',
      ],
      ['爸爸 吃 了 一 个 。', 'Bàba chī le yí ge.', 'Dad eats one.'],
      ['我 也 吃 了 一 个 。', 'Wǒ yě chī le yí ge.', 'I have one too.'],
      [
        '桌子 上 还 有 一 个 包子 。',
        'Zhuōzi shang hái yǒu yí ge bāozi.',
        'There’s still one bun on the table.',
      ],
      ['这个 包子 是 谁 的 ？', 'Zhège bāozi shì shéi de?', 'Whose bun is it?'],
      ['妹妹 ， 起床 吧 ！', 'Mèimei, qǐchuáng ba!', 'Time to get up, little sister!'],
    ],
    questions: [
      {
        question: 'How many buns are there at the start?',
        answer: '三个',
        other: '两个',
        evidence: 0,
      },
      { question: 'Where is the remaining bun?', answer: '桌子上', other: '椅子上', evidence: 3 },
      { question: 'Who needs to get up?', answer: '妹妹', other: '爸爸', evidence: 5 },
    ],
  },
  {
    id: 'names',
    title: 'A name we share',
    topic: 'Campus',
    level: 'Starter',
    genre: 'Dialogue',
    intro: 'Two students meet on the first day of class.',
    lines: [
      ['“ 你好 ， 我 叫 小 雨 。 ”', '“Nǐ hǎo, wǒ jiào Xiǎoyǔ.”', '“Hi, my name is Xiaoyu.”'],
      [
        '“ 真 的 吗 ？ 我 也 叫 小 雨 ！ ”',
        '“Zhēn de ma? Wǒ yě jiào Xiǎoyǔ!”',
        '“Really? I’m Xiaoyu too!”',
      ],
      [
        '“ 你 的 雨 是 下雨 的 雨 吗 ？ ”',
        '“Nǐ de yǔ shì xià yǔ de yǔ ma?”',
        '“Is the yu in your name the one that means rain?”',
      ],
      ['“ 对 。 你 呢 ？ ”', '“Duì. Nǐ ne?”', '“Yes. How about you?”'],
      ['“ 我 也 是 ！ ”', '“Wǒ yě shì!”', '“Me too!”'],
      [
        '“ 老师 叫 小 雨 的 时候 ， 我们 两 个 都 说 ‘ 到 ’ 吧 ！ ”',
        '“Lǎoshī jiào Xiǎoyǔ de shíhou, wǒmen liǎng ge dōu shuō ‘dào’ ba!”',
        '“When the teacher calls Xiaoyu, let’s both say ‘Here!’”',
      ],
    ],
    questions: [
      { question: 'What is the first student’s name?', answer: '小雨', other: '小雪', evidence: 0 },
      {
        question: 'What helps them check the second character of the name?',
        answer: '下雨',
        other: '下课',
        evidence: 2,
      },
      { question: 'Who will call their name?', answer: '老师', other: '同学', evidence: 5 },
    ],
  },
  {
    id: 'snow',
    title: 'A snowy morning',
    topic: 'Weather and health',
    level: 'Starter',
    genre: 'Story',
    intro: 'Someone is up early to play in the snow.',
    lines: [
      ['今天 早上 雪 很 大 。', 'Jīntiān zǎoshang xuě hěn dà.', 'It’s snowing hard this morning.'],
      [
        '我 的 小 狗 在 外边 玩 。',
        'Wǒ de xiǎo gǒu zài wàibian wán.',
        'My puppy is playing outside.',
      ],
      ['我 在 家 里 看 它 。', 'Wǒ zài jiā li kàn tā.', 'I watch from inside.'],
      ['我 叫 它 回 家 。', 'Wǒ jiào tā huí jiā.', 'I call it back home.'],
      ['它 不 想 回 家 。', 'Tā bù xiǎng huí jiā.', 'It doesn’t want to come home.'],
      [
        '我 也 去 外边 玩 雪 了 ！',
        'Wǒ yě qù wàibian wán xuě le!',
        'So I go outside to play in the snow too!',
      ],
    ],
    questions: [
      {
        question: 'What does the narrator call the pet to do?',
        answer: '回家',
        other: '吃饭',
        evidence: 3,
      },
      { question: 'Which animal is playing outside?', answer: '小狗', other: '小猫', evidence: 1 },
      {
        question: 'Where is the narrator watching from?',
        answer: '家里',
        other: '学校',
        evidence: 2,
      },
    ],
  },
  {
    id: 'apples',
    title: 'Two apples',
    topic: 'Family',
    level: 'Starter',
    genre: 'Dialogue',
    intro: 'A big apple and a small one make for a tricky choice.',
    lines: [
      ['“ 这儿 有 两 个 苹果 。 ”', '“Zhèr yǒu liǎng ge píngguǒ.”', '“There are two apples here.”'],
      ['“ 一 个 大 ， 一 个 小 。 ”', '“Yí ge dà, yí ge xiǎo.”', '“One big, one small.”'],
      [
        '“ 弟弟 ， 你 要 哪个 ？ ”',
        '“Dìdi, nǐ yào nǎge?”',
        '“Which one do you want, little brother?”',
      ],
      ['“ 我 想 吃 大 的 。 ”', '“Wǒ xiǎng chī dà de.”', '“I want the big one.”'],
      ['“ 小 的 给 我 吗 ？ ”', '“Xiǎo de gěi wǒ ma?”', '“Do I get the small one?”'],
      [
        '“ 不 ， 大 的 我们 一 人 一半 。 小 的 给 妈妈 ！ ”',
        '“Bù, dà de wǒmen yì rén yíbàn. Xiǎo de gěi māma!”',
        '“No, let’s each have half of the big one. The small one is for Mom!”',
      ],
    ],
    questions: [
      {
        question: 'Who gets to choose an apple first?',
        answer: '弟弟',
        other: '妹妹',
        evidence: 2,
      },
      {
        question: 'Which apple does the younger brother want to eat?',
        answer: '大的',
        other: '小的',
        evidence: 3,
      },
      {
        question: 'Who gets the small apple in the end?',
        answer: '妈妈',
        other: '弟弟',
        evidence: 5,
      },
    ],
  },
  {
    id: 'bookshop',
    title: 'The smallest bookseller',
    topic: 'School life',
    level: 'Core',
    genre: 'Story',
    intro: 'A new shop at school has a very unusual member of staff.',
    lines: [
      [
        '我们 学校 里 有 一 家 新 书店 。',
        'Wǒmen xuéxiào li yǒu yì jiā xīn shūdiàn.',
        'There’s a new bookshop at our school.',
      ],
      [
        '下课 后 ， 我 去 那儿 看 书 。',
        'Xiàkè hòu, wǒ qù nàr kàn shū.',
        'After class, I go there to browse.',
      ],
      ['店 里 有 一 只 小 猫 。', 'Diàn li yǒu yì zhī xiǎo māo.', 'There’s a kitten in the shop.'],
      [
        '它 在 一 本 大 书 上 睡觉 。',
        'Tā zài yì běn dà shū shang shuìjiào.',
        'It’s asleep on a big book.',
      ],
      [
        '我 问 ： “ 它 叫 什么 名字 ？ ”',
        'Wǒ wèn: “Tā jiào shénme míngzi?”',
        'I ask, “What’s its name?”',
      ],
      [
        '卖 书 的 姐姐 说 ： “ 它 叫 小 书 。 ”',
        'Mài shū de jiějie shuō: “Tā jiào Xiǎoshū.”',
        'The young woman selling books says, “It’s called Xiaoshu, Little Book.”',
      ],
    ],
    questions: [
      { question: 'Where is the new shop?', answer: '学校里', other: '医院里', evidence: 0 },
      { question: 'When does the student visit?', answer: '下课后', other: '上课前', evidence: 1 },
      {
        question: 'What is the kitten sleeping on?',
        answer: '一本大书',
        other: '一件衣服',
        evidence: 3,
      },
    ],
  },
  {
    id: 'seat',
    title: 'A seat for two',
    topic: 'School life',
    level: 'Core',
    genre: 'Dialogue',
    intro: 'At the school bookshop, a regular visitor has claimed a chair.',
    lines: [
      [
        '“ 请问 ， 我 可以 坐 这儿 吗 ？ ”',
        '“Qǐngwèn, wǒ kěyǐ zuò zhèr ma?”',
        '“Excuse me, may I sit here?”',
      ],
      ['“ 这 是 小 书 的 椅子 。 ”', '“Zhè shì Xiǎoshū de yǐzi.”', '“That’s Xiaoshu’s chair.”'],
      ['“ 小 书 是 谁 ？ ”', '“Xiǎoshū shì shéi?”', '“Who’s Xiaoshu?”'],
      [
        '“ 是 书店 里 的 小 猫 。 你 看 ， 它 来 了 ！ ”',
        '“Shì shūdiàn li de xiǎo māo. Nǐ kàn, tā lái le!”',
        '“The bookshop kitten. Look, here it comes!”',
      ],
      [
        '“ 这 椅子 很 大 ， 我 和 它 都 可以 坐 。 ”',
        '“Zhè yǐzi hěn dà, wǒ hé tā dōu kěyǐ zuò.”',
        '“It’s a big chair. We can both sit on it.”',
      ],
      [
        '“ 好 吧 。 你 看 书 ， 它 睡觉 。 ”',
        '“Hǎo ba. Nǐ kàn shū, tā shuìjiào.”',
        '“All right. You can read, and it can sleep.”',
      ],
    ],
    questions: [
      { question: 'Whose chair is it?', answer: '小书', other: '老师', evidence: 1 },
      { question: 'What kind of animal is Xiaoshu?', answer: '小猫', other: '小狗', evidence: 3 },
      {
        question: 'What will the visitor do in the chair?',
        answer: '看书',
        other: '睡觉',
        evidence: 5,
      },
    ],
  },
  {
    id: 'call',
    title: 'A very early call',
    topic: 'Calls and leisure',
    level: 'Core',
    genre: 'Dialogue',
    intro: 'A friend calls to ask about class, but something is off.',
    lines: [
      [
        '“ 喂 ， 你 到 学校 了 吗 ？ ”',
        '“Wèi, nǐ dào xuéxiào le ma?”',
        '“Hello, are you at school yet?”',
      ],
      [
        '“ 没有 ， 我 还 在 家 睡觉 呢 。 ”',
        '“Méiyǒu, wǒ hái zài jiā shuìjiào ne.”',
        '“No, I’m still in bed at home.”',
      ],
      [
        '“ 都 八 点 了 ， 你 怎么 还 不 来 ？ ”',
        '“Dōu bā diǎn le, nǐ zěnme hái bù lái?”',
        '“It’s already eight. Why aren’t you here yet?”',
      ],
      [
        '“ 你 看 一下 手机 。 今天 星期 几 ？ ”',
        '“Nǐ kàn yíxià shǒujī. Jīntiān xīngqī jǐ?”',
        '“Check your phone. What day is it?”',
      ],
      ['“ 星期天 ！ ”', '“Xīngqītiān!”', '“Sunday!”'],
      [
        '“ 对 。 明天 学校 见 吧 ！ ”',
        '“Duì. Míngtiān xuéxiào jiàn ba!”',
        '“Exactly. See you at school tomorrow!”',
      ],
    ],
    questions: [
      {
        question: 'Where is the person who answers the call?',
        answer: '家',
        other: '学校',
        evidence: 1,
      },
      {
        question: 'What time does the caller mention?',
        answer: '八点',
        other: '七点',
        evidence: 2,
      },
      { question: 'What day is it?', answer: '星期天', other: '星期一', evidence: 4 },
    ],
  },
  {
    id: 'train',
    title: 'The train home',
    topic: 'Getting around',
    level: 'Core',
    genre: 'Story',
    intro: 'A student on the train home has one question about dinner.',
    lines: [
      [
        '星期 五 下午 ， 我 坐 火车 回 家 。',
        'Xīngqīwǔ xiàwǔ, wǒ zuò huǒchē huí jiā.',
        'On Friday afternoon I take the train home.',
      ],
      ['我 给 爸爸 打电话 。', 'Wǒ gěi bàba dǎ diànhuà.', 'I call Dad.'],
      [
        '爸爸 问 ： “ 你 几 点 到 ？ ”',
        'Bàba wèn: “Nǐ jǐ diǎn dào?”',
        'Dad asks, “When do you arrive?”',
      ],
      ['我 说 ： “ 六 点 半 。 ”', 'Wǒ shuō: “Liù diǎn bàn.”', 'I say, “Six thirty.”'],
      [
        '“ 那 你 七 点 能 到 家 吗 ？ ”',
        '“Nà nǐ qī diǎn néng dào jiā ma?”',
        '“Can you be home by seven, then?”',
      ],
      [
        '“ 能 ！ 今天 晚饭 吃 什么 ？ ”',
        '“Néng! Jīntiān wǎnfàn chī shénme?”',
        '“Yes! What’s for dinner?”',
      ],
      ['“ 你 爱 吃 的 饺子 ！ ”', '“Nǐ ài chī de jiǎozi!”', '“Your favorite dumplings!”'],
    ],
    questions: [
      {
        question: 'Which day does the student travel?',
        answer: '星期五',
        other: '星期六',
        evidence: 0,
      },
      { question: 'When does the train arrive?', answer: '六点半', other: '七点', evidence: 3 },
      { question: 'What is on the menu tonight?', answer: '饺子', other: '面条儿', evidence: 6 },
    ],
  },
  {
    id: 'clothes',
    title: 'One size too big',
    topic: 'Shopping',
    level: 'Core',
    genre: 'Dialogue',
    intro: 'Two sisters disagree about which outfit to buy.',
    lines: [
      [
        '“ 姐姐 ， 你 觉得 这 件 衣服 怎么样 ？ ”',
        '“Jiějie, nǐ juéde zhè jiàn yīfu zěnmeyàng?”',
        '“What do you think of this outfit, Sis?”',
      ],
      [
        '“ 很 漂亮 ， 你 穿 有点儿 大 吧 ？ ”',
        '“Hěn piàoliang, nǐ chuān yǒudiǎnr dà ba?”',
        '“It’s pretty. Isn’t it a bit big for you?”',
      ],
      ['“ 那 件 小 的 呢 ？ ”', '“Nà jiàn xiǎo de ne?”', '“What about that smaller one?”'],
      [
        '“ 那 件 一 百 元 ， 太 贵 了 。 ”',
        '“Nà jiàn yìbǎi yuán, tài guì le.”',
        '“That one’s a hundred yuan. Too expensive.”',
      ],
      [
        '“ 这 件 大 的 五 十 元 ， 我 买 这 件 吧 。 ”',
        '“Zhè jiàn dà de wǔshí yuán, wǒ mǎi zhè jiàn ba.”',
        '“The big one is fifty yuan. I’ll get this one.”',
      ],
      [
        '“ 你 现在 怎么 穿 ？ ”',
        '“Nǐ xiànzài zěnme chuān?”',
        '“How are you going to wear it now?”',
      ],
      ['“ 明年 穿 ！ ”', '“Míngnián chuān!”', '“I’ll wear it next year!”'],
    ],
    questions: [
      {
        question: 'How much is the smaller outfit?',
        answer: '一百元',
        other: '五十元',
        evidence: 3,
      },
      {
        question: 'Which size does the shopper decide to buy?',
        answer: '大的',
        other: '小的',
        evidence: 4,
      },
      { question: 'When does she plan to wear it?', answer: '明年', other: '今年', evidence: 6 },
    ],
  },
  {
    id: 'teacher',
    title: 'Dad’s teacher',
    topic: 'Language',
    level: 'Core',
    genre: 'Story',
    intro: 'A primary school pupil takes charge of a lesson at home.',
    lines: [
      [
        '妹妹 今年 七 岁 ， 是 小学生 。',
        'Mèimei jīnnián qī suì, shì xiǎoxuéshēng.',
        'My little sister is seven and goes to primary school.',
      ],
      ['她 喜欢 写 汉字 。', 'Tā xǐhuan xiě Hànzì.', 'She likes writing Chinese characters.'],
      [
        '爸爸 会 说 汉语 ， 不 会 写 汉字 。',
        'Bàba huì shuō Hànyǔ, bú huì xiě Hànzì.',
        'Dad speaks Chinese but can’t write the characters.',
      ],
      [
        '今天 晚上 ， 妹妹 给 爸爸 上课 。',
        'Jīntiān wǎnshang, mèimei gěi bàba shàngkè.',
        'This evening my sister gives Dad a lesson.',
      ],
      [
        '她 写 了 一 个 “ 人 ” 字 。',
        'Tā xiě le yí ge “rén” zì.',
        'She writes the character for “person.”',
      ],
      ['爸爸 也 写 了 一 个 。', 'Bàba yě xiě le yí ge.', 'Dad writes one too.'],
      [
        '妹妹 说 ： “ 很 好 ！ 明天 再 来 ！ ”',
        'Mèimei shuō: “Hěn hǎo! Míngtiān zài lái!”',
        'My sister says, “Very good! Come back tomorrow!”',
      ],
    ],
    questions: [
      { question: 'How old is the young teacher?', answer: '七岁', other: '九岁', evidence: 0 },
      { question: 'What can Dad already do?', answer: '说汉语', other: '写汉字', evidence: 2 },
      { question: 'When does the lesson take place?', answer: '晚上', other: '上午', evidence: 3 },
    ],
  },
  {
    id: 'song',
    title: 'A familiar song',
    topic: 'Calls and leisure',
    level: 'Core',
    genre: 'Story',
    intro: 'A voice turns a quiet evening into a guessing game.',
    lines: [
      [
        '晚上 ， 我 在 房间 里 看 书 。',
        'Wǎnshang, wǒ zài fángjiān li kàn shū.',
        'In the evening I’m reading in my room.',
      ],
      ['我 听见 有 人 唱 歌 。', 'Wǒ tīngjiàn yǒu rén chànggē.', 'I hear someone singing.'],
      ['是 哥哥 在 唱 吗 ？', 'Shì gēge zài chàng ma?', 'Is it my older brother singing?'],
      [
        '哥哥 在 书店 上班 ， 还 没有 回 家 。',
        'Gēge zài shūdiàn shàngbān, hái méiyǒu huí jiā.',
        'He works at the bookshop and hasn’t come home yet.',
      ],
      [
        '我 去 妈妈 的 房间 看 一下 。',
        'Wǒ qù māma de fángjiān kàn yíxià.',
        'I go to Mom’s room to take a look.',
      ],
      [
        '妈妈 在 听 哥哥 的 歌 ！',
        'Māma zài tīng gēge de gē!',
        'Mom is listening to my brother’s song!',
      ],
      [
        '她 说 ： “ 真 好听 ！ 再 听 一下 吧 。 ”',
        'Tā shuō: “Zhēn hǎotīng! Zài tīng yíxià ba.”',
        'She says, “It sounds lovely! Let’s listen again.”',
      ],
    ],
    questions: [
      {
        question: 'What is the narrator doing at first?',
        answer: '看书',
        other: '看电视',
        evidence: 0,
      },
      { question: 'Where does the brother work?', answer: '书店', other: '电影院', evidence: 3 },
      {
        question: 'Who is listening to the song in her room?',
        answer: '妈妈',
        other: '妹妹',
        evidence: 5,
      },
    ],
  },
  {
    id: 'tea',
    title: 'A new drink',
    topic: 'Food & drink',
    level: 'Core',
    genre: 'Dialogue',
    intro: 'Two friends turn a difficult choice into a little experiment.',
    lines: [
      [
        '“ 你 想 喝 什么 ？ 我 家 有 茶 ， 也 有 牛奶 。 ”',
        '“Nǐ xiǎng hē shénme? Wǒ jiā yǒu chá, yě yǒu niúnǎi.”',
        '“What would you like to drink? We have tea and milk.”',
      ],
      ['“ 我 都 想 喝 。 ”', '“Wǒ dōu xiǎng hē.”', '“I’d like both.”'],
      [
        '“ 那 我 给 你 两 个 杯子 吧 。 ”',
        '“Nà wǒ gěi nǐ liǎng ge bēizi ba.”',
        '“Then I’ll get you two cups.”',
      ],
      [
        '“ 我 要 一 个 杯子 ， 谢谢 。 ”',
        '“Wǒ yào yí ge bēizi, xièxie.”',
        '“I’d like one cup, thanks.”',
      ],
      [
        '“ 你 的 茶 里 要 一点儿 牛奶 吗 ？ ”',
        '“Nǐ de chá li yào yìdiǎnr niúnǎi ma?”',
        '“Would you like a little milk in your tea?”',
      ],
      [
        '“ 对 ！ 你 也 喝 一点儿 吧 。 ”',
        '“Duì! Nǐ yě hē yìdiǎnr ba.”',
        '“Yes! Try a little too.”',
      ],
      [
        '“ 真 好 喝 ！ 我 也 要 一 个 杯子 ！ ”',
        '“Zhēn hǎohē! Wǒ yě yào yí ge bēizi!”',
        '“Delicious! I’ll have a cup too!”',
      ],
    ],
    questions: [
      {
        question: 'How many cups does the host first offer?',
        answer: '两个',
        other: '一个',
        evidence: 2,
      },
      {
        question: 'How many cups does the guest need?',
        answer: '一个',
        other: '两个',
        evidence: 3,
      },
      {
        question: 'What does the guest want to add to the tea?',
        answer: '牛奶',
        other: '水',
        evidence: 4,
      },
    ],
  },
  {
    id: 'bookcat',
    title: 'The missing bookseller',
    topic: 'School life',
    level: 'Stretch',
    genre: 'Story',
    intro: 'The school bookshop is open, but its smallest resident is gone.',
    lines: [
      [
        '今天 书店 里 的 大 椅子 上 没有 小 书 。',
        'Jīntiān shūdiàn li de dà yǐzi shang méiyǒu Xiǎoshū.',
        'Today Xiaoshu isn’t on the big chair in the bookshop.',
      ],
      [
        '我 和 同学 在 店 里 找 它 。',
        'Wǒ hé tóngxué zài diàn li zhǎo tā.',
        'A classmate and I look for the kitten in the shop.',
      ],
      [
        '桌子 下 没有 ， 书 上 也 没有 。',
        'Zhuōzi xià méiyǒu, shū shang yě méiyǒu.',
        'It’s not under the table or on the books.',
      ],
      [
        '卖 书 的 姐姐 说 ： “ 你们 去 外边 看 一下 吧 。 ”',
        'Mài shū de jiějie shuō: “Nǐmen qù wàibian kàn yíxià ba.”',
        'The bookseller says, “Take a look outside.”',
      ],
      [
        '书店 外边 有 两 个 小朋友 。',
        'Shūdiàn wàibian yǒu liǎng ge xiǎopéngyǒu.',
        'There are two children outside the shop.',
      ],
      [
        '一 个 小朋友 正在 读 书 。',
        'Yí ge xiǎopéngyǒu zhèngzài dú shū.',
        'One child is reading aloud.',
      ],
      ['小 书 在 他 的 椅子 下 。', 'Xiǎoshū zài tā de yǐzi xià.', 'Xiaoshu is under his chair.'],
      ['它 也 在 听 呢 ！', 'Tā yě zài tīng ne!', 'It’s listening too!'],
    ],
    questions: [
      {
        question: 'Who helps the narrator look for the kitten?',
        answer: '同学',
        other: '老师',
        evidence: 1,
      },
      {
        question: 'Where does the bookseller suggest looking?',
        answer: '外边',
        other: '房间里',
        evidence: 3,
      },
      { question: 'How many children are outside?', answer: '两个', other: '三个', evidence: 4 },
    ],
  },
  {
    id: 'lostphone',
    title: 'Call me, please',
    topic: 'At home',
    level: 'Stretch',
    genre: 'Dialogue',
    intro: 'A missing phone leads to a sound in an unexpected place.',
    lines: [
      [
        '“ 妈妈 ， 你 看见 我 的 手机 了 吗 ？ ”',
        '“Māma, nǐ kànjiàn wǒ de shǒujī le ma?”',
        '“Mom, have you seen my phone?”',
      ],
      [
        '“ 你 早上 吃 早饭 的 时候 还 在 看 手机 。 ”',
        '“Nǐ zǎoshang chī zǎofàn de shíhou hái zài kàn shǒujī.”',
        '“You were still looking at it over breakfast this morning.”',
      ],
      [
        '“ 我 在 桌子 上 找 了 ， 没有 。 ”',
        '“Wǒ zài zhuōzi shang zhǎo le, méiyǒu.”',
        '“I checked the table. It isn’t there.”',
      ],
      [
        '“ 好 ， 我 现在 给 你 打电话 。 ”',
        '“Hǎo, wǒ xiànzài gěi nǐ dǎ diànhuà.”',
        '“All right, I’ll call you now.”',
      ],
      [
        '“ 我 听见 了 ！ 是 在 你 的 房间 里 吗 ？ ”',
        '“Wǒ tīngjiàn le! Shì zài nǐ de fángjiān li ma?”',
        '“I can hear it! Is it in your room?”',
      ],
      [
        '“ 不 在 。 你 看 一下 你 的 衣服 。 ”',
        '“Bú zài. Nǐ kàn yíxià nǐ de yīfu.”',
        '“No. Check your clothes.”',
      ],
      [
        '“ 找 到 了 ， 在 我 的 新 衣服 里 ！ ”',
        '“Zhǎodào le, zài wǒ de xīn yīfu li!”',
        '“Found it! It’s in my new clothes!”',
      ],
    ],
    questions: [
      {
        question: 'During which meal was the phone last seen?',
        answer: '早饭',
        other: '午饭',
        evidence: 1,
      },
      { question: 'What does Mom do to help?', answer: '打电话', other: '买手机', evidence: 3 },
      {
        question: 'Where does the phone turn up?',
        answer: '新衣服里',
        other: '桌子上',
        evidence: 6,
      },
    ],
  },
  {
    id: 'visit',
    title: 'An early visitor',
    topic: 'Family',
    level: 'Stretch',
    genre: 'Story',
    intro: 'Dad thinks he has time to cook before a familiar guest arrives.',
    lines: [
      [
        '姐姐 在 中国 上 大学 。',
        'Jiějie zài Zhōngguó shàng dàxué.',
        'My older sister goes to university in China.',
      ],
      [
        '昨天 晚上 ， 她 给 爸爸 打电话 。',
        'Zuótiān wǎnshang, tā gěi bàba dǎ diànhuà.',
        'She called Dad last night.',
      ],
      [
        '她 说 ： “ 我 明天 中午 到 家 。 ”',
        'Tā shuō: “Wǒ míngtiān zhōngwǔ dào jiā.”',
        'She said, “I’ll be home at noon tomorrow.”',
      ],
      [
        '今天 早上 ， 爸爸 去 超市 买 菜 。',
        'Jīntiān zǎoshang, bàba qù chāoshì mǎi cài.',
        'This morning Dad goes to the supermarket for vegetables.',
      ],
      [
        '他 想 给 姐姐 做 午饭 。',
        'Tā xiǎng gěi jiějie zuò wǔfàn.',
        'He wants to make lunch for my sister.',
      ],
      [
        '九 点 半 ， 爸爸 回 到 家 。',
        'Jiǔ diǎn bàn, bàba huídào jiā.',
        'At nine thirty Dad gets home.',
      ],
      [
        '他 听见 有 人 说 ： “ 爸爸 ， 来 吃 早饭 吧 ！ ”',
        'Tā tīngjiàn yǒu rén shuō: “Bàba, lái chī zǎofàn ba!”',
        'He hears someone say, “Dad, come and have breakfast!”',
      ],
      [
        '是 姐姐 ！ 她 八 点 到 家 ， 还 给 我们 做 了 早饭 。',
        'Shì jiějie! Tā bā diǎn dào jiā, hái gěi wǒmen zuò le zǎofàn.',
        'It’s my sister! She got home at eight and even made us breakfast.',
      ],
    ],
    questions: [
      {
        question: 'When did the sister say she would arrive?',
        answer: '中午',
        other: '晚上',
        evidence: 2,
      },
      { question: 'Which meal did Dad plan to make?', answer: '午饭', other: '早饭', evidence: 4 },
      {
        question: 'When did the sister actually arrive?',
        answer: '八点',
        other: '九点半',
        evidence: 7,
      },
    ],
  },
  {
    id: 'taxi',
    title: 'The other school',
    topic: 'Getting around',
    level: 'Stretch',
    genre: 'Dialogue',
    intro: 'A rainy drive takes a student to a school that looks far too small.',
    lines: [
      [
        '“ 您 好 ， 我 想 去 大学 。 ”',
        '“Nín hǎo, wǒ xiǎng qù dàxué.”',
        '“Hello, I’d like to go to the university.”',
      ],
      [
        '“ 今天 雨 真 大 ！ 你 几 点 上课 ？ ”',
        '“Jīntiān yǔ zhēn dà! Nǐ jǐ diǎn shàngkè?”',
        '“It’s really pouring! What time does your class start?”',
      ],
      [
        '“ 九 点 。 现在 八 点 半 ， 还 有 半 个 小时 。 ”',
        '“Jiǔ diǎn. Xiànzài bā diǎn bàn, hái yǒu bàn ge xiǎoshí.”',
        '“Nine. It’s eight thirty now, so I have half an hour.”',
      ],
      ['“ 是 这儿 吗 ？ ”', '“Shì zhèr ma?”', '“Is this the place?”'],
      [
        '“ 不 是 ， 这 是 小学 ， 里 边 都 是 小朋友 ！ ”',
        '“Bú shì, zhè shì xiǎoxué, lǐbian dōu shì xiǎopéngyǒu!”',
        '“No, this is a primary school. It’s full of little kids!”',
      ],
      [
        '“ 对不起 ， 大学 在 哪儿 ？ ”',
        '“Duìbuqǐ, dàxué zài nǎr?”',
        '“Sorry, where’s the university?”',
      ],
      [
        '“ 在 那边 ， 书店 后 边 。 ”',
        '“Zài nàbiān, shūdiàn hòubian.”',
        '“Over there, behind the bookshop.”',
      ],
      [
        '“ 那 我们 再 开 两 分钟 吧 。 ”',
        '“Nà wǒmen zài kāi liǎng fēnzhōng ba.”',
        '“Then we’ll drive another two minutes.”',
      ],
    ],
    questions: [
      {
        question: 'What kind of school does the passenger want to reach?',
        answer: '大学',
        other: '小学',
        evidence: 0,
      },
      { question: 'What time does class start?', answer: '九点', other: '八点半', evidence: 2 },
      {
        question: 'How much more driving does the driver expect?',
        answer: '两分钟',
        other: '半个小时',
        evidence: 7,
      },
    ],
  },
  {
    id: 'lunchbox',
    title: 'Two kinds of lunch',
    topic: 'Meals',
    level: 'Stretch',
    genre: 'Story',
    intro: 'A pair of friends would each prefer what the other brought to school.',
    lines: [
      [
        '我 和 朋友 中午 在 学校 吃 饭 。',
        'Wǒ hé péngyou zhōngwǔ zài xuéxiào chī fàn.',
        'A friend and I have lunch at school.',
      ],
      [
        '今天 我 有 十 个 饺子 ， 是 爸爸 做 的 。',
        'Jīntiān wǒ yǒu shí ge jiǎozi, shì bàba zuò de.',
        'Today I have ten dumplings that Dad made.',
      ],
      [
        '朋友 的 午饭 是 米饭 和 鸡蛋 。',
        'Péngyou de wǔfàn shì mǐfàn hé jīdàn.',
        'My friend has rice and eggs for lunch.',
      ],
      [
        '她 看 了 看 我 的 饺子 ， 说 ： “ 我 也 想 吃 饺子 。 ”',
        'Tā kàn le kan wǒ de jiǎozi, shuō: “Wǒ yě xiǎng chī jiǎozi.”',
        'She looks at my dumplings and says, “I’d like some dumplings too.”',
      ],
      [
        '我 说 ： “ 我 想 吃 鸡蛋 ！ ”',
        'Wǒ shuō: “Wǒ xiǎng chī jīdàn!”',
        'I say, “I’d love an egg!”',
      ],
      ['我 给 她 五 个 饺子 。', 'Wǒ gěi tā wǔ ge jiǎozi.', 'I give her five dumplings.'],
      [
        '她 给 我 一 个 鸡蛋 和 一些 米饭 。',
        'Tā gěi wǒ yí ge jīdàn hé yìxiē mǐfàn.',
        'She gives me an egg and some rice.',
      ],
      [
        '我们 都 说 ： “ 明天 也 一 人 一半 吧 ！ ”',
        'Wǒmen dōu shuō: “Míngtiān yě yì rén yíbàn ba!”',
        'We both say, “Let’s split our lunches tomorrow too!”',
      ],
    ],
    questions: [
      { question: 'Who made the dumplings?', answer: '爸爸', other: '妈妈', evidence: 1 },
      {
        question: 'What did the friend bring to school?',
        answer: '米饭和鸡蛋',
        other: '饺子和鸡蛋',
        evidence: 2,
      },
      { question: 'How many dumplings change hands?', answer: '五个', other: '十个', evidence: 5 },
    ],
  },
  {
    id: 'readingclub',
    title: 'A very quiet audience',
    topic: 'School life',
    level: 'Stretch',
    genre: 'Story',
    intro: 'Story hour begins at the school bookshop, and a small listener has other plans.',
    lines: [
      [
        '星期天 下午 ， 学校 的 书店 里 来 了 五 个 小朋友 。',
        'Xīngqītiān xiàwǔ, xuéxiào de shūdiàn li lái le wǔ ge xiǎopéngyǒu.',
        'On Sunday afternoon, five children come to the school bookshop.',
      ],
      ['他们 想 听 我 读 书 。', 'Tāmen xiǎng tīng wǒ dú shū.', 'They’d like me to read to them.'],
      [
        '我 问 ： “ 你们 喜欢 小 狗 吗 ？ ”',
        'Wǒ wèn: “Nǐmen xǐhuan xiǎo gǒu ma?”',
        'I ask, “Do you like puppies?”',
      ],
      [
        '一 个 小朋友 说 ： “ 我们 想 听 小 猫 的 事 ！ ”',
        'Yí ge xiǎopéngyǒu shuō: “Wǒmen xiǎng tīng xiǎo māo de shì!”',
        'One child says, “We want to hear about a kitten!”',
      ],
      [
        '我 找 了 一 本 书 ， 坐 在 大 椅子 上 。',
        'Wǒ zhǎo le yì běn shū, zuò zài dà yǐzi shang.',
        'I find a book and sit on the big chair.',
      ],
      [
        '我 读 了 十 分钟 ， 大家 都 不 说话 。',
        'Wǒ dú le shí fēnzhōng, dàjiā dōu bù shuōhuà.',
        'I read for ten minutes. Everyone is quiet.',
      ],
      [
        '“ 小 书 也 在 听 吗 ？ ” 我 问 。',
        '“Xiǎoshū yě zài tīng ma?” Wǒ wèn.',
        '“Is Xiaoshu listening too?” I ask.',
      ],
      [
        '小朋友 们 说 ： “ 它 在 你 的 椅子 下 睡觉 呢 ！ ”',
        'Xiǎopéngyǒumen shuō: “Tā zài nǐ de yǐzi xià shuìjiào ne!”',
        'The children say, “It’s asleep under your chair!”',
      ],
    ],
    questions: [
      {
        question: 'How many children come to the shop?',
        answer: '五个',
        other: '十个',
        evidence: 0,
      },
      {
        question: 'Which animal do the children want to hear about?',
        answer: '小猫',
        other: '小狗',
        evidence: 3,
      },
      { question: 'What is Xiaoshu actually doing?', answer: '睡觉', other: '看书', evidence: 7 },
    ],
  },
  {
    id: 'letter',
    title: 'Three characters for Mom',
    topic: 'Language',
    level: 'Stretch',
    genre: 'Story',
    intro: 'A student brings a three-character message home from class.',
    lines: [
      [
        '我 在 大学 学 了 一 个 月 的 汉语 。',
        'Wǒ zài dàxué xué le yí ge yuè de Hànyǔ.',
        'I’ve studied Chinese at university for a month.',
      ],
      [
        '今天 老师 问 ： “ 你们 会 写 哪些 汉字 ？ ”',
        'Jīntiān lǎoshī wèn: “Nǐmen huì xiě nǎxiē Hànzì?”',
        'Today our teacher asks, “Which Chinese characters can you write?”',
      ],
      [
        '同学 们 有的 写 “ 中国 ” ， 有的 写 “ 学校 ” 。',
        'Tóngxuémen yǒu de xiě “Zhōngguó”, yǒu de xiě “xuéxiào”.',
        'Some classmates write “China,” others write “school.”',
      ],
      [
        '我 写 了 三 个 字 ： “ 我 爱 你 ” 。',
        'Wǒ xiě le sān ge zì: “Wǒ ài nǐ.”',
        'I write three characters, “I love you.”',
      ],
      [
        '晚上 回 到 家 ， 我 给 妈妈 看 这 三 个 字 。',
        'Wǎnshang huídào jiā, wǒ gěi māma kàn zhè sān ge zì.',
        'When I get home that evening, I show Mom the three characters.',
      ],
      [
        '她 问 我 ： “ 这个 字 怎么 读 ？ ”',
        'Tā wèn wǒ: “Zhège zì zěnme dú?”',
        'She asks me, “How do you read this one?”',
      ],
      ['我 说 ： “ 爱 。 ”', 'Wǒ shuō: “Ài.”', 'I say, “Ài. Love.”'],
      [
        '她 也 写 了 三 个 字 ， 给 我 看 。',
        'Tā yě xiě le sān ge zì, gěi wǒ kàn.',
        'She writes three characters of her own and shows me.',
      ],
      ['是 “ 我 爱 你 ” ！', 'Shì “Wǒ ài nǐ”!', 'It’s “I love you”!'],
    ],
    questions: [
      {
        question: 'How long has the narrator studied Chinese?',
        answer: '一个月',
        other: '一年',
        evidence: 0,
      },
      {
        question: 'Which message does the narrator write?',
        answer: '我爱你',
        other: '我爱书',
        evidence: 3,
      },
      { question: 'Who sees the characters at home?', answer: '妈妈', other: '老师', evidence: 4 },
    ],
  },
  {
    id: 'reunion',
    title: 'An old friend at the movies',
    topic: 'Calls and leisure',
    level: 'Stretch',
    genre: 'Dialogue',
    intro: 'Two former classmates are at the same cinema but can’t find each other.',
    lines: [
      [
        '“ 喂 ， 我 到 电影院 了 ， 你 在 哪儿 ？ ”',
        '“Wèi, wǒ dào diànyǐngyuàn le, nǐ zài nǎr?”',
        '“Hi, I’m at the cinema. Where are you?”',
      ],
      [
        '“ 我 也 到 了 ， 正在 找 你 呢 ！ ”',
        '“Wǒ yě dào le, zhèngzài zhǎo nǐ ne!”',
        '“I’m here too. I’m looking for you!”',
      ],
      [
        '“ 我们 上 小学 的 时候 天 天 见 。 现在 你 还 认识 我 吗 ？ ”',
        '“Wǒmen shàng xiǎoxué de shíhou tiāntiān jiàn. Xiànzài nǐ hái rènshi wǒ ma?”',
        '“We saw each other every day in primary school. Would you still recognize me?”',
      ],
      [
        '“ 认识 ， 你 今天 穿 什么 衣服 ？ ”',
        '“Rènshi, nǐ jīntiān chuān shénme yīfu?”',
        '“Of course. What are you wearing today?”',
      ],
      [
        '“ 我 穿 了 件 新 衣服 ， 正在 看 一 本 中文 书 。 ”',
        '“Wǒ chuān le jiàn xīn yīfu, zhèngzài kàn yì běn Zhōngwén shū.”',
        '“I have a new outfit on. I’m reading a Chinese book.”',
      ],
      [
        '“ 你 是 那个 在 喝 水 的 人 吗 ？ ”',
        '“Nǐ shì nàge zài hē shuǐ de rén ma?”',
        '“Are you the one drinking water?”',
      ],
      ['“ 不 ， 我 在 喝 茶 。 ”', '“Bù, wǒ zài hē chá.”', '“No, I’m drinking tea.”'],
      [
        '“ 我 看见 你 了 ！ 看 这边 ！ ”',
        '“Wǒ kànjiàn nǐ le! Kàn zhèbiān!”',
        '“I see you! Look this way!”',
      ],
    ],
    questions: [
      { question: 'Where are the friends meeting?', answer: '电影院', other: '书店', evidence: 0 },
      {
        question: 'Which school did they attend together?',
        answer: '小学',
        other: '大学',
        evidence: 2,
      },
      { question: 'Which drink identifies the friend?', answer: '茶', other: '水', evidence: 6 },
    ],
  },
]

function reading({ lines, questions, ...page }, course = '') {
  return {
    ...page,
    ...questions[0],
    course,
    questions,
    lines: lines.map(([cn, py, en, audio, image, alt]) => {
      // Keep stable vocabulary keys separate from display, clips and search.
      const keys = cn.trim().split(/\s+/u)
      const tokens = keys.map(k=>k.split('~')[0])
      const message=page.genre==='Messages'
      return {tokens,py,en,audio:message?undefined:audio,image,alt,
        speaker:message?audio:undefined, keys:keys.some(k=>k.includes('~'))?keys:undefined}
    }),
  }
}

export const courseReadings = [
  ...library.map((book) => reading(book, 'HSK 1')),
  ...dialogues.map((book) => reading(book, 'HSK 2')),
  ...shortOne.map(book=>reading(book,'HSK 1')),
  ...[...shortTwo,...lifeReads].map(book=>reading(book,'HSK 2')),
]
export const readings = [...courseReadings, ...editions.map((book) => reading(book))]
