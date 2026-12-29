import React, { useEffect, useState } from 'react'
import { Icon } from './components'
import { commit } from './class-core'
import { state, day } from '../public/study.js'
import type { CourseBook } from '../public/classes.js'
import { bookPath, pageCount, pageName, nextTask, unitUrl, readPage } from '../public/textbook.js'
import { units } from '../public/sin123.js'
import {
  textbookOffline,
  setTextbookOffline,
  standardOffline,
  setStandardOffline,
} from '../public/textbook-offline.js'

export const getBook = (): CourseBook => state.courseBooks?.sin123 ?? {}
export const changeBook = (patch: Partial<CourseBook>) =>
  commit({
    courseBooks: { ...state.courseBooks, sin123: { ...getBook(), ...patch } },
  })
export function toggleTask(id: string) {
  const tasks = { ...getBook().tasks }
  if (tasks[id]) delete tasks[id]
  else tasks[id] = true
  return changeBook({ tasks })
}

export function ClothBook() {
  return (
    <div className="tb-cloth" aria-hidden="true">
      <span lang="zh-Hans">跟我学汉语</span>
      <i>汉字</i>
    </div>
  )
}
export function BookLink() {
  const book = getBook()
  return (
    <a className="tb-link" href={bookPath}>
      <ClothBook />
      <span className="grow">
        <small>SIN 123 · Textbook</small>
        <strong>Chinese with Me</strong>
        <small>
          {book.page ? pageName(book.page) + ' · PDF ' + book.page : '15-week plan & PDF reader'}
        </small>
      </span>
      <Icon name="ChevronRight" size={17} />
    </a>
  )
}
export function BookReminder() {
  const task = nextTask(getBook(), day())
  if (!task) return null
  const u = units[task.unit - 1]
  return (
    <a className="cl-reminder" href={unitUrl(u.id)}>
      <Icon name="BookOpenText" />
      <span className="grow">
        <strong>SIN 123 · {task.name}</strong>
        <small>
          Week {u.id} · {u.title} · PDF {task.page}
        </small>
      </span>
      <span className="text">Study plan</span>
      <Icon name="ArrowRight" size={16} />
    </a>
  )
}
export function PageSaves({ jump }: { jump?: (n: number) => void }) {
  const list = Object.entries(getBook().bookmarks ?? {})
  if (!list.length)
    return <p className="tb-empty">Use the bookmark in the reader to save a page or add a note.</p>
  return (
    <div className="tb-saved">
      {list.map(([key, note]) => {
        const p = Number(key)
        return (
          <a
            href={readPage(p)}
            key={key}
            onClick={(e) => {
              if (jump) {
                e.preventDefault()
                jump(p)
              }
            }}
          >
            <Icon name="Bookmark" size={16} />
            <span className="grow">
              <strong>{pageName(p)}</strong>
              {note && <small>{note}</small>}
            </span>
            <small>{p}</small>
          </a>
        )
      })}
    </div>
  )
}

export function OfflineBook({ level }: { level?: number } = {}) {
  const [saved, setSaved] = useState(false)
  const [progress, setProgress] = useState<number>()
  const [message, setMessage] = useState('')
  useEffect(() => {
    void (level ? standardOffline(level) : textbookOffline()).then(setSaved).catch(() => {})
  }, [level])
  async function toggle() {
    setProgress(0)
    setMessage('')
    try {
      if (level) await setStandardOffline(level, !saved, setProgress)
      else await setTextbookOffline(!saved, setProgress)
      setSaved(!saved)
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Could not change the offline copy. Try again.',
      )
    } finally {
      setProgress(undefined)
    }
  }
  return (
    <div className="tb-download">
      <button className="text" disabled={progress != null} onClick={toggle}>
        <Icon name={saved ? 'Trash2' : 'Download'} size={16} />
        {progress != null
          ? saved
            ? 'Removing…'
            : 'Saving pages · ' + progress + '%'
          : saved
            ? 'Remove offline book'
            : 'Save ' +
              (level ? 'HSK ' + level : 'book') +
              ' offline · ' +
              (level ? '24' : '36') +
              ' MB'}
      </button>
      <small role="status">
        {message ||
          (saved
            ? 'All ' + (level ? 147 + 2 * level : pageCount) + ' pages available offline.'
            : 'On a private device, enable offline study in Settings first.')}
      </small>
    </div>
  )
}
