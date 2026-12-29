import { compareExams, courseNames } from './classes.js'
import { pathPages, pathUrl } from './path-catalog.js'
import { grammarBank } from './grammar-bank.js'
import { words } from './lessons.js'
import { levels, wordKey } from './levels.js'
import { comparePinyin } from './pinyin.js'
import { readings } from './readings.js'
import { voiceSets } from './voices.js'

export const searchFilters = [
  'All',
  'Words',
  'Saved',
  'Stories',
  'Grammar',
  'Lessons',
  'Classes',
  'Tools',
]

// Only these fixed actions and local routes can be launched from search.
// Personal text is always content, never an action name or destination.
const shortcuts = [
  ['Flashcards', 'cards', 'Layers', 'Review vocabulary', 'decks'],
  ['Translate', '#translate', 'Languages', 'Dictionary and pinyin', 'translator'],
  [
    'Study dashboard',
    '#notebook/classes/dashboard',
    'CalendarDays',
    'SIN 107 and SIN 123 · Weekly plan',
    'today timetable homework',
  ],
  [
    'Unit mastery',
    '#notebook/classes/mastery',
    'ChartNoAxesColumn',
    'Accuracy and recall by lesson',
  ],
  [
    'Grammar explorer',
    '#notebook/classes/sin107/grammar',
    'BookOpenText',
    'SIN 107 · Compare patterns across HSK 1 and 2',
  ],
  [
    'SIN 107 sentence builder',
    '#notebook/classes/sin107/builder',
    'Rows3',
    'Reorder textbook practice sentences',
  ],
  [
    'Translation practice',
    '#notebook/classes/sin107/translate',
    'Languages',
    'SIN 107 · English to Chinese',
  ],
  ['Final exam simulator', '#notebook/classes/sin107/simulator', 'Clock3', 'SIN 107 · Timed exam'],
  ['My classes', '#notebook/classes', 'GraduationCap', 'Folders and exam plans', 'classes'],
  ['Library', '#library', 'Library', 'Stories and dialogues', 'books'],
  ['Practice tests', '#practice/tests', 'ScrollText', 'HSK mock exams', 'tests'],
  ['Study plan', '#today/plan', 'CalendarDays', 'Daily study planner', 'my plan'],
  ['Today', '#today', 'Sun', 'Daily study', 'home'],
  ['Learn', '#courses', 'BookOpen', 'Courses and study guides'],
  [
    'Guided learning',
    '#courses/path',
    'GraduationCap',
    'HSK 1 and 2 units and checkpoints',
    'learning path',
  ],
  ['Practice', '#practice', 'Layers', 'Build a skill'],
  ['Notebook', '#notebook', 'NotebookPen', 'Vocabulary and saved words', 'my words'],
  ['Progress', '#progress', 'ChartNoAxesColumn', 'Weekly report and study statistics', 'stats'],
  [
    'Skill trends',
    '#progress/skills',
    'ChartNoAxesColumn',
    'First tries and targeted practice',
    'accuracy',
  ],
  [
    'Review calendar',
    '#progress/calendar',
    'CalendarDays',
    'Scheduled reviews and study days',
    'forecast',
  ],
  [
    'Vocabulary mastery',
    '#progress/words',
    'Layers',
    'Studied, forgotten and at-risk words',
    'word progress',
  ],
  [
    'Exam analytics',
    '#progress/exams',
    'ScrollText',
    'Compare practice tests and skills',
    'exam trends',
  ],
  ['HSK 1', '#courses/level', 'GraduationCap', 'HSK 3.0 vocabulary'],
  ['HSK 2', '#courses/level2', 'GraduationCap', 'HSK 3.0 vocabulary'],
  ['HSK 1 · Legacy', '#courses/legacy', 'BookOpen', 'HSK 2.0 vocabulary'],
  ['HSK 1 grammar', '#courses/grammar', 'BookOpenText', 'Patterns and examples', 'grammar'],
  ['HSK 2 grammar', '#courses/grammar2', 'BookOpenText', 'Patterns and examples', 'grammar'],
  ['Listening sets', '#practice/listening', 'Headphones', 'Recorded Mandarin'],
  ['Speaking practice', '#practice/speaking', 'AudioLines', 'Repeat, shadow and roleplay'],
  ['Tone trainer', 'tones', 'AudioLines', 'Identify Mandarin tones', 'tones'],
  ['Hanzi writing', 'write', 'Brush', 'Practice stroke order', 'handwriting'],
  ['Dictation', 'dictation', 'Ear', 'Listen and recall words'],
  ['Sentence builder', 'sentence', 'Rows3', 'Put words in order'],
  ['Confusing words', '#practice/pairs', 'Languages', 'Compare similar characters and words'],
  ['Mistake Notebook', '#practice/mistakes', 'History', 'Review mistakes'],
  ['Reading activity', '#library/activity', 'BookMarked', 'Reading history'],
  ['Saved sentences', '#notebook/sentences', 'Bookmark', 'Revisit bookmarked examples'],
  ['Add word', 'add', 'Plus', 'Create a notebook entry', 'new word'],
  [
    'HSK Standard Course',
    '#notebook/classes/sin107',
    'BookOpenText',
    'SIN 107 · Textbooks and study plan',
    'HSK 1 HSK 2 PDF Chinese syntax schedule',
  ],
  [
    'SIN 107 calendar',
    '#notebook/classes/sin107/calendar',
    'CalendarDays',
    'Weekly study schedule',
  ],
  [
    'SIN 107 workbook',
    '#notebook/classes/sin107/workbook',
    'PenLine',
    'Sentence practice and key words',
  ],
  [
    'SIN 107 exam prep',
    '#notebook/classes/sin107/prep',
    'GraduationCap',
    'Mixed mock exams and practice',
  ],
  ['SIN 107 smart review', '#notebook/classes/sin107/review', 'Repeat2', 'Review missed questions'],
  [
    'Chinese with Me',
    '#notebook/classes/books',
    'BookOpenText',
    'SIN 123 · Textbook and study plan',
    'textbooks PDF Chinese writing schedule hanzi 跟我学汉语',
  ],
  [
    'SIN 123 final',
    '#notebook/classes/books/final',
    'GraduationCap',
    'Exam preparation · Units 1–13',
    'Chinese writing final practice mock exam',
  ],
  [
    'Academic calendar',
    '#notebook/classes/books/calendar',
    'CalendarDays',
    'SIN 123 · Weekly schedule',
  ],
  ['Workbook', '#notebook/classes/books/workbook', 'PenLine', 'SIN 123 · Interactive exercises'],
  ['Smart review', '#notebook/classes/books/review', 'Repeat2', 'SIN 123 · Character review'],
  ['New folder', '#notebook/classes/new', 'Plus', 'Organize class materials'],
  ['Add exam', '#notebook/classes/add-exam', 'CalendarDays', 'Plan a class exam'],
  ['Settings', 'activity', 'Settings', 'Offline study and backups', 'preferences'],
]

function clean(value) {
  return value
    .toLowerCase()
    .replaceAll('u:', 'v')
    .normalize('NFD')
    .replaceAll('u\u0308', 'v')
    .replace(/[\p{M}'’]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function field(text, weight = 0, pinyin = false) {
  const value = clean(text || '')
  return { value, compact: value.replaceAll(' ', ''), weight, pinyin }
}

function entry(group, title, target, icon, subtitle, fields = []) {
  return { group, title, target, icon, subtitle, fields: [field(title), ...fields] }
}

function lessons() {
  const items = []
  for (const level of [1, 2]) {
    const topics = words.filter((word) => levels[wordKey(word)] === level).map((word) => word.topic)
    for (const topic of new Set(topics)) {
      const path = level === 1 ? '#courses/topic/' : '#courses/topic2/'
      const subtitle = 'HSK ' + level + ' · Vocabulary'
      items.push(
        entry('Lessons', topic, path + encodeURIComponent(topic), 'BookOpen', subtitle, [
          field(subtitle, 4),
        ]),
      )
    }
  }
  for (const [code, name] of courseNames) {
    items.push(
      entry('Lessons', name, 'guide:' + code.split(' ')[1], 'ScrollText', code + ' · Study guide', [
        field(code),
      ]),
    )
  }
  for (const set of voiceSets) {
    const target = '#practice/listening/' + set.slug + '/1'
    items.push(
      entry('Lessons', set.title, target, 'Headphones', 'Listening · ' + set.category, [
        field('Listening ' + set.category, 4),
      ]),
    )
  }
  return items
}

function stories() {
  return readings.map((book) => {
    const target = '#library/' + book.id
    const subtitle = [book.zhTitle, book.course || book.level, book.genre]
      .filter(Boolean)
      .join(' · ')
    const item = entry('Stories', book.title, target, 'BookOpen', subtitle, [
      field(book.zhTitle),
      field(book.series, 2),
      field(book.topic, 3),
      field(subtitle, 4),
      field(book.intro, 6),
    ])
    // Keep each line separate to avoid inventing matches across sentence boundaries.
    for (const [index, line] of book.lines.entries()) {
      const zh = line.tokens.join('')
      const number = index + 1
      for (const [text, pinyin] of [
        [zh, false],
        [line.py, true],
        [line.en, false],
      ]) {
        item.fields.push({
          ...field(text, 7, pinyin),
          target: target + '/line-' + number,
          subtitle: 'Line ' + number + ' · ' + text,
        })
      }
    }
    return item
  })
}

function grammar() {
  return grammarBank.map((lesson) => {
    const path = lesson.level === 1 ? '#courses/grammar/' : '#courses/grammar2/'
    const subtitle = 'HSK ' + lesson.level + ' · ' + lesson.pattern
    return entry('Grammar', lesson.title, path + lesson.id, 'BookOpenText', subtitle, [
      field(lesson.pattern, 1),
      field(subtitle, 4),
      field(lesson.note, 6),
      field(lesson.tip, 6),
      ...lesson.examples.flatMap((ex) => [field(ex.zh, 7), field(ex.py, 7, true), field(ex.en, 7)]),
    ])
  })
}

function vocabulary(word) {
  const key = wordKey(word)
  const item = entry('Words', word.hanzi, 'details:' + encodeURIComponent(key), '', word.english, [
    field(word.traditional),
    field(word.pinyin, 0, true),
    field(word.english),
    field(word.topic, 4),
    field(levels[key] && 'HSK ' + levels[key], 4),
    field(word.course, 4),
    field(word.note, 6),
    field(word.example, 7),
    field(word.examplePy, 7, true),
    field(word.translation, 7),
  ])
  return { ...item, key, pinyin: word.pinyin, level: levels[key] }
}

function classes(notebook) {
  const hub = '#notebook/classes/'
  const items = []
  for (const [id, folder] of Object.entries(notebook.classFolders || {})) {
    const target = hub + encodeURIComponent(id)
    const subtitle = [folder.course, 'Week ' + folder.week, folder.book, folder.unit]
      .filter(Boolean)
      .join(' · ')
    items.push(
      entry('Classes', folder.title, target, 'GraduationCap', subtitle, [
        field(folder.course),
        field(courseNames.get(folder.course), 2),
        field(subtitle, 2),
        field(folder.book, 2),
        field(folder.unit, 2),
        field('Week ' + folder.week, 2),
        {
          ...field(folder.notes, 6),
          target: target + '/notes',
          subtitle: 'Class notes · ' + subtitle,
        },
      ]),
    )
  }
  const exams = Object.entries(notebook.classExams || {}).sort((a, b) => compareExams(a[1], b[1]))
  for (const [id, exam] of exams) {
    const subtitle = [exam.course, exam.kind, exam.date, exam.time].filter(Boolean).join(' · ')
    items.push(
      entry(
        'Classes',
        exam.title,
        hub + 'exam/' + encodeURIComponent(id),
        'CalendarDays',
        subtitle,
        [
          field(exam.course),
          field(exam.kind, 2),
          field(exam.date, 2),
          field(exam.time, 2),
          field(subtitle, 3),
        ],
      ),
    )
  }
  return items
}

// Cache only the published library. Rebuild personal entries on each opening.
let published
export function createSearchIndex(deck, notebook) {
  published ??= [
    ...shortcuts.map(([name, target, icon, description, alias]) =>
      entry('Tools', name, target, icon, description, [field(alias), field(description, 4)]),
    ),
    ...lessons(),
    ...pathPages.map((page) => {
      const subtitle = 'HSK ' + page.level + ' · ' + page.label
      return entry('Lessons', page.title, pathUrl(page.key), 'GraduationCap', subtitle, [
        field(subtitle, 2),
        field(page.goal, 5),
      ])
    }),
    ...grammar(),
    ...stories(),
  ]
  return [...published, ...classes(notebook), ...deck.map(vocabulary)]
}

export function searchEntries(index, query, filter = 'All', saved = []) {
  if (!query.trim() && filter === 'All') return index.slice(0, 6)
  const term = clean(query)
  if (query.trim() && !term) return []
  const compact = term.replaceAll(' ', '')
  // Strip tone numbers only in pinyin fields. HSK levels, dates and course codes stay distinct.
  const syllables = term.replace(/([a-z])[0-5](?!\d)/g, '$1').replaceAll(' ', '')
  const bookmarks = new Set(saved)
  const matches = []
  for (const item of index) {
    if (filter === 'Saved' ? !bookmarks.has(item.key) : filter !== 'All' && item.group !== filter)
      continue
    let best = term ? Infinity : 0
    let hit
    if (term)
      for (const f of item.fields) {
        const needle = f.pinyin ? syllables : compact
        if (!f.compact.includes(needle)) continue
        const score =
          f.weight +
          (f.compact === needle
            ? 0
            : f.compact.startsWith(needle)
              ? 2
              : f.value.includes(' ' + term)
                ? 3
                : 5)
        if (score < best) {
          best = score
          hit = f
        }
      }
    if (!Number.isFinite(best)) continue
    if (hit?.pinyin && best === 0 && item.pinyin && comparePinyin(query, item.pinyin)) best--
    const result = hit?.target ? { ...item, target: hit.target, subtitle: hit.subtitle } : item
    matches.push({ result, score: best })
  }
  return matches.sort((a, b) => a.score - b.score).map(({ result }) => result)
}
