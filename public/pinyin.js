const marks = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }
// In a numbered syllable prefer a/e, then the o in ou, otherwise its last vowel.
function marked(_, syl, tone) {
  if (tone === '5' || tone === '0') return syl
  const index = syl.includes('a')
    ? syl.indexOf('a')
    : syl.includes('e')
      ? syl.indexOf('e')
      : syl.includes('ou')
        ? syl.indexOf('ou')
        : Math.max(...Object.keys(marks).map((v) => syl.lastIndexOf(v)))
  return index < 0 ? _ : syl.slice(0, index) + marks[syl[index]][+tone - 1] + syl.slice(index + 1)
}
export function comparePinyin(input, answer) {
  const clean = (s) =>
    s
      .normalize('NFC')
      .toLowerCase()
      .replace(/u:|v/g, 'ü')
      .replace(/([a-zü]+)([0-5])/g, marked)
      .replace(/[\s'’-]/g, '')
  return clean(input) === clean(answer)
}
