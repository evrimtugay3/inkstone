import { ReadingActivity, useReadingTimer, Warmup } from './reading-tools'
import { clearReadingSession, readingSession, rememberReading } from './reading-session'
import { currentNotebook } from '../public/sync.js'
import { wordKey } from '../public/levels.js'
import React, { useState, useLayoutEffect, useRef } from 'react'
import { Icon, Glyph } from './components'
import { completeReading, shelfItem, updateStory, readingChecks } from '../public/collection.js'

import { createDeck } from '../public/flash.js'
import { start } from '../public/sessions.js'
import { cards } from '../public/app.js'
import { play, playNarration, stopAudio } from '../public/audio.js'
import { toast } from '../public/ui.js'
import { analyze, ClipButton } from './translate'

import {
  LibraryLink,
  books,
  Shelf,
  StoryMark,
  Preview,
  type Story,
  statsFor,
  BookNote,
  backLink,
  rememberNext,
} from './books'
export { LibraryLink } from './books'
import { editionKeys, isText, sequenceFor, nextRead, courseLevel } from '../public/shelves.js'

export function Library() {
  const [, section, detail] = location.hash.split('/')
  if (section === 'activity') return <ReadingActivity />
  const page = books.find((b) => b.id === section)
  if (page && detail === 'preview') return <Preview page={page} />
  if (page) {
    const line = /^line-(\d+)$/.exec(detail || '')
    return <Pages key={page.id} page={page} target={line ? Number(line[1]) - 1 : undefined} />
  }
  return <Shelf route={section || ''} part={detail || ''} />
}
export function Reader({ id }: { id: string }) {
  const page = books.find((r) => r.id === id)
  if (!page) return <LibraryLink />
  return <Pages key={page.id} page={page} />
}
function Pages({ page, target }: { page: Story; target?: number }) {
  const { id, title, lines, level, genre } = page
  const { list, fresh, minutes, count, percent, reviewed, chars } = statsFor(page)
  const [saved] = useState(() => readingSession(currentNotebook(), id))
  const returning = saved && (target === undefined || target === saved.target) ? saved : undefined
  const hasPictures = !!lines[0].image
  const [pictures, togglePictures] = useState(saved?.pictures ?? hasPictures)
  const [showAllWords, setAllWords] = useState(saved?.showAllWords ?? false)
  const [narration, setNarration] = useState(saved?.narration ?? !!lines[0].audio)
  const group = sequenceFor(id)
  const part = group?.ids.indexOf(id)

  const item = shelfItem(id)
  const [pin, setPin] = useState(saved?.pin ?? false)
  const [en, setEn] = useState(saved?.en ?? false)
  const [parallel, setParallel] = useState(saved?.parallel ?? false)
  const timer = useReadingTimer(page, chars, stop, saved?.timer)
  const [large, setLarge] = useState(saved?.large ?? false)
  const [slow, setSlow] = useState(saved?.slow ?? false)
  const [shown, setShown] = useState<number[]>(saved?.shown ?? [])
  const [speaking, setSpeaking] = useState('')
  const sequence = useRef(0)
  const nodes = useRef<(HTMLElement | null)[]>([])
  const next = nextRead(page) as Story | undefined
  const jump = (i: number) => {
    const node = nodes.current[i]
    if (node)
      node.scrollIntoView({
        block: node.offsetHeight > window.innerHeight * 0.7 ? 'start' : 'center',
      })
  }
  useLayoutEffect(() => {
    if (saved) clearReadingSession(id, saved)
    if (returning) {
      const { line, offset } = returning
      const node = nodes.current[line]
      if (node && offset !== undefined && offset < window.innerHeight && offset > -node.offsetHeight)
        window.scrollBy(0, node.getBoundingClientRect().top - offset)
      else jump(line)
    } else if (target !== undefined && lines[target]) jump(target)
    else if (item.recent && !item.finished && item.place > 0) jump(item.place)
    return () => {
      sequence.current++
      stopAudio()
    }
  }, [])
  function stop() {
    sequence.current++
    stopAudio()
    setSpeaking('')
  }
  function mark(i: number, finished = false) {
    updateStory(id, { place: i, finished: finished || item.finished, recent: Date.now() })
  }
  function explore(line: number, text: string) {
    stop()
    rememberReading(currentNotebook(), id, {
      line,
      target,
      offset: nodes.current[line]?.getBoundingClientRect().top,
      pin,
      en,
      parallel,
      large,
      slow,
      narration,
      pictures,
      showAllWords,
      shown,
      timer: timer.snapshot(),
    })
    mark(line)
    analyze(text)
  }
  async function listen(i: number, rest: boolean) {
    stop()
    timer.pause()
    const turn = sequence.current
    for (let j = i; j < (rest ? lines.length : i + 1); j++) {
      if (turn !== sequence.current) return
      if (rest) jump(j)
      mark(j)
      const line = lines[j]
      const narrationFile = narration && line.audio
      if (narrationFile) {
        setSpeaking(j + '-page')
        const ok = await playNarration(narrationFile, slow ? 0.72 : 1)
        if (turn !== sequence.current) return
        if (!ok) {
          setSpeaking('')
          toast('Narration unavailable. Switch to word audio to continue.')
          return
        }
      } else
        for (const [n, t] of editionKeys(page, line.tokens).entries()) {
          if (!isText(t)) continue
          setSpeaking(j + '-' + n)
          const ok = await play(t, slow ? 0.72 : 1)
          if (turn !== sequence.current) return
          if (!ok) {
            setSpeaking('')
            toast('Playback stopped. Tap a word to hear it again.')
            return
          }
        }
      if (rest) await new Promise((done) => setTimeout(done, 400))
    }
    if (turn === sequence.current) setSpeaking('')
  }
  return (
    <div
      className={
        'reader-view' +
        (parallel ? ' rp-parallel' : '') +
        (page.genre === 'Messages' ? ' rp-chat' : '')
      }
    >
      <div className="split">
        <a className="back" href={backLink(page)}>
          <Icon name="ChevronLeft" size={17} />
          Library
        </a>
        <StoryMark page={page} />
      </div>
      <div className="reader-heading">
        <div className="eyebrow">
          {group
            ? group.title + ' · Chapter ' + (Number(part) + 1) + ' of ' + group.ids.length
            : (courseLevel(page) || level) + ' · ' + genre}{' '}
          · {minutes} min read
        </div>
        <h1>{title}</h1>
        {page.zhTitle && (
          <span className="zh" lang="zh-Hans">
            {page.zhTitle}
          </span>
        )}
        <p>{page.intro}</p>
      </div>
      {group && (
        <details className="rp-chapters">
          <summary>
            <Icon name="BookOpen" size={16} />
            Chapters{' '}
            <span>
              {Number(part) + 1} / {group.ids.length}
            </span>
            <Icon name="ChevronRight" size={15} />
          </summary>
          {group.ids.map((key: string, n: number) => (
            <a
              key={key}
              href={'#library/' + key}
              onClick={() => rememberNext(key)}
              aria-current={key === id ? 'page' : undefined}
            >
              <small>{n + 1}</small>
              {books.find((b) => b.id === key)?.title}
              {shelfItem(key).finished && <Icon name="CircleCheck" size={16} />}
            </a>
          ))}
        </details>
      )}
      <div className="rp-prep">
        <a className="reader-preview" href={'#library/' + id + '/preview'} onClick={stop}>
          {reviewed ? (
            <>
              <span className="level-track">
                <i style={{ width: percent + '%' }} />
              </span>
              <span>
                {percent}% familiar · {count} to learn
              </span>
            </>
          ) : (
            <span>{list.length} distinct words</span>
          )}
          <strong>
            Preview words <Icon name="ChevronRight" size={14} />
          </strong>
        </a>
        <Warmup page={page} fresh={fresh} before={stop} />
      </div>
      <BookNote page={page} />
      {hasPictures && (
        <div className="reading-options">
          {lines[0].audio ? (
            <button
              className="text"
              aria-pressed={narration}
              onClick={() => {
                stop()
                setNarration(!narration)
              }}
            >
              <Icon name={narration ? 'Headphones' : 'AudioLines'} size={16} />
              {narration
                ? 'Narration · ' +
                  Math.floor((page.audioSeconds || 0) / 60) +
                  ':' +
                  String((page.audioSeconds || 0) % 60).padStart(2, '0')
                : 'Word audio'}{' '}
              <Icon name="Repeat2" size={15} />
            </button>
          ) : (
            <small>Word audio</small>
          )}
          <button
            className="text"
            aria-pressed={pictures}
            onClick={() => togglePictures(!pictures)}
          >
            <Icon name="Eye" size={15} />
            {pictures ? 'Hide pictures' : 'Show pictures'}
          </button>
        </div>
      )}
      <div className="reader-tools">
        {timer.active && (
          <div className="rp-running">
            <span>Timed reading</span>
            {timer.control}
          </div>
        )}
        <div className="flex">
          <button
            className="pill"
            onClick={() => (speaking ? stop() : void listen(item.finished ? 0 : item.place, true))}
          >
            <Icon name={speaking ? 'Pause' : 'Headphones'} size={17} />
            {speaking ? 'Stop' : 'Listen'}
          </button>
          <button
            className="text"
            aria-label="Slow audio"
            aria-pressed={slow}
            onClick={() => {
              stop()
              setSlow(!slow)
            }}
          >
            {slow ? '0.72×' : '1×'}
          </button>
        </div>
        <div className="tabs">
          <button aria-pressed={pin} className={pin ? 'active' : ''} onClick={() => setPin(!pin)}>
            Pinyin
          </button>
          <button
            aria-pressed={en && !parallel}
            className={en && !parallel ? 'active' : ''}
            onClick={() => {
              setEn(!en || parallel)
              setParallel(false)
              setShown([])
            }}
          >
            English
          </button>
          <button
            className={parallel ? 'active' : ''}
            aria-pressed={parallel}
            onClick={() => {
              setParallel(!parallel)
              setEn(!parallel)
              setShown([])
            }}
          >
            Parallel
          </button>
          <button
            aria-pressed={large}
            className={large ? 'active' : ''}
            onClick={() => setLarge(!large)}
            aria-label="Large text"
          >
            Aa
          </button>
        </div>
      </div>
      <div className="rp-timing">
        <p className="reading-tip">
          {timer.active
            ? 'Time pauses for audio, pop-ups and hidden tabs.'
            : 'Tap a word for meaning or a number to save your place.'}
        </p>
        {!timer.active && timer.control}
      </div>
      <div className={'folio' + (large ? ' large' : '')}>
        {lines.map(({ tokens, py, en: meaning, image, alt, speaker }, i) => {
          const text = tokens.join('')
          const keys = editionKeys(page, tokens)
          const visible = en || shown.includes(i)
          const current = speaking
            ? speaking.startsWith(i + '-')
            : item.recent && (!item.finished || returning?.line === i) && item.place === i
          return (
            <section
              key={i}
              ref={(el) => {
                nodes.current[i] = el
              }}
              className={
                (current ? 'here ' : !returning && target === i ? 'referenced ' : '') +
                (pictures && image ? 'with-art' : '') +
                (speaker && speaker !== lines[0].speaker ? ' rp-reply' : '')
              }
            >
              <button
                aria-label={'Remember line ' + (i + 1)}
                className="line-number"
                aria-current={current ? 'step' : undefined}
                onClick={() => {
                  stop()
                  updateStory(id, { place: i, finished: false, recent: Date.now() })
                }}
              >
                {String(i + 1).padStart(2, '0')}
              </button>
              {pictures && image && (
                <img className="page-art" src={image} alt={alt || ''} loading="lazy" />
              )}
              <div className="grow">
                {speaker && <strong className="rp-speaker">{speaker}</strong>}
                <div className="rp-copy">
                  <div>
                    {pin && <p className="py">{py}</p>}
                    <div className="script zh" lang="zh-Hans">
                      {tokens.map((t, n) => {
                        if (!isText(t)) return <React.Fragment key={n}>{t}</React.Fragment>
                        return (
                          <span key={n} className="word-group">
                            <button
                              className={speaking === i + '-' + n ? 'voiced' : ''}
                              data-action={'details:' + encodeURIComponent(keys[n])}
                              onClick={() => {
                                stop()
                                mark(i)
                              }}
                            >
                              {t}
                            </button>
                          </span>
                        )
                      })}
                    </div>
                  </div>
                  {visible && <p className="rp-english">{meaning}</p>}
                </div>
                <div className="line-actions">
                  <button
                    className="icon"
                    aria-label={
                      (speaking.startsWith(i + '-') ? 'Stop line ' : 'Listen to line ') + (i + 1)
                    }
                    onClick={() => (speaking.startsWith(i + '-') ? stop() : void listen(i, false))}
                  >
                    <Icon name={speaking.startsWith(i + '-') ? 'Pause' : 'Volume2'} size={17} />
                  </button>
                  {!en && (
                    <button
                      className="text"
                      aria-pressed={visible}
                      onClick={() => {
                        mark(i)
                        setShown(visible ? shown.filter((n) => n !== i) : [...shown, i])
                      }}
                    >
                      {visible ? 'Hide' : 'Meaning'}
                    </button>
                  )}
                  <button className="text" onClick={() => explore(i, text)}>
                    <Icon name="Languages" size={16} />
                    Explore
                  </button>
                  <ClipButton
                    clip={{ hanzi: text, pinyin: py, english: meaning, tokens }}
                    compact
                  />
                </div>
              </div>
            </section>
          )
        })}
      </div>
      {timer.notice && (
        <div className="rp-result" role="status">
          {timer.notice}
          <a href="#library/activity">
            Reading activity <Icon name="ChevronRight" size={15} />
          </a>
        </div>
      )}
      <div className="split flex-wrap reader-end">
        <button
          className="secondary"
          onClick={() => {
            stop()
            if (timer.active) timer.finish()
            else if (item.finished) {
              timer.reset()
              updateStory(id, { place: 0, finished: false, recent: Date.now() })
            } else completeReading(page)
          }}
        >
          <Icon name={item.finished && !timer.active ? 'CircleCheck' : 'Check'} size={17} />
          {timer.active
            ? 'Finish timed read'
            : item.finished
              ? 'Finished · Mark unread'
              : 'Mark as read'}
        </button>
        <button
          className="primary"
          onClick={() => {
            stop()
            start(
              readingChecks(page).map((key: string) => ['Reading', key]),
              'Reading check',
            )
          }}
        >
          Reading check <Icon name="ArrowRight" size={17} />
        </button>
      </div>
      <section className="study-words">
        <h2>Story vocabulary</h2>
        <p>
          {list.length} words · {fresh.length} to learn
        </p>
        <div className="flex flex-wrap">
          {list.slice(0, showAllWords ? list.length : 12).map((w) => (
            <button
              className="chip"
              key={wordKey(w)}
              data-action={'details:' + encodeURIComponent(wordKey(w))}
              onClick={stop}
            >
              <span className="zh" lang="zh-Hans">
                {w.hanzi}
              </span>
              {w.pinyin}
            </button>
          ))}
        </div>
        {list.length > 12 && (
          <button className="text more-words" onClick={() => setAllWords(!showAllWords)}>
            {showAllWords ? 'Show fewer' : 'Show all ' + list.length + ' words'}
          </button>
        )}
        <div className="flex flex-wrap mt-4">
          <button
            className="secondary"
            onClick={() => {
              stop()
              createDeck(list)
            }}
          >
            <Icon name="Plus" size={16} />
            Add to deck
          </button>
          <button
            className="text"
            onClick={() => {
              stop()
              cards(fresh.length ? fresh : list)
            }}
          >
            {fresh.length ? 'Review unfamiliar words' : 'Review words'}
            <Icon name="ArrowRight" size={16} />
          </button>
        </div>
      </section>
      {next && (
        <a className="row" href={'#library/' + next.id} onClick={() => rememberNext(next.id)}>
          <Glyph name="BookOpenText" />
          <span className="grow">
            <small>{group ? 'Next chapter' : 'Read next'}</small>
            <strong>{next.title}</strong>
          </span>
          <Icon name="ArrowRight" />
        </a>
      )}
    </div>
  )
}
