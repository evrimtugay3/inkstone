import React from 'react'
import { day } from '../public/study.js'
import { Icon } from './components'
import { Back, examPath, exams, upcoming } from './class-core'
import { getBook, changeBook } from './book-core'
import { toast } from '../public/ui.js'
import { bookPath } from '../public/textbook.js'
import {
  allUnits,
  finalUnits,
  modeNames,
  scopeName,
  prepUrl,
  weekUrl,
  reviewUrl,
  roundUrl,
  workbookUrl,
  stats,
} from '../public/sin-study.js'
import type { PracticeScope, WorkbookSession } from '../public/classes.js'

export const shortDate = (s: string, weekday = false) =>
  new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    weekday: weekday ? 'short' : undefined,
  })
export function scheduledFinal() {
  return upcoming(day()).find(
    ([, e]) => e.course === 'SIN 123' && e.kind === 'Final' && e.units?.length,
  )
}
export function prepFor(id?: string) {
  return id && exams()[id]?.course === 'SIN 123' && exams()[id].units?.length
    ? examPath(id)
    : prepUrl
}
export function returnPath(s: PracticeScope) {
  if (s.mode === 'workbook') return workbookUrl + '/' + s.units[0]
  if (s.mode === 'review')
    return s.exam
      ? prepFor(s.exam)
      : reviewUrl + (s.units.join() === finalUnits.join() ? '/final' : '')
  return prepFor(s.exam)
}
export const seedForRound = () => crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff
export function practice(
  mode: PracticeScope['mode'],
  ids: number[],
  chars: string[],
  exam?: string,
  seed = seedForRound(),
) {
  const previous = getBook().session
  if (!chars.length) return toast('No characters to practice in this selection.')
  if (
    previous &&
    previous.answers.length &&
    !confirm(
      'Replace your unfinished ' +
        modeNames[previous.mode].toLowerCase() +
        ' round? Completed rounds will stay saved.',
    )
  )
    return
  const session: WorkbookSession = {
    mode,
    units: ids,
    chars: chars.join(''),
    seed,
    answers: [],
    ...(exam ? { exam } : {}),
  }
  if (changeBook({ session })) location.hash = roundUrl
}
export function Resume() {
  const session = getBook().session
  if (!session) return null
  return (
    <div className="sn-resume">
      <a href={roundUrl} className="grow">
        <Icon name="History" />
        <span>
          <strong>Resume {modeNames[session.mode].toLowerCase()}</strong>
          <small>
            {scopeName(session.units)} · {session.answers.length} of {session.chars.length} answered
          </small>
        </span>
        <Icon name="ArrowRight" size={17} />
      </a>
      <button
        className="icon"
        onClick={() => {
          if (confirm('Discard this unfinished round?')) changeBook({ session: undefined })
        }}
        aria-label="Discard round"
        title="Discard round"
      >
        <Icon name="X" size={15} />
      </button>
    </div>
  )
}
export function StudyLinks({ active }: { active: string }) {
  return (
    <div className="sn-links">
      <Back />
      <div role="navigation" aria-label="SIN 123 tools" className="sn-tabs">
        {[
          ['book', bookPath, 'Book', 'BookOpen'],
          ['calendar', weekUrl, 'Calendar', 'CalendarDays'],
          ['workbook', workbookUrl, 'Workbook', 'PenLine'],
          ['final', prepUrl, 'Exam prep', 'GraduationCap'],
          ['review', reviewUrl, 'Review', 'Repeat2'],
        ].map(([id, href, title, i]) => (
          <a href={href} aria-current={active === id ? 'page' : undefined} key={id}>
            <Icon name={i} size={16} />
            {title}
          </a>
        ))}
      </div>
    </div>
  )
}
export function StudyShortcuts() {
  const book = getBook()
  const due = stats(allUnits, book, day()).due.length
  return (
    <div className="sn-links-card">
      <a href={prepUrl}>
        <Icon name="GraduationCap" size={18} />
        <span className="grow">SIN 123 · Final prep</span>
        <Icon name="ChevronRight" size={15} />
      </a>
      <div>
        <a href={weekUrl}>
          <Icon name="CalendarDays" size={16} /> Calendar
        </a>
        <a href={due ? reviewUrl : workbookUrl}>
          <Icon name={due ? 'Repeat2' : 'PenLine'} size={16} />
          {due ? 'Review · ' + due : 'Workbook'}
        </a>
      </div>
    </div>
  )
}
export function PracticeReminder() {
  const book = getBook()
  const n = stats(allUnits, book, day()).due.length
  if (!book.session && !n) return null
  return (
    <a className="cl-reminder" href={book.session ? roundUrl : reviewUrl}>
      <Icon name="Repeat2" />
      <span className="grow">
        <strong>
          SIN 123 ·{' '}
          {book.session ? 'Resume ' + modeNames[book.session.mode].toLowerCase() : 'Smart review'}
        </strong>
        <small>
          {book.session
            ? scopeName(book.session.units) +
              ' · ' +
              book.session.answers.length +
              ' of ' +
              book.session.chars.length +
              ' answered'
            : n + ' ' + (n === 1 ? 'character' : 'characters') + ' due today'}
        </small>
      </span>
      <Icon name="ArrowRight" size={16} />
    </a>
  )
}
