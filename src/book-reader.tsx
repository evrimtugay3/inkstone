import React, { useEffect, useRef, useState } from 'react'
import { Icon } from './components'
import { PageSaves, getBook, changeBook, toggleTask } from './book-core'
import {
  bookPath,
  bookBase,
  unitUrl,
  readPage,
  printed,
  pageName,
  pageCount,
  sections,
  normalize,
  sectionAt,
  taskAt,
} from '../public/textbook.js'
import { markedPages } from '../public/textbook-pages.js'
import { units, characterIndex } from '../public/sin123.js'
import { toast } from '../public/ui.js'
import { canWrite } from '../public/ink.js'

type Panel = 'contents' | 'bookmarks' | 'settings' | ''
type Jump = (p: number) => void

function Control({
  icon,
  text,
  action,
  pressed,
  disabled,
  children,
}: {
  icon?: string
  text: string
  action: () => void
  pressed?: boolean
  disabled?: boolean
  children?: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={text}
      aria-label={text}
      aria-pressed={pressed}
      className="br-btn"
      disabled={disabled}
      onClick={action}
    >
      {icon && <Icon name={icon} size={19} />}
      {children}
    </button>
  )
}
function Index({ page, jump }: { page: number; jump: Jump }) {
  const [query, search] = useState('')
  const q = normalize(query)
  const toc = sections.filter(
    (s) =>
      !q ||
      normalize(s.title + ' ' + s.page + ' ' + ('radicals' in s ? s.radicals : '')).includes(q),
  )
  const current = sections.findLast((s) => s.page <= page)
  const found = q
    ? Object.entries(characterIndex).filter(([ch, [py, en]]) =>
        normalize(ch + ' ' + py + ' ' + en).includes(q),
      )
    : []
  const shelf = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = shelf.current
    const here = node?.querySelector<HTMLElement>('[aria-current]')
    if (!node) return
    if (q || !here) {
      node.scrollTop = 0
      return
    }
    if (
      here.offsetTop < node.scrollTop ||
      here.offsetTop + here.offsetHeight > node.scrollTop + node.clientHeight
    )
      node.scrollTop = here.offsetTop - 56
  }, [q, current])
  return (
    <>
      <label className="br-filter">
        <Icon name="Search" size={16} />
        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Unit, hanzi, pinyin or meaning"
          aria-label="Search units and characters"
        />
      </label>
      <div className="br-list" ref={shelf}>
        {!toc.length && !found.length && <p>No matches. Try 人, rén or person.</p>}
        {toc.map((s) => (
          <button
            key={s.page}
            aria-current={current === s ? 'location' : undefined}
            onClick={() => jump(s.page)}
          >
            <span className="grow">{s.title}</span>
            <small>{s.page}</small>
          </button>
        ))}
        {found.length > 0 && <h3>Characters · {found.length}</h3>}
        {found.map(([ch, [py, en, p]]) => (
          <div key={ch} className="br-result">
            <button onClick={() => jump(p)} className="grow">
              <b lang="zh-Hans">{ch}</b>
              <span className="grow">
                {py}
                <small>{en}</small>
              </span>
              <small>{p}</small>
            </button>
            {canWrite(ch) && (
              <button
                data-action={'char:' + ch}
                aria-label={'Practice writing ' + ch}
                title="Practice writing"
              >
                <Icon name="PenLine" size={15} />
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
function Notes({ page, jump }: { page: number; jump: Jump }) {
  const saved = getBook().bookmarks?.[page]
  const [text, change] = useState(saved || '')
  function save(remove = false) {
    const bookmarks = { ...getBook().bookmarks }
    if (remove) delete bookmarks[page]
    else bookmarks[page] = text.trim()
    if (changeBook({ bookmarks })) {
      change(bookmarks[page] ?? '')
      toast(remove ? 'Bookmark removed.' : 'Page saved.')
    }
  }
  return (
    <div className="br-list br-notes">
      <label>
        PDF {page} · {pageName(page)}
        <textarea
          maxLength={300}
          placeholder="Add a note to this page…"
          rows={3}
          value={text}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <div className="split">
        <button className="primary" disabled={text.trim() === saved} onClick={() => save()}>
          {saved == null ? 'Bookmark page' : 'Save note'}
        </button>
        {saved != null && (
          <button
            className="text"
            onClick={() => {
              if (!text.trim() || confirm('Remove this bookmark and its note?')) save(true)
            }}
          >
            Remove
          </button>
        )}
      </div>
      <h3>Saved pages</h3>
      <PageSaves jump={jump} />
    </div>
  )
}
function stored(key: string, fallback: string) {
  try {
    return localStorage.getItem('inkstone.reader.' + key) ?? fallback
  } catch {
    return fallback
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem('inkstone.reader.' + key, value)
  } catch {}
}
export function BookReader({ initial, from }: { initial: string; from: string }) {
  const [page, setPage] = useState(() => {
    const n = Number(initial)
    return Number.isInteger(n) && n >= 1 && n <= pageCount ? n : getBook().page || 7
  })
  const [panel, open] = useState<Panel>(() => (window.innerWidth >= 1020 ? 'contents' : ''))
  const [ink, setInk] = useState(() => stored('annotations', 'no') === 'yes')
  const [tone, setTone] = useState(() => stored('tone', 'Paper'))
  const [fit, setFit] = useState<'page' | 'width' | number>(() =>
    window.innerWidth < 680 ? 'width' : 'page',
  )
  const [scrub, setScrub] = useState<number>()
  const [retry, attempt] = useState(0)
  const [failed, fail] = useState(false)
  const [loading, busy] = useState(true)
  const [focus, hide] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const [area, size] = useState({ w: 0, h: 0 })
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const book = getBook()
  const u = sectionAt(page)
  const origin = units[Number(from) - 1]
  const returnTo = page >= 130 && page <= 133 ? origin : u
  const studyUnit = returnTo || origin
  const back = studyUnit ? unitUrl(studyUnit.id) : bookPath
  const saved = book.bookmarks?.[page] !== undefined
  const marked = markedPages.includes(page)
  const url = (p: number) =>
    bookBase + p + (ink && markedPages.includes(p) ? '-marked' : '') + '.webp'
  const width =
    fit === 'page'
      ? Math.min(area.w, (area.h * 576) / 775)
      : fit === 'width'
        ? area.w
        : area.w * fit
  const pct = area.w ? Math.round((100 * width) / area.w) : 100
  const zoom = (delta: number) =>
    setFit(Math.max(0.25, Math.min(4, Math.round((pct / 100 + delta) * 100) / 100)))
  const jump = (n: number) => {
    if (!Number.isInteger(n) || n < 1 || n > pageCount) return
    setScrub(undefined)
    if (n !== page) {
      fail(false)
      busy(true)
      setPage(n)
      history.replaceState(history.state, '', readPage(n, origin?.id))
    }
    if (window.matchMedia('(max-width: 899px)').matches) open('')
  }
  const side = (key: Panel) => open(panel === key ? '' : key)
  const marks = () => {
    setInk(!ink)
    remember('annotations', ink ? 'no' : 'yes')
    if (marked) {
      fail(false)
      busy(true)
    }
  }
  const switchFocus = () => {
    hide(!focus)
    if (!focus) open('')
  }
  const toggleBookmark = () => {
    if (saved) {
      open('bookmarks')
      return
    }
    if (changeBook({ bookmarks: { ...book.bookmarks, [page]: '' } })) toast('Page bookmarked.')
  }
  useEffect(() => {
    const node = stage.current!
    const observer = new ResizeObserver(([entry]) =>
      size({ w: entry.contentRect.width, h: entry.contentRect.height }),
    )
    observer.observe(node)
    const narrow = window.matchMedia('(max-width: 899px)')
    const collapse = () => {
      if (narrow.matches) open((old) => (old === 'contents' ? '' : old))
    }
    narrow.addEventListener('change', collapse)
    return () => {
      observer.disconnect()
      narrow.removeEventListener('change', collapse)
    }
  }, [])
  useEffect(() => {
    stage.current?.scrollTo(0, 0)
  }, [page])
  useEffect(() => {
    if (scrub === undefined) return
    const timer = window.setTimeout(() => jump(scrub), 130)
    return () => window.clearTimeout(timer)
  }, [scrub])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') {
        if (panel) open('')
        else if (focus) hide(false)
        return
      }
      if ((e.target as Element).closest('input,textarea,select,[contenteditable]')) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') jump(page + 1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') jump(page - 1)
      else if (e.key === '+' || e.key === '=') zoom(0.25)
      else if (e.key === '-') zoom(-0.25)
      else if (e.key === '0') setFit('page')
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    if (!loading && !failed && area.w && page < pageCount && navigator.onLine) {
      const next = new Image()
      next.src = url(page + 1)
    }
  }, [page, loading, failed, ink])
  const heading = pageName(page)
  const activeTask = taskAt(page, origin)
  return (
    <div className="br-reader" data-focus={focus}>
      <div className="br-bar">
        <a className="br-back" href={back} aria-label="Back to study plan">
          <Icon name="ChevronLeft" />
          <span>Study plan</span>
        </a>
        <div className="br-divider" />
        <div className="br-title grow">
          <strong>{heading}</strong>
          <small>SIN 123 · Chinese with Me</small>
        </div>
        <div className="br-controls">
          <Control
            text="Contents and search"
            icon="Rows3"
            pressed={panel === 'contents'}
            action={() => side('contents')}
          />
          <Control
            text={saved ? 'Edit bookmark' : 'Bookmark this page'}
            icon="Bookmark"
            pressed={saved}
            action={toggleBookmark}
          />
          <Control
            text="Bookmarks and notes"
            icon="NotebookPen"
            pressed={panel === 'bookmarks'}
            action={() => side('bookmarks')}
          />
          <Control
            text="Reading settings"
            icon="SlidersHorizontal"
            pressed={panel === 'settings'}
            action={() => side('settings')}
          />
        </div>
      </div>
      <div className="br-work">
        {panel && (
          <>
            <button className="br-shade" aria-label="Dismiss sidebar" onClick={() => open('')} />
            <aside className="br-panel">
              <div className="split">
                <h2>
                  {panel === 'contents'
                    ? 'Contents'
                    : panel === 'bookmarks'
                      ? 'Bookmarks'
                      : 'Reading settings'}
                </h2>
                <Control text="Close sidebar" icon="X" action={() => open('')} />
              </div>
              {panel === 'contents' ? (
                <Index page={page} jump={jump} />
              ) : panel === 'bookmarks' ? (
                <Notes key={page} page={page} jump={jump} />
              ) : (
                <div className="br-list br-settings">
                  <h3>Page color</h3>
                  <div className="br-colors">
                    {['Paper', 'Warm', 'Night'].map((s) => (
                      <button
                        key={s}
                        aria-pressed={tone === s}
                        onClick={() => {
                          setTone(s)
                          remember('tone', s)
                        }}
                      >
                        <i data-tone={s} aria-hidden="true">
                          字
                        </i>
                        {s}
                      </button>
                    ))}
                  </div>
                  <h3>Class annotations</h3>
                  <button role="switch" aria-checked={ink} onClick={marks}>
                    Show original markings <span />
                  </button>
                  <p>
                    61 pages have a marked version. Hide the markings to try the exercises on a
                    clean page.
                  </p>
                  <h3>PDF file</h3>
                  <a href={bookBase + 'book.pdf#page=' + page} target="_blank" rel="noreferrer">
                    Open clean PDF <Icon name="ArrowUpRight" size={16} />
                  </a>
                  <p>The printable scan opens online in a new tab. Your notes stay in Inkstone.</p>
                  <h3>Shortcuts</h3>
                  <p>
                    Use the left and right arrows to turn pages, + and − to zoom, and 0 to fit the
                    page.
                  </p>
                </div>
              )}
            </aside>
          </>
        )}
        <div className="br-canvas">
          <div className="br-tools">
            <div className="br-folio">
              {printed(page) ? 'Book p. ' + printed(page) : 'PDF ' + page}
            </div>
            {marked && (
              <button
                className="br-mark"
                aria-pressed={ink}
                title="Toggle class annotations"
                aria-label="Class annotations"
                onClick={marks}
              >
                <Icon name="Pencil" size={15} />
                <span>{ink ? 'Marked' : 'Clean'}</span>
              </button>
            )}
            <div className="grow" />
            <Control text="Zoom out" disabled={pct <= 25} action={() => zoom(-0.25)}>
              −
            </Control>
            <span className="br-pct">{pct}%</span>
            <Control text="Zoom in" disabled={pct >= 400} action={() => zoom(0.25)} icon="Plus" />
            <Control
              text={fit === 'page' ? 'Fit width' : 'Fit page'}
              action={() => setFit(fit === 'page' ? 'width' : 'page')}
            >
              <span className="br-fit">{fit === 'page' ? 'Fit width' : 'Fit page'}</span>
            </Control>
            <Control text="Focus mode" action={switchFocus}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 20 20"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.6"
              >
                <path d="M2 7V2H7M13 2H18V7M18 13V18H13M7 18H2V13" />
              </svg>
            </Control>
          </div>
          {focus && (
            <button className="br-exit" onClick={switchFocus}>
              <Icon name="X" size={17} />
              Exit focus
            </button>
          )}
          <div
            ref={stage}
            className="br-stage"
            aria-busy={loading}
            onTouchStart={(e) => {
              const t = e.touches[0]
              swipe.current =
                e.touches.length === 1 &&
                width <= area.w &&
                (!window.visualViewport || window.visualViewport.scale === 1)
                  ? { x: t.clientX, y: t.clientY }
                  : null
            }}
            onTouchMove={(e) => {
              if (e.touches.length > 1) swipe.current = null
            }}
            onTouchEnd={(e) => {
              const p = swipe.current
              swipe.current = null
              if (!p) return
              const dx = e.changedTouches[0].clientX - p.x
              if (
                Math.abs(dx) > 65 &&
                Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - p.y) * 2
              )
                jump(page + (dx < 0 ? 1 : -1))
            }}
          >
            {loading && !failed && (
              <div className="br-loading" role="status">
                Loading page {page}…
              </div>
            )}
            {failed ? (
              <div className="br-error">
                <Icon name="BookOpen" size={32} />
                <h2>Page unavailable</h2>
                <p>
                  {navigator.onLine
                    ? 'Check your connection or sign in again.'
                    : 'Reconnect to open the page. You can save the book offline from your study plan.'}
                </p>
                <button
                  className="secondary"
                  onClick={() => {
                    fail(false)
                    busy(true)
                    attempt(retry + 1)
                  }}
                >
                  Retry
                </button>
                <a href={back} className="text">
                  Study plan
                </a>
              </div>
            ) : (
              <img
                key={url(page) + '-' + retry}
                data-tone={tone}
                alt={
                  'Chinese with Me · ' +
                  heading +
                  ', PDF page ' +
                  page +
                  (printed(page) ? ', printed page ' + printed(page) : '')
                }
                src={url(page)}
                style={{ width: Math.floor(width), opacity: loading ? 0 : 1 }}
                onDoubleClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect()
                  const x = (e.clientX - box.left) / box.width,
                    y = (e.clientY - box.top) / box.height
                  setFit(typeof fit === 'number' ? 'page' : area.w > 760 ? 1.42 : 2)
                  requestAnimationFrame(() => {
                    const node = stage.current
                    if (!node) return
                    node.scrollTo(
                      node.scrollWidth * x - area.w / 2,
                      node.scrollHeight * y - area.h / 2,
                    )
                  })
                }}
                onLoad={(e) => {
                  if (!e.currentTarget.isConnected) return
                  busy(false)
                  if (getBook().page !== page) changeBook({ page })
                }}
                onError={() => {
                  fail(true)
                  busy(false)
                }}
              />
            )}
          </div>
          {activeTask && !failed && (
            <button
              className="br-task"
              aria-pressed={!!book.tasks?.[activeTask.id]}
              onClick={() => toggleTask(activeTask.id)}
            >
              <Icon name="CircleCheck" size={16} />
              {book.tasks?.[activeTask.id] ? 'Completed' : activeTask.name}
              <span>{book.tasks?.[activeTask.id] ? 'Undo' : 'Mark done'}</span>
            </button>
          )}
        </div>
      </div>
      <div className="br-turn">
        <Control
          text="Previous page"
          icon="ChevronLeft"
          disabled={page === 1}
          action={() => jump(page - 1)}
        />
        <div className="br-counter" aria-live="polite">
          <span>PDF</span>
          <input
            key={scrub ?? page}
            aria-label="PDF page number"
            type="text"
            inputMode="numeric"
            maxLength={3}
            defaultValue={scrub ?? page}
            onFocus={(e) => e.currentTarget.select()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') {
                e.currentTarget.value = String(page)
                e.currentTarget.blur()
              }
            }}
            onBlur={(e) => {
              const p = Number(e.target.value)
              e.target.value = String(page)
              jump(p)
            }}
          />
          / {pageCount}
        </div>
        <input
          aria-label="Browse pages"
          type="range"
          min={1}
          max={pageCount}
          value={scrub ?? page}
          onChange={(e) => setScrub(Number(e.target.value))}
          onPointerUp={(e) => jump(Number(e.currentTarget.value))}
        />
        <Control
          text="Next page"
          icon="ChevronRight"
          disabled={page === pageCount}
          action={() => jump(page + 1)}
        />
      </div>
    </div>
  )
}
