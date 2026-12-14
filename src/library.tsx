import { wordKey } from '../public/levels.js'
import React, { useState, useEffect, useRef } from 'react'
import { Icon, Glyph } from './components'
import { shelfItem, updateStory, readingChecks } from '../public/collection.js'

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
  const page = books.find((b) => b.id === section)
  if (page && detail === 'preview') return <Preview page={page} />
  if (page) {
    const line = /^line-(\d+)$/.exec(detail || '')
    return <Pages page={page} target={line ? Number(line[1]) - 1 : undefined} />
  }
  return <Shelf route={section || ''} part={detail || ''} />
}
export function Reader({ id }: { id: string }) {
  const page = books.find((r) => r.id === id)
  if (!page) return <LibraryLink />
  return <Pages page={page} />
}
function Pages({ page, target }: { page: Story; target?: number }) {
  const { id, title, lines, level, genre } = page
  const { list, fresh, minutes, count, percent, reviewed } = statsFor(page)
  const hasPictures = !!lines[0].image
  const [pictures, togglePictures] = useState(hasPictures)
  const [showAllWords, setAllWords] = useState(false)
  const [narration, setNarration] = useState(!!lines[0].audio)
  const group = sequenceFor(id)
  const part = group?.ids.indexOf(id)

  const item = shelfItem(id)
  const [pin, setPin] = useState(false)
  const [en, setEn] = useState(false)
  const [large, setLarge] = useState(false)
  const [slow, setSlow] = useState(false)
  const [shown, setShown] = useState<number[]>([])
  const [speaking, setSpeaking] = useState('')
  const sequence = useRef(0)
  const nodes = useRef<(HTMLElement | null)[]>([])
  const next = nextRead(page) as Story | undefined
  const jump = (i: number) => {
    const node = nodes.current[i]
    if (node)
      node.scrollIntoView({ block: node.offsetHeight > window.innerHeight * 0.7 ? 'start' : 'center' })
  }
  useEffect(() => {
    if (target !== undefined && lines[target]) jump(target)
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
  async function listen(i: number, rest: boolean) {
    stop()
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
    <div className="reader-view">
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
            ? group.title + ' · Part ' + (Number(part) + 1) + ' of ' + group.ids.length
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
          <button className="text" aria-pressed={pictures} onClick={() => togglePictures(!pictures)}>
            <Icon name="Eye" size={15} />
            {pictures ? 'Hide pictures' : 'Show pictures'}
          </button>
        </div>
      )}
      <div className="reader-tools">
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
            aria-pressed={en}
            className={en ? 'active' : ''}
            onClick={() => {
              setEn(!en)
              setShown([])
            }}
          >
            English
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
      <p className="reading-tip">Tap a word for meaning or a number to save your place.</p>
      <div className={'folio' + (large ? ' large' : '')}>
        {lines.map(({ tokens, py, en: meaning, image, alt }, i) => {
          const text = tokens.join('')
          const keys = editionKeys(page, tokens)
          const visible = en || shown.includes(i)
          const current = speaking
            ? speaking.startsWith(i + '-')
            : item.recent && !item.finished && item.place === i
          return (
            <section
              key={i}
              ref={(el) => {
                nodes.current[i] = el
              }}
              className={
                (current ? 'here ' : target === i ? 'referenced ' : '') +
                (pictures && image ? 'with-art' : '')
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
                {visible && <p>{meaning}</p>}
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
                  <button
                    className="text"
                    onClick={() => {
                      mark(i)
                      analyze(text)
                    }}
                  >
                    <Icon name="Languages" size={16} />
                    Explore
                  </button>
                  <ClipButton clip={{ hanzi: text, pinyin: py, english: meaning, tokens }} compact />
                </div>
              </div>
            </section>
          )
        })}
      </div>
      <div className="split flex-wrap reader-end">
        <button
          className="secondary"
          onClick={() => {
            stop()
            updateStory(id, {
              place: item.finished ? 0 : lines.length - 1,
              finished: !item.finished,
              recent: Date.now(),
            })
          }}
        >
          <Icon name={item.finished ? 'CircleCheck' : 'Check'} size={17} />
          {item.finished ? 'Finished · Mark unread' : 'Mark as read'}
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
            <small>Read next</small>
            <strong>{next.title}</strong>
          </span>
          <Icon name="ArrowRight" />
        </a>
      )}
    </div>
  )
}
