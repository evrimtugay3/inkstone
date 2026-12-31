import React from 'react'
import { Icon, type Word } from './components'
import {
  compareExams,
  courseNames,
  courseOptions,
  fitsNotebook,
  validClasses,
  type ClassFolder,
  type ClassExam,
} from '../public/classes.js'
import { state, save, deck } from '../public/study.js'
import { wordKey } from '../public/levels.js'
import { courseFolders } from '../public/course-folders.js'
import { toast } from '../public/ui.js'

export type Folder = ClassFolder
export type Exam = ClassExam
export const hub = '#notebook/classes'
export const folderPath = (id: string) => hub + '/' + id
export const examPath = (id: string) => hub + '/exam/' + id
export const folders = (): Record<string, Folder> => courseFolders(state.classFolders ?? {})
export const exams = (): Record<string, Exam> => state.classExams ?? {}
export const upcoming = (today: string) =>
  Object.entries(exams())
    .filter(([, e]) => e.date >= today)
    .sort((a, b) => compareExams(a[1], b[1]))
export const wordCount = (n: number) => n + ' word' + (n === 1 ? '' : 's')
export const bookLabel = (f: Folder) => [f.book, f.unit].filter(Boolean).join(' · ')
export function listFor(keys: string[]): Word[] {
  const data = new Map<string, Word>(deck().map((w) => [wordKey(w), w]))
  return keys.map((k) => data.get(k)).filter((w): w is Word => !!w)
}
export function commit(patch: Partial<typeof state>) {
  const next = { ...state, ...patch }
  if (!validClasses(next)) {
    toast('The folder or exam has changed. Reopen it to try again.')
    return false
  }
  if (!fitsNotebook(state, patch)) {
    toast('Notebook full. Free space or add fewer words.')
    return false
  }
  Object.assign(state, patch)
  save()
  document.dispatchEvent(new Event('refresh'))
  return true
}
export function updateFolder(id: string, patch: Partial<Folder>) {
  const f = folders()[id]
  return !!f && commit({ classFolders: { ...folders(), [id]: { ...f, ...patch } } })
}
export function Back({ to = hub, label = 'My classes' }: { to?: string; label?: string }) {
  return (
    <a className="back" href={to}>
      <Icon name="ChevronLeft" size={17} />
      {label}
    </a>
  )
}

export function CourseBack() {
  return (
    <div className="sd-crumb">
      <Back />
      <a href={hub + '/dashboard'} className="text">
        <Icon name="CalendarDays" size={15} />
        Study dashboard
      </a>
    </div>
  )
}
export function CourseField({
  course,
  setCourse,
  custom,
  setCustom,
}: {
  course: string
  setCourse: (v: string) => void
  custom: boolean
  setCustom: (v: boolean) => void
}) {
  const options = courseOptions(state)
  return (
    <>
      <label>
        Course
        <select
          value={custom ? '' : course}
          onChange={(e) => {
            setCourse(e.target.value)
            setCustom(!e.target.value)
          }}
        >
          {options.map((code) => (
            <option key={code} value={code}>
              {[code, courseNames.get(code)].filter(Boolean).join(' · ')}
            </option>
          ))}
          <option value="">Other course…</option>
        </select>
      </label>
      {custom && (
        <label>
          Course name
          <input
            name="course"
            placeholder="e.g. Reading seminar"
            maxLength={60}
            required
            value={course}
            onChange={(e) => setCourse(e.target.value)}
          />
        </label>
      )}
    </>
  )
}
export function DeleteRow({
  name,
  text,
  onDelete,
}: {
  name: string
  text: string
  onDelete: () => void
}) {
  const [asking, set] = React.useState(false)
  return (
    <div className="cl-delete">
      {asking ? (
        <div role="alert">
          <strong>Delete this {name}?</strong>
          <p>{text}</p>
          <div className="flex">
            <button type="button" className="secondary" onClick={() => set(false)}>
              Cancel
            </button>
            <button className="cl-danger secondary" type="button" onClick={onDelete}>
              Confirm deletion
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="text" onClick={() => set(true)}>
          <Icon name="Trash2" size={16} />
          Delete {name}
        </button>
      )}
    </div>
  )
}
