import { catalog } from './glossary.js'
import { translatePhrase } from './phrases.js'
import { counters, nearby, opposites, readingParts } from './word-notes.js'

// A joined word can have several vowels, several tones and a neutral ending.
// Use whole syllables to distinguish e.g. xièxie, shuǐguǒ and fāng'àn.
const syllables = new Set(
  `
  a ai an ang ao e ê ei en eng er o ou m n ng hm hng r
  ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu
  pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu
  ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu
  fa fan fang fei fen feng fo fou fu
  da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo
  ta tai tan tang tao te tei teng ti tian tiao tie ting tong tou tu tuan tui tun tuo
  na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nü nüe
  la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lü lüe
  ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo
  ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo
  ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo
  ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun
  qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun
  xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun
  zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo
  cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo
  sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo
  ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo
  za zai zan zang zao ze zei zen zeng zi zong zou zu zuan zui zun zuo
  ca cai can cang cao ce cen ceng ci cong cou cu cuan cui cun cuo
  sa sai san sang sao se sen seng si song sou su suan sui sun suo
  ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun
  wa wai wan wang wei wen weng wo wu
`
    .trim()
    .split(/\s+/),
)
const marks = ['', '\u0304', '\u0301', '\u030c', '\u0300', '']

function toneIndex(syllable) {
  const main = syllable.search(/[aeê]|ou/)
  if (main >= 0) return main
  if (/^h?[mn]g?$/.test(syllable)) return syllable.search(/[mn]/)
  return Math.max(...['i', 'o', 'u', 'ü'].map((v) => syllable.lastIndexOf(v)))
}

function convertWord(raw) {
  const suffix = raw.match(/\d+$/)?.[0]
  if (suffix && !/^[0-5]$/.test(suffix)) return
  const spelling = raw
    .replace(/\d+$/, '')
    .replace(/u:|v/g, 'ü')
    .replace(/U:|V/g, 'Ü')
    .normalize('NFD')
    .replace(/([jqxy]u)\u0308/gi, '$1')
  const plain = spelling.replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC')
  const lower = plain.toLowerCase()
  // Retain a split only if the entire rest of the word is readable. The
  // longest possible initial syllable is zhuang plus an optional erhua r.
  const parts = new Array(plain.length + 1)
  parts[plain.length] = true
  const letters = spelling.match(/.\p{M}*/gu)
  if (letters.length !== plain.length) return
  for (let start = plain.length - 1; start >= 0; start--) {
    for (let end = Math.min(start + 7, plain.length); end > start; end--) {
      if (!parts[end]) continue
      const syllable = lower.slice(start, end)
      if (
        !syllables.has(syllable) &&
        !/^[iuü]$/.test(lower) &&
        !(syllable.endsWith('r') && syllables.has(syllable.slice(0, -1)))
      )
        continue
      const i = toneIndex(syllable)
      const tones =
        letters
          .slice(start, end)
          .join('')
          .match(/[\u0300\u0301\u0304\u030c]/g) ?? []
      if (tones.length && (tones.length > 1 || !letters[start + i]?.includes(tones[0]))) continue
      const digit = end === plain.length && suffix ? Number(suffix) || 5 : undefined
      const tone = tones.length ? marks.indexOf(tones[0]) : (digit ?? 5)
      if ((digit && digit !== tone) || (tone !== 5 && i < 0)) continue
      const text = plain.slice(start, end)
      // Without a written apostrophe prefer kě + néng over kěn + éng,
      // and jiā + rén over jiār + én.
      const vowelNext = /^[aeo]/.test(lower.slice(end, end + 1))
      if (vowelNext && parts[start]) continue
      parts[start] = {
        marked: text.slice(0, i + 1) + marks[tone] + text.slice(i + 1),
        numbered: text + tone,
        end,
      }
      if (!vowelNext) break
    }
  }
  if (!parts[0]) return
  let marked = '',
    numbered = ''
  for (let i = 0; i < plain.length; i = parts[i].end) {
    marked += parts[i].marked
    numbered += parts[i].numbered
  }
  return { marked, numbered }
}

/** @param {string} text @returns {{marked:string, numbered:string}} */
export function convertPinyin(text) {
  let numbered = ''
  const marked = text
    .normalize('NFD')
    .replace(/(?:[uU]:|[A-Za-z]\p{M}*)+\d*|[^A-Za-z]+/gu, (raw) => {
      const word = /^[A-Za-z]/.test(raw) && convertWord(raw)
      numbered += word ? word.numbered : raw
      return word ? word.marked : raw
    })
  return { marked: marked.normalize('NFC'), numbered: numbered.normalize('NFC') }
}

// Allow attested dictionary variants of course pronunciations (tone sandhi,
// light syllables and 谁). Never remove tones wholesale for a polyphone.
const alternates = new Map(
  Object.entries({
    学生: 'xuésheng',
    不客气: 'bùkèqi',
    一半: 'yībàn',
    一些: 'yīxiē',
    一点儿: 'yīdiǎnr',
    那里: 'nàli',
    那边: 'nàbian',
    不要: 'bùyào',
    一下: 'yīxià',
    不错: 'bùcuò',
    后面: 'hòumian',
    回来: 'huílai',
    回去: 'huíqu',
    起来: 'qǐlai',
    网上: 'wǎngshàng',
    下来: 'xiàlai',
    一会儿: 'yīhuìr',
    一起: 'yīqǐ',
    小姐: 'xiǎojie',
    谁: 'shuí',
    照顾: 'zhàogu',
    力量: 'lìliang',
    一定: 'yīdìng',
    臭臭: 'chòuchou',
    别人: 'biéren',
    一切: 'yīqiè',
    一气之下: 'yīqìzhīxià',
    一样: 'yīyàng',
  }),
)
// Capitalized dictionary readings here point to surnames, titles, place
// abbreviations or brands. For example, Píng guǒ refers to Apple Inc.
const properReadings = new Set(
  '三 中 也 元 冷 别 剪 包 后 向 周 和 回 国 坐 墨 大学 山 左 年 张 从 怕 成 新 方言 时 书 楼 比 水 游 火 班 田 百 神 米 能 花 万 苹果 诗 贵 路 车 运河 里 钱 错 门 阴 离 雪 题 高 鱼'.split(
    ' ',
  ),
)
const reading = (py) =>
  py
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s’'·-]/g, '')
const byWord = new Map()
for (const entry of catalog) {
  for (const key of new Set([entry.hanzi, entry.traditional, entry.entryKey].filter(Boolean))) {
    if (!byWord.has(key)) byWord.set(key, [])
    byWord.get(key).push(entry)
  }
}

// Useful destinations and belongings in the location patterns outside the
// syllabus. Use the same checked sentences as the two-way translator.
for (const [hanzi, pinyin, example, related] of [
  ['图书馆', 'túshūguǎn', '我想去图书馆看书。', ['书', '看书', '书店']],
  ['地铁站', 'dìtiězhàn', '最近的地铁站在哪儿？', ['地铁', '车站']],
  ['火车站', 'huǒchēzhàn', '火车站在哪儿？', ['火车', '车站']],
  ['咖啡店', 'kāfēidiàn', '附近有咖啡店吗？', ['咖啡', '茶']],
  ['公园', 'gōngyuán', '我明天要去公园跑步。', ['跑步', '走路']],
  ['钱包', 'qiánbāo', '我的钱包在哪儿？', ['钱', '书包']],
  ['钥匙', 'yàoshi', '你的钥匙在哪儿？', ['门', '家']],
]) {
  byWord.set(hanzi, [{ hanzi, pinyin, pos: 'Noun', example, related }])
}
/** @param {string} hanzi @param {string} [pinyin]
 * @returns {{pos:string,counters:string[],related:string[],opposites:string[],examples:{hanzi:string,pinyin:string,english:string}[]}} */
export function wordInfo(hanzi, pinyin = '') {
  const marked = (/[0-5vV]|[uU]:/.test(pinyin) ? convertPinyin(pinyin).marked : pinyin).trim()
  const key = reading(marked)
  const entries = byWord.get(hanzi.trim()) ?? []
  const matches = entries.filter((entry) => {
    if (properReadings.has(entry.hanzi) && /^[A-Z]/.test(marked)) return false
    if (!key) return reading(entry.pinyin) === reading(entries[0].pinyin)
    return key === reading(entry.pinyin) || key === alternates.get(entry.hanzi)
  })
  const word = matches[0]?.hanzi
  const examples = []
  const tags = new Set()
  for (const entry of matches) {
    const pos = entry.pos || readingParts.get(word)
    if (pos) tags.add(pos)
    if (!entry.example) continue
    const sentence = translatePhrase(entry.example, 'zh')
    const py = entry.examplePy || sentence?.pinyin
    if (py)
      examples.push({
        hanzi: entry.example,
        pinyin: py,
        english: entry.translation ?? sentence?.english,
      })
  }
  return {
    pos: [...tags].join(' / '),
    counters: [...(counters.get(word) ?? [])],
    related: [...(nearby.get(word) ?? matches[0]?.related ?? [])],
    opposites: [...(opposites.get(word) ?? [])],
    examples,
  }
}
