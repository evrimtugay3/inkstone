import { compareExams } from './classes.js'
import { examPlan } from './class-plan.js'
import {
  lessons,
  path107,
  lessonLabel,
  material107,
  weeks107,
  page107,
  scope107,
  slots107,
  practicedSlot,
} from './sin107.js'
import { units } from './sin123.js'
import { bookPath, readPage, weekTasks, weekDate, plusDays } from './textbook.js'
import { modeNames, timetable, scopeName } from './sin-study.js'

export const dashboard = '#notebook/classes/dashboard'
export const masteryPath = '#notebook/classes/mastery'
export const mondayOf = (date) =>
  plusDays(date, -((new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7))

/** @typedef {import('./classes.js').CourseBooks} Books */
/** @typedef {import('./classes.js').ClassExam} Exam */
/** @typedef {import('./classes.js').LabResult & {due?:string}} Score */
/** @typedef {{date:string,course:string,kind:string,title:string,detail:string,href:string,task?:string,done?:boolean,exam?:Exam,examId?:string}} Event */

// Two unaided recalls fill an item's two marks. Unseen items and misses
// remain in the denominator. Reading checkboxes never award mastery.
/** @param {(Score|undefined)[]} cards @param {string} today */
export function mastery(cards, today) {
  const seen = cards.filter((c) => c !== undefined)
  const hits = seen.reduce((n, c) => n + c.hits, 0)
  const attempts = seen.reduce((n, c) => n + c.hits + c.misses, 0)
  const points = seen.reduce((n, c) => n + Math.min(c.streak, 2), 0)
  const ready = seen.filter((c) => c.streak >= 2).length
  const missed = seen.filter((c) => !c.streak).length
  const due = seen.filter((c) => c.due && c.due <= today).length
  return {
    total: cards.length,
    seen: seen.length,
    ready,
    due,
    missed,
    hits,
    attempts,
    points,
    percent: cards.length ? Math.round((50 * points) / cards.length) : 0,
    accuracy: attempts ? Math.round((100 * hits) / attempts) : null,
  }
}
/** @param {Books} books @param {string} today */
export function masteryRows({ sin107 = {}, sin123 = {} }, today) {
  const syntax = lessons.map((u) => {
    const forLab = (kind) => u.items.map((_, i) => sin107.lab?.[kind + '-' + u.key + '-' + i])
    const parts = [
      {
        name: 'Key words',
        href: path107 + '/workbook/' + u.key,
        cards: material107([u.key], 'words').map((c) => sin107.review?.[c]),
      },
      {
        name: 'Sentence gaps',
        href: path107 + '/workbook/' + u.key,
        cards: material107([u.key], 'sentences').map((c) => sin107.review?.[c]),
      },
      { name: 'Sentence builder', href: path107 + '/builder/' + u.key, cards: forLab('builder') },
      { name: 'Translation', href: path107 + '/translate/' + u.key, cards: forLab('translate') },
    ]
    return {
      course: 'SIN 107',
      level: u.level,
      key: u.key,
      label: lessonLabel(u.key),
      title: u.title,
      zh: u.zh,
      href: path107 + '/' + u.key,
      ...mastery(
        parts.flatMap((p) => p.cards),
        today,
      ),
      parts: parts.map(({ name, href, cards }) => ({ name, href, ...mastery(cards, today) })),
    }
  })
  return [
    ...syntax,
    ...units.map((u) => {
      const marks = mastery(
        [...u.chars].map((c) => sin123.review?.[c]),
        today,
      )
      return {
        course: 'SIN 123',
        level: 0,
        key: u.id,
        label: 'Unit ' + u.id,
        title: u.title,
        zh: u.radicals,
        href: bookPath + '/' + u.id,
        ...marks,
        parts: [{ name: 'Character recall', href: bookPath + '/workbook/' + u.id, ...marks }],
      }
    }),
  ]
}

/** @param {Books} books @param {Record<string,Exam>} exams @param {string} today
 * @param {{folders:Parameters<typeof examPlan>[1],notebook:Parameters<typeof examPlan>[2]}} [context] */
export function studyAgenda({ sin107 = {}, sin123 = {} }, exams, today, context) {
  /** @type {Event[]} */
  const events = []
  const upcoming = Object.entries(exams).sort((a, b) => compareExams(a[1], b[1]))
  const practiced = new Map()
  if (context && upcoming.some(([, e]) => !e.units && e.date >= today)) {
    for (const r of context.notebook.log) {
      if (r.kind !== 'Words' && r.kind !== 'Dictation') continue
      if (!practiced.has(r.date)) practiced.set(r.date, new Set())
      practiced.get(r.date).add(r.id)
    }
  }
  for (const [id, e] of upcoming) {
    const href = '#notebook/classes/exam/' + id
    events.push({
      date: e.date,
      course: e.course,
      kind: 'exam',
      title: e.title,
      detail: e.time || 'Time not set',
      href,
    })
    const prep = { kind: 'prep', exam: e, examId: id, course: e.course }
    if (!e.units) {
      if (!context || e.date < today) continue
      const plan = examPlan(e, context.folders, context.notebook, today)
      for (const slot of plan.days) {
        events.push({
          ...prep,
          href,
          date: slot.date,
          title: slot.title,
          detail: e.title,
          done:
            slot.keys.length > 0 && slot.keys.every((key) => practiced.get(slot.date)?.has(key)),
        })
      }
      continue
    }
    if (e.course === 'SIN 107') {
      for (const s of slots107(e)) {
        const done = practicedSlot(sin107.rounds, id, s)
        events.push({
          date: s.date,
          ...prep,
          title: s.title,
          detail: e.title,
          href: href + '/' + s.date,
          done,
        })
      }
    } else if (e.course === 'SIN 123') {
      for (const s of timetable({ ...e, id }, sin123)) {
        events.push({
          date: s.date,
          ...prep,
          title: s.title,
          detail: e.title + ' · ' + s.done + '/' + s.total + ' practiced',
          href: href + '/' + s.date,
          done: s.done === s.total,
        })
      }
    }
  }
  if (sin107.start)
    for (const week of weeks107(sin107)) {
      for (const { lesson: l, date, name, id, page } of week.tasks) {
        events.push({
          date,
          course: 'SIN 107',
          kind: 'task',
          task: id,
          done: !!sin107.tasks?.[id],
          title: name,
          detail: lessonLabel(l.key) + ' · ' + l.title,
          href: id.endsWith('-review') ? path107 + '/workbook/' + l.key : page107(l.level, page),
        })
      }
    }
  if (sin123.start)
    for (const u of units) {
      for (const t of weekTasks(u)) {
        events.push({
          date: weekDate(sin123.start, u.id, t.offset),
          course: 'SIN 123',
          kind: 'task',
          task: t.id,
          done: !!sin123.tasks?.[t.id],
          title: t.name,
          detail: 'Unit ' + u.id + ' · ' + u.title,
          href: readPage(t.page, u.id),
        })
      }
    }
  for (const syntax of [true, false]) {
    const book = syntax ? sin107 : sin123
    const course = syntax ? 'SIN 107' : 'SIN 123',
      base = syntax ? path107 : bookPath
    const s = book.session
    if (s)
      events.push({
        date: today,
        course,
        kind: 'session',
        examId: s.exam,
        exam: s.exam && exams[s.exam]?.course === course ? exams[s.exam] : undefined,
        title: modeNames[s.mode],
        detail:
          (syntax ? scope107 : scopeName)(s.units) +
          ' · ' +
          s.answers.length +
          ' / ' +
          s.chars.length +
          ' answered',
        href: base + '/session',
      })
    const counts = new Map()
    for (const c of Object.values(book.review ?? {})) {
      const date = c.due < today ? today : c.due
      counts.set(date, (counts.get(date) || 0) + 1)
    }
    for (const [date, n] of counts)
      events.push({
        date,
        course,
        kind: 'review',
        title: 'Smart review',
        detail: n + (n === 1 ? ' item' : ' items') + (date === today ? ' due' : ' scheduled'),
        href: base + '/review',
      })
  }
  const sim = sin107.simulator
  if (sim)
    events.push({
      date: today,
      course: 'SIN 107',
      kind: 'timer',
      title: 'Final exam simulator',
      detail: sim.answers.filter((i) => i >= 0).length + ' of ' + sim.answers.length + ' answered',
      href: path107 + '/simulator',
    })
  return events.sort((a, b) => a.date.localeCompare(b.date))
}

/** @param {Books} books @param {string} today @param {Event[]} events @param {ReturnType<typeof masteryRows>} rows */
export function dailyStudy(books, today, events, rows, localTime = '') {
  const current = events.filter((e) => e.date === today)
  const missed = events.filter((e) => e.kind === 'task' && e.date < today && !e.done)
  const pending = current.filter(
    (e) =>
      !e.done &&
      (!e.exam ||
        e.exam.date > today ||
        (e.exam.date === today && (!e.exam.time || e.exam.time > localTime))),
  )
  // Preserve a running timer. After that, use the first unfinished slot in
  // date/time order and resume its own draft rather than starting over.
  const first = (kind) => pending.find((e) => e.kind === kind)
  const prep = first('prep')
  const draft =
    prep?.examId && pending.find((e) => e.kind === 'session' && e.examId === prep.examId)
  const focus =
    first('timer') || draft || prep || first('session') || first('review') || first('task')
  const weak = rows
    .flatMap((row) => row.parts.slice(2).map((p) => ({ ...p, row })))
    .filter((p) => p.missed > 0)
    .sort((a, b) => b.missed - a.missed)[0]
  const repair = weak && {
    date: today,
    course: 'SIN 107',
    kind: 'repair',
    title: weak.name,
    detail: weak.row.label + ' · ' + weak.missed + ' to retry',
    href: weak.href,
  }
  if (repair) current.push(repair)
  const study107 = weeks107(books.sin107 || {}).flatMap((w) => w.lessons)
  const next107 =
    study107.find((l) => {
      const builder = rows[l.key - 1].parts[2]
      return builder.seen > 0 && builder.seen < builder.total
    }) ??
    study107.find((l) => rows[l.key - 1].parts[2].seen === 0) ??
    study107.slice().sort((a, b) => rows[a.key - 1].percent - rows[b.key - 1].percent)[0]
  const writing = rows.filter((r) => !r.level).sort((a, b) => a.percent - b.percent)[0]
  const suggestions = [
    {
      course: 'SIN 107',
      title: next107.title,
      detail: lessonLabel(next107.key) + ' · Sentence builder',
      href: path107 + '/builder/' + next107.key,
    },
    {
      course: 'SIN 123',
      title: writing.title,
      detail: writing.label + ' · Character recall',
      href: bookPath + '/workbook/' + writing.key,
    },
  ].map((s) => ({ ...s, date: today, kind: 'suggestion' }))
  const suggest = books.sin107?.start && !books.sin123?.start ? suggestions[1] : suggestions[0]
  /** @type {Event} */
  const next = focus || repair || missed[0] || suggest
  // A suggestion for an unconfigured book must not displace the daily HSK plan.
  const featured = next.kind === 'suggestion' ? undefined : next
  return { current, missed, next, suggestions, featured, pending }
}

/** @param {Exam} exam @param {string} today */
export function examCountdown(exam, today) {
  const days = (Date.parse(exam.date) - Date.parse(today)) / 86400000
  const label = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : 'In ' + days + ' days'
  return label + (exam.time ? ' · ' + exam.time : '')
}
