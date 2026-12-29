import assert from 'node:assert/strict'
import test from 'node:test'
import { createSearchIndex, searchEntries, searchFilters } from '../public/global-search.js'
import { catalog } from '../public/glossary.js'
import { grammarBank } from '../public/grammar-bank.js'
import { readings } from '../public/readings.js'
import { icons } from '../public/icons.js'
import { wordKey } from '../public/levels.js'

const index = createSearchIndex(catalog, {})
const find = (term, filter = 'All') => searchEntries(index, term, filter)
const first = (query) => find(query)[0]

test('words match simplified, traditional, spaced, marked and numbered pinyin or English', () => {
  for (const query of [
    '学生',
    '學生',
    'student',
    'xuéshēng',
    'XUE SHENG',
    'xue2sheng1',
    'xue2 sheng1',
  ]) {
    assert.equal(first(query).key, '学生', query)
  }
  for (const query of ['nǚ', 'nü3', 'nv3', 'nu:3']) assert.equal(first(query).key, '女', query)
  assert.equal(first('ni3 hao3').key, '你好')
  assert.equal(first('我在北京学汉语').key, '北京')
  assert.ok(find('Campus', 'Words').some((item) => item.key === '学生'))
  assert.equal(find('HSK 2', 'Words').length, 200)
  assert.deepEqual(find('？！'), [])
})

test('tones prioritize matching senses and saved words use stable independent keys', () => {
  assert.equal(first('zhī').key, '只')
  assert.equal(first('zhi3').key, '只~only')
  assert.equal(first('隻').key, '只')
  assert.deepEqual(
    find('花', 'Words')
      .slice(0, 2)
      .map((x) => x.key),
    ['花', '花~358'],
  )
  const saved = searchEntries(index, '花', 'Saved', ['花~358'])
  assert.deepEqual(
    saved.map((x) => x.target),
    ['details:' + encodeURIComponent('花~358')],
  )
  assert.deepEqual(searchEntries(index, '', 'Saved', []), [])
  assert.deepEqual(
    find('', 'Words').map((v) => v.key),
    catalog.map(wordKey),
  )
})

test('stories open at the title or the matching Chinese, pinyin or English line', () => {
  assert.equal(first('Monday morning').target, '#library/morning')
  assert.equal(first('两个人的早饭').target, '#library/life-recipe')
  for (const query of ['今天星期一', 'jin1 tian1 xing1 qi1 yi1', 'Today is Monday']) {
    const hit = find(query, 'Stories').find((x) => x.title === 'Monday morning')
    assert.equal(hit.target, '#library/morning/line-1')
    assert.match(hit.subtitle, /^Line 1/)
  }
  assert.equal(first('Monday morning').target, '#library/morning')
  assert.equal(find('', 'Stories').length, readings.length)
})

test('grammar, guides, topics, listening sets and commands use existing destinations', () => {
  assert.equal(find('', 'Grammar').length, grammarBank.length)
  for (const lesson of grammarBank) {
    const expected = '#courses/grammar' + (lesson.level === 2 ? '2' : '') + '/' + lesson.id
    assert.equal(find(lesson.title, 'Grammar')[0].target, expected)
    assert.ok(find(lesson.examples[0].zh, 'Grammar').some((x) => x.target === expected))
  }
  assert.equal(first('grammar').target, '#courses/grammar')
  assert.equal(first('HSK 2 grammar').target, '#courses/grammar2')
  assert.equal(first('SIN 121').target, 'guide:121')
  assert.equal(first('SIN123').target, 'guide:123')
  assert.equal(first('Campus').target, '#courses/topic/Campus')
  assert.match(find('Home & family', 'Lessons')[0].target, /^#practice\/listening\/.+\/1$/)
  assert.equal(first('Flashcards').target, 'cards')
  assert.equal(first('translate').target, '#translate')
  assert.equal(first('Settings').target, 'activity')
  assert.equal(first('My classes').target, '#notebook/classes')
})

test('personal folders, exam plans, notes and edited words are local to the snapshot', () => {
  const notebook = {
    classFolders: {
      one: {
        title: 'Autumn workshop',
        course: 'SIN 121',
        week: '12',
        book: 'Introduction',
        unit: 'Unit 2',
        notes: 'Mandarin sandhi',
      },
    },
    classExams: {
      two: { title: 'Oral interview', kind: 'Final', course: 'SIN 121', date: '2026-12-23' },
    },
  }
  const personal = createSearchIndex(
    [{ hanzi: '花', entryKey: '花~358', english: 'floral bloom', note: 'garden club' }],
    notebook,
  )
  for (const query of ['Autumn workshop', 'Week 12', 'Introduction', 'Unit 2']) {
    assert.equal(searchEntries(personal, query, 'Classes')[0].target, '#notebook/classes/one')
  }
  assert.equal(searchEntries(personal, 'sandhi')[0].target, '#notebook/classes/one/notes')
  for (const query of ['Oral interview', '2026-12-23', 'Final']) {
    assert.equal(searchEntries(personal, query, 'Classes')[0].target, '#notebook/classes/exam/two')
  }
  assert.deepEqual(searchEntries(personal, 'Week 13', 'Classes'), [])
  assert.equal(searchEntries(personal, 'garden club')[0].key, '花~358')
  assert.deepEqual(searchEntries(createSearchIndex([], {}), 'Autumn workshop'), [])
  assert.deepEqual(find('garden club'), [])
})

test('the landing list is short, targets are unique, and every non-word icon exists', () => {
  assert.equal(find('  ').length, 6)
  assert.ok(find('').every((x) => x.group === 'Tools'))
  assert.equal(new Set(index.map((x) => x.target)).size, index.length)
  for (const row of index) {
    assert.ok(searchFilters.includes(row.group))
    if (!row.key) assert.ok(icons[row.icon], row.title)
    assert.match(
      row.target,
      /^(#|details:|guide:|cards$|tones$|dictation$|write$|sentence$|add$|activity$)/,
    )
  }
})

test('class search finds exams by time and lists every same-day plan in schedule order', () => {
  const exam = { title: 'Exam', kind: 'Midterm', course: 'SIN 121', date: '2028-02-29' }
  const personal = createSearchIndex([], {
    classExams: {
      old: exam,
      late: { ...exam, time: '15:30' },
      early: { ...exam, time: '09:15' },
    },
  })
  const results = searchEntries(personal, exam.date, 'Classes')
  assert.deepEqual(
    results.map((x) => x.target),
    ['early', 'late', 'old'].map((id) => '#notebook/classes/exam/' + id),
  )
  assert.equal(results[0].subtitle, 'SIN 121 · Midterm · 2028-02-29 · 09:15')
  assert.equal(results[2].subtitle, 'SIN 121 · Midterm · 2028-02-29')
  assert.deepEqual(searchEntries(personal, '15:30', 'Classes'), [results[1]])
})
