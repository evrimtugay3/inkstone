import React, { useEffect, useRef, useState } from 'react'
import { Icon, Sound, Save, type Word } from './components'
import { cards } from '../public/app.js'
import { toast } from '../public/ui.js'
import { deck, state, search, day, learningStatus } from '../public/study.js'
import { wordKey } from '../public/levels.js'
import {
  compareExams,
  courseNames,
  noteLimit,
  rescopeExams,
  prepareImport,
} from '../public/classes.js'
import {
  hub,
  folderPath,
  examPath,
  folders,
  exams,
  bookLabel,
  wordCount,
  listFor,
  updateFolder,
  commit,
  Back,
  CourseField,
  DeleteRow,
  type Folder,
} from './class-core'
import { Calendar, ExamPreview, ExamDetail, ExamEditor } from './class-exams'
import { ClassImport, type ImportedWord } from './class-import'
import { ClassExport } from './class-export'
import { StandardLink } from './standard-core'
import { path107, lessons, lessonLabel } from '../public/sin107.js'
import { Standard } from './standard'
import { BookLink } from './book-core'
import { AcademicCalendar } from './sin-calendar'
import { Workbook, StudySession } from './workbook'
import { ExamPrep, SmartReview } from './sin-prep'
import { StudyShortcuts } from './sin-core'
import { Textbook } from './textbook'
import { StudyDashboard, DashboardLink } from './study-dashboard'
import { UnitMastery } from './unit-mastery'
import { SyntaxLab } from './syntax-lab'
import { FinalSimulator } from './syntax-final'
import { GrammarExplorer } from './syntax-grammar'
import { BookReader } from './book-reader'
import { bookPath, unitUrl } from '../public/textbook.js'
export { ClassReminder } from './class-exams'

const starters = new Map([
  ['SIN 107', '我 你 他 她 是 很 不 有 在 去 来 学习'],
  ['SIN 113', '吗 呢 也 都 和 但是 因为 所以 谁 什么 为什么 还'],
  ['SIN 115', '中国 北京 历史 中文 汉字 大学 老师 学生 书 茶 山 水'],
  ['SIN 121', '妈妈 爸爸 买 卖 问 吗 八 四 是 试 好 书'],
  ['SIN 123', '一 二 三 十 人 口 大 小 天 上 下 日'],
])
const motifs = ['句', '问', '文', '音', '字']
function seal(course: string) {
  return motifs[[...courseNames.keys()].indexOf(course)] || '学'
}
export function ClassesLink() {
  return (
    <a className="secondary" href={hub}>
      <Icon name="GraduationCap" size={18} />
      My classes
    </a>
  )
}
function Cover({ course }: { course: string }) {
  return (
    <span className="cl-cover" aria-hidden="true" lang="zh-Hans">
      {seal(course)}
    </span>
  )
}
function WeekRow({ id, f }: { id: string; f: Folder }) {
  const count = f.words.filter((k) => learningStatus(k) !== 'New').length
  return (
    <a href={folderPath(id)} className="cl-week cl-card">
      <Cover course={f.course} />
      <div className="grow">
        <small>
          {f.course} · Week {f.week}
        </small>
        <h3>{f.title}</h3>
        {bookLabel(f) && <p>{bookLabel(f)}</p>}
        <div className="cl-meta">
          <span>{wordCount(f.words.length)}</span>
          {f.notes.trim() && (
            <span>
              <Icon name="NotebookPen" size={14} />
              Notes
            </span>
          )}
          {f.words.length > 0 && <span>{count} studied</span>}
        </div>
      </div>
      <Icon name="ChevronRight" />
    </a>
  )
}
function ClassHome() {
  const [, , tab, initialDate] = location.hash.split('/')
  const [date, setDate] = useState(initialDate || '')
  const showingExams = tab === 'exams'
  const guides = tab === 'guides'
  const shelf = tab === 'textbooks'
  const active = shelf ? 'textbooks' : showingExams ? 'exams' : guides ? 'guides' : ''
  const examDate = date && /^\d{4}-\d\d-\d\d$/.test(date) && date >= day() ? '/' + date : ''

  const all = Object.entries(folders()).sort(
    (a, b) => Number(b[1].week) - Number(a[1].week) || a[1].course.localeCompare(b[1].course),
  )
  const [filter, setFilter] = useState('')
  const [q, find] = useState('')
  const options = [...new Set(all.map(([, f]) => f.course))]
  const hits = all.filter(
    ([, f]) =>
      (!filter || filter === f.course) &&
      [f.course, courseNames.get(f.course), f.title, 'Week ' + f.week, f.book, f.unit, f.notes]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  return (
    <div className="cl-page">
      <Back to="#notebook" label="Notebook" />
      <div className="cl-head split cx-heading">
        <h1>My classes</h1>
        {showingExams ? (
          <a className="primary" href={hub + '/add-exam' + examDate}>
            <Icon name="Plus" size={17} />
            Add exam
          </a>
        ) : (
          (all.length > 0 || guides) && (
            <a className="primary" href={hub + '/new'}>
              <Icon name="Plus" size={17} />
              New folder
            </a>
          )
        )}
      </div>
      <div className="cl-tabs cx-sections" role="navigation" aria-label="My classes">
        {[
          ['', 'Folders', 'BookOpen'],
          ['textbooks', 'Textbooks', 'BookOpenText'],
          ['exams', 'Exams', 'CalendarDays'],
          ['guides', 'Course guides', 'GraduationCap'],
        ].map(([key, label, icon]) => (
          <a
            key={key}
            aria-current={key === active ? 'page' : undefined}
            href={hub + (key ? '/' + key : '')}
          >
            <Icon name={icon} size={17} />
            {label}
          </a>
        ))}
      </div>
      {(!tab || shelf) && <DashboardLink />}
      {shelf ? (
        <section className="st-shelf">
          <StandardLink />
          <div className="sn-card">
            <BookLink />
            <StudyShortcuts />
          </div>
        </section>
      ) : showingExams ? (
        <Calendar focusDate={date} setSelected={setDate} />
      ) : guides ? (
        <section className="cl-starters">
          <h2>Course guides</h2>
          <p>Open a study guide or add a folder with an optional starter list.</p>
          <StandardLink compact />
          <BookLink />
          <div className="cl-card">
            {[...courseNames].map(([name, topic]) => (
              <div className="cl-shortcut" key={name}>
                <button
                  data-action={'guide:' + name.split(' ')[1]}
                  className="grow"
                  aria-label={'Open ' + topic + ' guide'}
                >
                  <Cover course={name} />
                  <span className="grow">
                    <small>{name}</small>
                    <strong>{topic}</strong>
                  </span>
                  <Icon name="ArrowUpRight" size={16} />
                </button>
                <a
                  className="icon"
                  href={hub + '/new/' + name.split(' ')[1]}
                  aria-label={'New folder for ' + name}
                  title={'New folder for ' + name}
                >
                  <Icon name="Plus" size={17} />
                </a>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <div className="cl-home">
          <div className="cl-main">
            {all.length ? (
              <>
                <div className="cl-tools">
                  <label className="lookup">
                    <Icon name="Search" size={17} />
                    <input
                      type="search"
                      placeholder="Find folders"
                      aria-label="Search folders and notes"
                      value={q}
                      onChange={(e) => find(e.target.value)}
                    />
                  </label>
                  <select
                    value={filter}
                    aria-label="Filter classes"
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="">All courses</option>
                    {options.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                {!hits.length && (
                  <p className="cl-card cl-empty">
                    No matching folders. Try a different title or course.
                  </p>
                )}
                {hits.map(([id, f]) => (
                  <WeekRow key={id} id={id} f={f} />
                ))}
              </>
            ) : (
              <>
                <section className="cl-intro">
                  <div className="cl-illustration" aria-hidden="true">
                    <div className="cl-book cl-spare" />
                    <div className="cl-book cl-front">
                      <i lang="zh-Hans">中文</i>
                      <b lang="zh-Hans">学</b>
                    </div>
                  </div>
                  <div className="eyebrow">Weekly folders</div>
                  <h2>Start your first week</h2>
                  <p>
                    Bring a word list from class or pick words from your notebook. Add a textbook
                    unit whenever you’re ready.
                  </p>
                  <a className="primary" href={hub + '/new'}>
                    <Icon name="Plus" size={17} />
                    New folder
                  </a>
                </section>
              </>
            )}
          </div>
          <div className="tb-hub">
            <StandardLink />
            <div className="sn-card">
              <BookLink />
              <StudyShortcuts />
            </div>
            <ExamPreview />
          </div>
        </div>
      )}
    </div>
  )
}

function FolderEditor({
  id = '',
  courseCode = '',
  examId = '',
}: {
  id?: string
  courseCode?: string
  examId?: string
}) {
  const original = folders()[id]
  const [initial] = useState(original)
  const exam = Object.hasOwn(exams(), examId) ? exams()[examId] : undefined
  const [course, setCourse] = useState(
    original?.course ||
      exam?.course ||
      (courseNames.has('SIN ' + courseCode) ? 'SIN ' + courseCode : 'SIN 107'),
  )
  const [custom, setCustom] = useState(false)
  const related = Object.values(folders())
    .filter((f) => f.course === course.trim())
    .sort((a, b) => Number(b.week) - Number(a.week))
  const [weekValue, setWeek] = useState(original?.week)
  const week = weekValue ?? String(Math.min(52, Number(related[0]?.week || 0) + 1))
  const [title, setTitle] = useState(original?.title || '')
  const [book, setBook] = useState(original?.book)
  const [unit, setUnit] = useState(original?.unit || '')
  const [starter, useStarter] = useState(false)
  const [linked, setLinked] = useState(false)
  const matches = (state.extra as Word[])
    .filter((w) => w.course === course.trim() && w.week === week)
    .map(wordKey)
  const suggestions = starters.get(course)?.split(' ') || []
  const textbook = book ?? related.find((f) => f.book)?.book ?? ''
  const back = original ? folderPath(id) : exam ? examPath(examId) : hub
  const affected = Object.values(exams()).some((e) => e.folders.includes(id))
  function submit(ev: React.FormEvent) {
    ev.preventDefault()
    if (!course.trim() || !title.trim()) return toast('Enter a course and folder title.')
    if (JSON.stringify(initial) !== JSON.stringify(folders()[id]))
      return toast('This folder changed. Reopen it before editing.')
    const key = id || crypto.randomUUID()
    const f: Folder = {
      course: course.trim(),
      week: String(Number(week)),
      title: title.trim(),
      book: textbook.trim(),
      unit: unit.trim(),
      notes: original?.notes || '',
      words: original?.words || [
        ...new Set([...(starter ? suggestions : []), ...(linked ? matches : [])]),
      ],
    }
    const patch: Partial<typeof state> = {
      classFolders: { ...folders(), [key]: f },
    }
    if (original && original.course !== f.course)
      patch.classExams = rescopeExams(exams(), key, f.course)
    if (commit(patch)) location.hash = folderPath(key)
  }
  function remove() {
    if (JSON.stringify(initial) !== JSON.stringify(folders()[id]))
      return toast('This folder changed. Reopen it before deleting.')
    const next = { ...folders() }
    delete next[id]
    if (
      commit({
        classFolders: next,
        classExams: rescopeExams(exams(), id, null),
      })
    )
      location.hash = hub
  }
  return (
    <div className="cl-page cl-editor">
      <Back to={back} label={original ? 'Folder' : exam ? 'Exam plan' : 'My classes'} />
      <h1>{original ? 'Edit folder' : 'New folder'}</h1>
      <form className="cl-form cl-card" onSubmit={submit}>
        <div className="cl-fields">
          <CourseField
            course={course}
            custom={custom}
            setCustom={setCustom}
            setCourse={setCourse}
          />
          <label>
            Week
            <input
              type="number"
              name="week"
              value={week}
              onChange={(e) => setWeek(e.target.value)}
              min="1"
              max="52"
              required
            />
          </label>
          <label className="cl-wide">
            Folder title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              placeholder="e.g. Ordering at a café"
              required
            />
          </label>
          <label>
            Textbook <small>Optional</small>
            <input
              placeholder="Book title"
              maxLength={100}
              value={textbook}
              onChange={(e) => setBook(e.target.value)}
            />
          </label>
          <label>
            Unit <small>Optional</small>
            <input
              placeholder="e.g. Unit 3"
              maxLength={80}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />
          </label>
        </div>
        {!original && (suggestions.length > 0 || matches.length > 0) && (
          <fieldset className="cl-scope">
            <legend>Start with words</legend>
            {matches.length > 0 && (
              <label>
                <input
                  type="checkbox"
                  checked={linked}
                  onChange={(e) => setLinked(e.target.checked)}
                />
                <span>
                  Link {wordCount(matches.length)} tagged for {course} · Week {week}
                </span>
              </label>
            )}
            {suggestions.length > 0 && (
              <label>
                <input
                  type="checkbox"
                  checked={starter}
                  onChange={(e) => useStarter(e.target.checked)}
                />
                <span className="grow">
                  Include {wordCount(suggestions.length)} from Inkstone’s starter list
                  <small className="cl-starter-zh" lang="zh-Hans">
                    {suggestions.join(' · ')}
                  </small>
                </span>
              </label>
            )}
          </fieldset>
        )}
        {!original && (
          <p>You can import an Excel file or paste a list after creating the folder.</p>
        )}
        {affected && original.course !== course && (
          <p>
            Changing course unlinks this folder from its exams. Plans with no selected folders will
            cover their whole course.
          </p>
        )}
        <div className="cl-cta">
          <a className="secondary" href={back}>
            Cancel
          </a>
          <button className="primary">
            {original ? 'Save changes' : 'Create folder'}
            <Icon name="ArrowRight" size={17} />
          </button>
        </div>
      </form>
      {original && (
        <DeleteRow
          name="folder"
          onDelete={remove}
          text={
            'This deletes its class notes. Your words and learning history stay in the notebook.' +
            (affected
              ? ' Plans with no remaining selections will cover all weeks in their course.'
              : '')
          }
        />
      )}
    </div>
  )
}

function WordPicker({ id, f }: { id: string; f: Folder }) {
  const [q, find] = useState('')
  const [filter, setFilter] = useState('All words')
  const [picked, setPicked] = useState<string[]>([])
  const [limit, more] = useState(40)
  const used = new Set(f.words)
  const available: Word[] = deck().filter((w) => !used.has(wordKey(w)))
  const tagged = (w: Word) => w.week === f.week && w.course === f.course
  const options = ['All words', 'My words', 'Saved']
  if (available.some(tagged)) options.push('This week')
  const matches: Word[] = search(
    available.filter((w) =>
      filter === 'This week'
        ? tagged(w)
        : filter === 'Saved'
          ? state.saved.includes(wordKey(w))
          : filter === 'My words'
            ? state.extra.includes(w)
            : true,
    ),
    q,
  )
  const page = matches.slice(0, limit)
  const checked = new Set(picked)
  function done() {
    const keys = available.map(wordKey).filter((k) => checked.has(k))
    if (updateFolder(id, { words: [...f.words, ...keys] })) {
      location.hash = folderPath(id)
      toast(wordCount(keys.length) + ' linked')
    }
  }
  return (
    <div className="cl-page cl-picker">
      <Back to={folderPath(id)} label="Folder" />
      <h1>Add words</h1>
      <p>Link cards to {f.title} without changing their reviews.</p>
      <div className="cl-tools">
        <label className="lookup">
          <Icon name="Search" size={17} />
          <input
            type="search"
            placeholder="Find words"
            aria-label="Search notebook"
            value={q}
            onChange={(e) => {
              find(e.target.value)
              more(40)
            }}
          />
        </label>
        <select
          aria-label="Word source"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value)
            more(40)
          }}
        >
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>
      <div className="split cl-pick-line">
        <small>{matches.length} available</small>
        <div className="flex">
          <button className="text" disabled={!picked.length} onClick={() => setPicked([])}>
            Clear
          </button>
          <button
            className="text"
            disabled={!page.length}
            onClick={() => setPicked([...new Set([...picked, ...page.map(wordKey)])])}
          >
            Select visible · {page.length}
          </button>
        </div>
      </div>
      {page.length ? (
        <div className="cl-card">
          {page.map((w) => {
            const k = wordKey(w)
            return (
              <label className="cl-check" key={k}>
                <input
                  type="checkbox"
                  checked={checked.has(k)}
                  onChange={(e) =>
                    setPicked(e.target.checked ? [...picked, k] : picked.filter((h) => h !== k))
                  }
                />
                <span className="zh" lang="zh-Hans">
                  {w.hanzi}
                </span>
                <span className="grow">
                  <span className="py">{w.pinyin}</span>
                  <small>{w.english}</small>
                </span>
              </label>
            )
          })}
          {matches.length > limit && (
            <button className="text cl-more" onClick={() => more(limit + 40)}>
              Show more
            </button>
          )}
        </div>
      ) : (
        <p className="cl-empty">
          No available words. Try another search or{' '}
          <a className="text" href={folderPath(id) + '/import'}>
            import a list
          </a>
          .
        </p>
      )}
      <div className="cl-pick-actions cl-cta">
        <a href={folderPath(id)} className="secondary">
          Cancel
        </a>
        <button className="primary" disabled={!picked.length} onClick={done}>
          Add {wordCount(picked.length)}
        </button>
      </div>
    </div>
  )
}

function Notes({ id, f }: { id: string; f: Folder }) {
  const [draft, setDraft] = useState(f.notes)
  const [message, show] = useState('')
  const saved = useRef(f.notes)
  const pending = useRef(f.notes)
  const timer = useRef(0)
  function persist() {
    clearTimeout(timer.current)
    if (pending.current === saved.current) return
    if (folders()[id]?.notes !== saved.current) {
      show('These notes changed on another device. Copy your draft before reopening the folder.')
      return
    }
    if (updateFolder(id, { notes: pending.current })) {
      saved.current = pending.current
      show('')
    } else show('Unable to save. Copy your notes before leaving.')
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) persist()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', persist)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', persist)
      persist()
    }
  }, [id])
  useEffect(() => {
    if (f.notes !== saved.current && pending.current === saved.current) {
      saved.current = pending.current = f.notes
      setDraft(f.notes)
    }
  }, [f.notes])
  return (
    <section className="cl-notes cl-card">
      <div className="split">
        <h2>Class notes</h2>
        <small role="status">
          {message
            ? 'Not saved'
            : draft !== f.notes
              ? 'Saving…'
              : draft
                ? 'Saved to notebook'
                : 'Autosave on'}
        </small>
      </div>
      <textarea
        aria-label="Class notes"
        rows={10}
        value={draft}
        spellCheck={false}
        maxLength={noteLimit}
        placeholder="Write a sentence, a grammar rule or a question for your next class…"
        onChange={(e) => {
          setDraft(e.target.value)
          pending.current = e.target.value
          clearTimeout(timer.current)
          timer.current = window.setTimeout(persist, 550)
        }}
        onBlur={persist}
      />
      <div className="split">
        <small>{draft.length.toLocaleString('en-US')} / 16,000</small>
        <button
          disabled={!draft}
          className="text"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(draft)
              toast('Notes copied')
            } catch {
              toast('Select your notes to copy them.')
            }
          }}
        >
          Copy notes
        </button>
      </div>
      {message && <p role="alert">{message}</p>}
    </section>
  )
}

function FolderWords({ id, f, words }: { id: string; f: Folder; words: Word[] }) {
  const [q, find] = useState('')
  const [limit, more] = useState(50)
  const visible: Word[] = search(words, q)
  const [undo, setUndo] = useState<{ key: string; index: number }>()
  const url = folderPath(id)
  return (
    <>
      <div className="cl-word-tools">
        {words.length > 0 && (
          <label className="lookup">
            <Icon name="Search" size={17} />
            <input
              type="search"
              placeholder="Find a word"
              aria-label="Find a word in folder"
              value={q}
              onChange={(e) => {
                find(e.target.value)
                more(50)
              }}
            />
          </label>
        )}
        <a className="secondary" href={url + '/add'}>
          <Icon name="Plus" size={16} />
          Add words
        </a>
        <a className={words.length ? 'secondary' : 'primary'} href={url + '/import'}>
          <Icon name="Upload" size={16} />
          Import list
        </a>
      </div>
      {undo && (
        <div className="cl-undo split" role="status">
          <span>Removed {undo.key.split('~')[0]} from this folder.</span>
          <button
            className="text"
            onClick={() => {
              const next = [...f.words]
              if (!next.includes(undo.key) && listFor([undo.key]).length)
                next.splice(undo.index, 0, undo.key)
              if (updateFolder(id, { words: next })) setUndo(undefined)
            }}
          >
            <Icon name="Undo2" size={16} />
            Undo
          </button>
        </div>
      )}
      {visible.length ? (
        <div className="cl-card">
          {visible.slice(0, limit).map((w) => {
            const key = wordKey(w)
            return (
              <div className="cl-word" key={key}>
                <button className="grow" data-action={'details:' + encodeURIComponent(key)}>
                  <span className="zh" lang="zh-Hans">
                    {w.hanzi}
                  </span>
                  <span className="grow">
                    <span className="py">{w.pinyin}</span>
                    <span>{w.english}</span>
                  </span>
                </button>
                <small>{learningStatus(key)}</small>
                <Sound w={w} />
                <Save w={w} />
                <button
                  className="icon"
                  aria-label={'Remove ' + w.hanzi + ' from folder'}
                  title="Remove from folder"
                  onClick={() => {
                    if (
                      updateFolder(id, {
                        words: f.words.filter((k) => k !== key),
                      })
                    )
                      setUndo({ key, index: f.words.indexOf(key) })
                  }}
                >
                  <Icon name="X" size={16} />
                </button>
              </div>
            )
          })}
          {visible.length > limit && (
            <button className="text cl-more" onClick={() => more(limit + 50)}>
              Show more words
            </button>
          )}
        </div>
      ) : (
        <section className="cl-card cl-empty">
          <Icon name="BookOpenText" size={28} />
          <h2>{words.length ? 'No matching words' : 'Bring in your vocabulary'}</h2>
          <p>
            {words.length
              ? 'Try a different search.'
              : 'Choose cards from your notebook, paste Chinese words or import a CSV or Excel list. You can preview each row before adding it.'}
          </p>
        </section>
      )}
    </>
  )
}

function FolderPage({ id, f, page }: { id: string; f: Folder; page: string }) {
  const url = folderPath(id)
  const words = listFor(f.words)
  const subtitle = [f.course, 'Week ' + f.week, bookLabel(f)].filter(Boolean).join(' · ')
  const notes = page === 'notes'
  const cancel = () => {
    location.hash = url
  }
  function add(keys: string[], extra: ImportedWord[]) {
    try {
      const patch = prepareImport(
        { ...state, classFolders: folders() },
        id,
        keys,
        extra,
        new Set(deck().map(wordKey)),
      )
      if (commit(patch)) {
        cancel()
        toast(wordCount(keys.length) + ' added to ' + f.title)
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not import this list.')
    }
  }
  if (page === 'edit') return <FolderEditor id={id} />
  if (page === 'add') return <WordPicker id={id} f={f} />
  if (page === 'import')
    return (
      <div className="cl-page">
        <Back to={url} label="Folder" />
        <div className="cl-head">
          <div className="eyebrow">{subtitle}</div>
          <h1>Import vocabulary</h1>
          <p>Adding to {f.title}. Only new words create notebook cards.</p>
        </div>
        <div className="cl-card cl-import">
          <ClassImport existing={f.words} onImport={add} onCancel={cancel} />
        </div>
      </div>
    )
  if (page === 'export' && words.length)
    return <ClassExport words={words} title={f.title} subtitle={subtitle} onCancel={cancel} />
  const study = words.filter((w) => learningStatus(wordKey(w)) !== 'New').length
  const linked = Object.entries(exams())
    .filter(
      ([, e]) =>
        e.course === f.course && (!e.folders.length || e.folders.includes(id)) && e.date >= day(),
    )
    .sort((a, b) => compareExams(a[1], b[1]))
  return (
    <div className="cl-page">
      <Back />
      <div className="cl-head split">
        <div className="grow">
          <div className="eyebrow">
            {f.course} · Week {f.week}
          </div>
          <h1>{f.title}</h1>
          {bookLabel(f) && <p>{bookLabel(f)}</p>}
        </div>
        <div className="cl-actions">
          <a className="secondary" href={url + '/edit'}>
            <Icon name="Pencil" size={16} />
            Edit folder
          </a>
          {words.length > 0 && (
            <button className="primary" onClick={() => cards(words)}>
              Review
              <Icon name="ArrowRight" size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="cl-folder">
        <div className="cl-main">
          <div className="cl-tabs">
            <a href={url} aria-current={notes ? undefined : 'page'}>
              Vocabulary · {words.length}
            </a>
            <a href={url + '/notes'} aria-current={notes ? 'page' : undefined}>
              Class notes{f.notes.trim() && <i />}
            </a>
          </div>
          {notes ? <Notes id={id} f={f} /> : <FolderWords id={id} f={f} words={words} />}
        </div>
        <aside className="cl-side cl-card">
          <h2>Study tools</h2>
          {words.length > 0 && (
            <div className="cl-coverage">
              <small>
                {study} of {words.length} words studied
              </small>
              <progress aria-label="Words studied" value={study} max={words.length} />
            </div>
          )}
          {words.length > 0 ? (
            <a href={url + '/export'} className="cl-source">
              <Icon name="Download" size={18} />
              <span className="grow">
                Print & export<small>Hanzi, vocabulary PDF and Anki</small>
              </span>
              <Icon name="ChevronRight" size={16} />
            </a>
          ) : (
            <p>Add words to unlock worksheets, vocabulary lists and Anki cards.</p>
          )}
          {f.course === 'SIN 107' && (
            <a
              className="cl-source"
              href={path107 + '/' + (lessons.find((u) => lessonLabel(u.key) === f.unit)?.key || '')}
            >
              <Icon name="BookOpenText" size={18} />
              Textbooks &amp; study plan
              <Icon name="ChevronRight" size={16} />
            </a>
          )}
          {f.course === 'SIN 123' && (
            <a
              className="cl-source"
              href={
                f.book === 'Chinese with Me' && /^Unit ([1-9]|1[0-5])$/.test(f.unit)
                  ? unitUrl(Number(f.unit.slice(5)))
                  : bookPath
              }
            >
              <Icon name="BookOpenText" size={18} />
              Textbook &amp; study plan
              <Icon name="ChevronRight" size={16} />
            </a>
          )}
          {linked.map(([key, e]) => (
            <a href={examPath(key)} className="cl-source" key={key}>
              <Icon name="CalendarDays" size={18} />
              <span className="grow">
                {e.title}
                <small>
                  {e.date}
                  {e.time && ' · ' + e.time} · Exam plan
                </small>
              </span>
              <Icon name="ChevronRight" size={16} />
            </a>
          ))}
          <a className="cl-source" href={hub + '/add-exam/for/' + id}>
            <Icon name="Plus" size={17} />
            <span>Add exam</span>
          </a>
        </aside>
      </div>
    </div>
  )
}

export function Classes() {
  const [, , key, page, child] = location.hash.split('/')
  if (key === 'dashboard') return <StudyDashboard initial={page} />
  if (key === 'mastery') return <UnitMastery initial={page} />
  if (key === 'sin107') {
    if (page === 'grammar') return <GrammarExplorer initial={child} />
    if (page === 'builder' || page === 'translate') return <SyntaxLab kind={page} initial={child} />
    if (page === 'simulator') return <FinalSimulator examId={child} />
    if (page === 'schedule') return <ExamEditor syntaxPreset />
    if (page === 'read') {
      const level = child === '2' ? 2 : 1
      return <BookReader key={level} level={level} initial={location.hash.split('/')[5]} from="" />
    }
    if (page === 'session' || page === 'results')
      return <StudySession standard roundId={page === 'results' ? child || 'missing' : undefined} />
    return <Standard page={page} child={child} />
  }
  if (key === 'books') {
    if (page === 'calendar') return <AcademicCalendar date={child} />
    if (page === 'workbook') return <Workbook initial={child} />
    if (page === 'review') return <SmartReview final={child === 'final'} />
    if (page === 'session') return <StudySession />
    if (page === 'results') return <StudySession roundId={child || 'missing'} />
    if (page === 'schedule') return <ExamEditor finalPreset />
    if (page === 'final') return <ExamPrep />
  }
  if (key === 'books')
    return page === 'read' ? (
      <BookReader initial={child} from={location.hash.split('/')[5]} />
    ) : (
      <Textbook initial={page} />
    )
  if (key === 'new') return <FolderEditor courseCode={page} examId={page === 'for' ? child : ''} />
  if (key === 'add-exam')
    return (
      <ExamEditor
        date={/^\d{4}-\d\d-\d\d$/.test(page) ? page : ''}
        folderId={page === 'for' ? child : ''}
      />
    )
  if (key === 'exam' && Object.hasOwn(exams(), page))
    return child === 'edit' ? <ExamEditor id={page} /> : <ExamDetail id={page} />
  if (Object.hasOwn(folders(), key)) return <FolderPage id={key} f={folders()[key]} page={page} />
  return <ClassHome />
}
