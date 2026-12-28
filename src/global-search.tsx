import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { deck, state } from '../public/study.js'
import { dialog, modal, register } from '../public/ui.js'
import { createSearchIndex, searchEntries, searchFilters } from '../public/global-search.js'
import { Icon } from './components'

// Share the study dialog so search also pauses playback and reading timers, and
// the browser keeps the rest of the app inert until the sheet is dismissed.
export function GlobalSearch() {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => {
    function open(_id?: string, trigger?: HTMLElement) {
      if (dialog.open) return
      trigger?.focus({ preventScroll: true })
      modal('Search Inkstone', '<div id="global-search"></div>', {}, () => setHost(null))
      // Mount during the user gesture so mobile browsers will open the keyboard.
      flushSync(() => setHost(document.getElementById('global-search')))
    }
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey) return
      const command = event.ctrlKey || event.metaKey
      const target = event.target
      if (command && !event.shiftKey && event.key.toLowerCase() === 'k') {
        const box = document.getElementById('global-query') as HTMLInputElement | null
        if (dialog.open && !box) return
        event.preventDefault()
        if (dialog.open) box?.select()
        else open()
      } else if (!command && event.key === '/' && !dialog.open && !event.repeat) {
        if (
          target instanceof HTMLElement &&
          (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))
        )
          return
        event.preventDefault()
        open()
      }
    }
    register({ search: open })
    document.addEventListener('keydown', shortcut)
    return () => {
      register({ search: undefined })
      document.removeEventListener('keydown', shortcut)
    }
  }, [])
  return host ? createPortal(<SearchPanel />, host) : null
}

const batchSize = 30
type Match = {
  title: string
  target: string
  group: string
  icon: string
  subtitle: string
  key?: string
  pinyin?: string
  level?: number
}

function SearchPanel() {
  const [index] = useState(() => createSearchIndex(deck(), state))
  const [saved, setSaved] = useState(() => state.saved)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [cursor, setCursor] = useState(0)
  const [limit, setLimit] = useState(batchSize)
  const panel = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const matches: Match[] = useMemo(
    () => searchEntries(index, query, filter, saved),
    [index, query, filter, saved],
  )
  const visible = matches.slice(0, limit)
  const selected = Math.min(cursor, visible.length - 1)
  const quick = !query.trim() && filter === 'All'

  useLayoutEffect(() => {
    input.current?.focus({ preventScroll: true })
    // Some mobile browsers keep the layout viewport at full height while
    // the software keyboard covers the lower half of the dialog.
    const viewport = window.visualViewport
    const container = panel.current
    if (!viewport || !container) return
    const fit = () => {
      container.style.setProperty('--gs-viewport', viewport.height + 'px')
      container.toggleAttribute('data-compact', viewport.height < 300)
    }
    fit()
    viewport.addEventListener('resize', fit)
    return () => viewport.removeEventListener('resize', fit)
  }, [])
  useLayoutEffect(() => {
    if (results.current) results.current.scrollTop = 0
  }, [filter, query])

  function reset() {
    setCursor(0)
    setLimit(batchSize)
    input.current?.focus({ preventScroll: true })
  }
  function selectFilter(name: string) {
    setFilter(name)
    reset()
  }
  function keys(event: React.KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
    if (event.key === 'Escape') {
      event.preventDefault()
      dialog.close()
      return
    }
    if (selected < 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    if (event.key === 'Enter' && event.target === input.current) {
      event.preventDefault()
      document.getElementById('global-hit-' + selected)?.click()
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const next =
        event.key === 'ArrowDown'
          ? (selected + 1) % matches.length
          : selected
            ? selected - 1
            : visible.length - 1
      input.current?.focus({ preventScroll: true })
      flushSync(() => {
        if (next >= limit) setLimit(limit + batchSize)
        setCursor(next)
      })
      document.getElementById('global-hit-' + next)?.scrollIntoView({ block: 'nearest' })
    }
  }

  return (
    <div className="gs-panel" ref={panel} onKeyDown={keys}>
      <div className="gs-bar">
        <Icon name="Search" size={23} />
        <input
          id="global-query"
          ref={input}
          role="combobox"
          aria-label="Search Inkstone"
          aria-haspopup="grid"
          aria-controls="global-matches"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-activedescendant={selected < 0 ? undefined : 'global-hit-' + selected}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="Hanzi, pinyin, English or a page"
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value)
            reset()
          }}
        />
        {query && (
          <button
            className="gs-clear"
            aria-label="Clear search"
            onClick={() => {
              setQuery('')
              reset()
            }}
          >
            <Icon name="X" size={16} />
          </button>
        )}
        <button className="gs-close" data-action="close" aria-label="Close search">
          <kbd>Esc</kbd>
          <span>Cancel</span>
        </button>
      </div>
      <div className="gs-filters" role="group" aria-label="Filter search results">
        {searchFilters.map((name) => (
          <button
            key={name}
            aria-pressed={filter === name}
            onClick={(e) => {
              e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest' })
              selectFilter(name)
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="gs-title" role="status" aria-live="polite" aria-atomic="true">
        {quick ? 'Jump to' : matches.length + (matches.length === 1 ? ' result' : ' results')}
      </div>
      <div className="gs-results" ref={results}>
        <div
          role="grid"
          aria-label="Search results"
          id="global-matches"
          aria-rowcount={matches.length}
        >
          {visible.map(({ title, subtitle, target, group, icon, key, pinyin, level }, i) => {
            const active = selected === i
            const route = target.startsWith('#')
            const bookmarked = !!key && saved.includes(key)
            return (
              <div
                role="row"
                className="gs-row"
                key={target}
                aria-selected={active}
                aria-rowindex={i + 1}
                onPointerMove={(e) => {
                  if (
                    e.pointerType === 'mouse' &&
                    !active &&
                    document.activeElement === input.current
                  )
                    setCursor(i)
                }}
              >
                <div role="gridcell" className="gs-main" aria-colspan={key ? 1 : 3}>
                  <button
                    id={'global-hit-' + i}
                    tabIndex={-1}
                    className="gs-hit"
                    data-action={route ? undefined : target}
                    onClick={() => {
                      dialog.close()
                      if (route) location.hash = target
                    }}
                  >
                    {!key && (
                      <span className="gs-symbol" data-kind={group}>
                        <Icon name={icon} size={20} />
                      </span>
                    )}
                    <span className="gs-copy">
                      <strong>
                        {key ? (
                          <>
                            <span className="gs-zh" lang="zh-Hans">
                              {title}
                            </span>
                            <span className="gs-pinyin">{pinyin}</span>
                          </>
                        ) : (
                          title
                        )}
                      </strong>
                      <span>{subtitle}</span>
                    </span>
                    {key ? (
                      level && <span className="gs-kind">HSK {level}</span>
                    ) : (
                      <>
                        {!quick && <span className="gs-kind">{group}</span>}
                        <Icon name={route ? 'ArrowUpRight' : 'ChevronRight'} size={17} />
                      </>
                    )}
                  </button>
                </div>
                {key && (
                  <>
                    <div role="gridcell">
                      <button
                        className="gs-control"
                        data-action={'hear:' + encodeURIComponent(key)}
                        aria-label={'Listen to ' + title + ' (' + pinyin + ')'}
                        title="Play pronunciation"
                        tabIndex={active ? 0 : -1}
                        onFocus={() => setCursor(i)}
                      >
                        <Icon name="Volume2" size={18} />
                      </button>
                    </div>
                    <div role="gridcell">
                      <button
                        className="gs-control"
                        data-action={'star:' + encodeURIComponent(key)}
                        aria-label={'Bookmark ' + title + ' (' + subtitle + ')'}
                        aria-pressed={bookmarked}
                        title={bookmarked ? 'Remove bookmark' : 'Bookmark word'}
                        tabIndex={active ? 0 : -1}
                        onFocus={() => setCursor(i)}
                        onClick={() => {
                          // ui.js updates the notebook in its delegated click handler.
                          if (filter === 'Saved') input.current?.focus({ preventScroll: true })
                          window.setTimeout(() => setSaved(state.saved), 0)
                        }}
                      >
                        <Icon name="Bookmark" size={18} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
        {matches.length > limit && (
          <button className="gs-more" onClick={() => setLimit(limit + batchSize)}>
            Show more results <Icon name="Plus" size={16} />
          </button>
        )}
        {!matches.length && (
          <div className="gs-empty">
            <Icon name={filter === 'Saved' ? 'Bookmark' : 'Search'} size={26} />
            <h2>
              {filter === 'Saved' && !saved.length
                ? 'No saved words yet'
                : filter === 'Classes' && !query.trim()
                  ? 'No classes yet'
                  : 'No matches'}
            </h2>
            {filter !== 'All' ? (
              <button className="text" onClick={() => selectFilter('All')}>
                Search all categories
              </button>
            ) : (
              <p>Try a shorter phrase or pinyin without tones.</p>
            )}
          </div>
        )}
      </div>
      <div className="gs-footer">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> Move
        </span>
        <span>
          <kbd>Enter</kbd> Open
        </span>
        <button className="text" data-action="add" onClick={() => dialog.close()}>
          <Icon name="Plus" size={16} /> Add word
        </button>
      </div>
    </div>
  )
}
