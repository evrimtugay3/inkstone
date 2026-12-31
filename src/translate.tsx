import React, { useEffect, useState, useRef } from 'react'
import { Icon, Heading, Save } from './components'
import { wordInfo, convertPinyin } from '../public/word-tools.js'
import { currentNotebook } from '../public/sync.js'
import { speakingPath } from '../public/speaking.js'
import {
  readHistory,
  remember,
  writeHistory,
  readingOf,
  glossParts,
  interpret,
} from '../public/translate-tools.js'
import { deck, learningStatus } from '../public/study.js'
import { levels, senseKeys, wordKey } from '../public/levels.js'
import { grammarNotes, phraseWordKeys } from '../public/phrases.js'
import type { lookup } from '../public/dictionary.js'
import { toast } from '../public/ui.js'
import {
  canKeep,
  keepWord,
  sentences,
  toggleSentence,
  practiceSentence,
} from '../public/collection.js'
import { createDeck } from '../public/flash.js'
import { start } from '../public/sessions.js'
import { sentenceFile } from '../public/voices.js'
import { play, stopAudio, hasRecording, localVoice } from '../public/audio.js'

type Clip = { hanzi: string; pinyin: string; english: string; tokens: string[] }
type Entry = Awaited<ReturnType<typeof lookup>>[number] & { contextual?: boolean }
type Result = {
  phrase:
    | (Clip & {
        source: string
        note?: string
        structure?: string
        alternateEnglish?: string
        alternateHanzi?: string
      })
    | null
  pieces: { text: string; entries: Entry[]; reading?: string; meaning?: string }[]
  matches: Entry[]
  source: string
  alternate: string
  failed: boolean
}
const tags: Record<string, number> = levels
const chinese = /\p{Script=Han}/u
let waiting = ''
export function analyze(text: string) {
  waiting = text
  location.hash = 'translate'
}
export function ClipButton({ clip, compact = false }: { clip: Clip; compact?: boolean }) {
  const saved = sentences().some((c) => c.hanzi === clip.hanzi)
  const label = saved ? 'Remove saved sentence' : 'Save sentence'
  return (
    <button
      className={(compact ? 'icon' : 'text') + ' clip'}
      title={label}
      aria-label={label}
      aria-pressed={saved}
      onClick={() => {
        toggleSentence(clip)
        toast(saved ? 'Sentence removed' : 'Saved to Notebook · Sentences')
      }}
    >
      <Icon name="Bookmark" size={17} />
      {!compact && (saved ? 'Saved' : 'Save sentence')}
    </button>
  )
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Copied')
  } catch {
    toast('Select the text to copy it on this device.')
  }
}
function Copy({ text, label = 'Copy' }: { text: string; label?: string }) {
  return (
    <button className="text" aria-label={label} onClick={() => void copy(text)}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <rect x="8" y="8" width="13" height="13" rx="2" />
        <path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1" />
      </svg>
      Copy
    </button>
  )
}
// A CC-CEDICT result has no course key. Its marked reading distinguishes
// the experiential particle from the verb, including searches for guo5.
function readingKey(entry: Entry) {
  if (entry.hanzi === '只' && entry.pinyin === 'zhǐ') return '只~only'
  if (entry.hanzi === '地' && entry.pinyin === 'dì') return '地~ground'
  if (entry.hanzi === '种' && entry.pinyin === 'zhǒng') return '种~kind'
  return entry.hanzi === '过' && entry.pinyin === 'guo' ? senseKeys[351] : wordKey(entry)
}
function supportsReading(entry: Entry) {
  const course = deck().find((w) => wordKey(w) === readingKey(entry))
  const exact = (py: string) => py.toLowerCase().replaceAll(' ', '').normalize('NFC')
  return !course || exact(course.pinyin) === exact(entry.pinyin)
}
function Listen({ clip }: { clip: Clip }) {
  const [active, setActive] = useState(false)
  const serial = useRef(0)
  const stop = () => {
    serial.current++
    stopAudio()
  }
  useEffect(() => () => stop(), [clip.hanzi])
  async function speak() {
    stop()
    if (active) {
      setActive(false)
      return
    }
    setActive(true)
    const version = serial.current
    const voice = localVoice()
    const tokens = phraseWordKeys(clip.tokens).filter((t) => chinese.test(t))
    let ok = false
    if (sentenceFile(clip.hanzi)) ok = await play(clip.hanzi)
    else if (!voice && tokens.length && tokens.every((t) => hasRecording(t))) {
      for (const t of tokens) {
        if (version !== serial.current) return
        ok = await play(t)
        if (!ok) break
      }
    } else ok = await play(clip.hanzi)
    if (version !== serial.current) return
    setActive(false)
    if (!ok) toast('Install a local Mandarin voice to listen to this sentence.')
  }
  return (
    <button className="text" onClick={() => void speak()}>
      <Icon name={active ? 'Pause' : 'Volume2'} size={17} />
      {active ? 'Stop' : 'Listen'}
    </button>
  )
}
export function SavedSentences() {
  const clips = sentences()
  const practice = clips.filter((c) => practiceSentence(c.id))
  return (
    <>
      <a className="back" href="#notebook">
        <Icon name="ChevronLeft" size={17} />
        Notebook
      </a>
      <Heading
        label="Personal collection"
        title="Saved sentences"
        text="Rebuild a sentence from its words or revisit the grammar."
      >
        {practice.length > 0 && (
          <button
            className="primary"
            onClick={() =>
              start(
                practice.map((c) => ['Sentences', c.id]),
                'Sentence builder',
              )
            }
          >
            <Icon name="Rows3" size={17} />
            Practice · {practice.length}
          </button>
        )}
      </Heading>
      {!clips.length && (
        <div className="empty-clips">
          <p>Bookmark a sentence in the library or save one from Translate.</p>
          <div className="flex flex-wrap">
            <a className="secondary" href="#library">
              Explore the library
            </a>
            <a className="text" href="#translate">
              Translate
            </a>
          </div>
        </div>
      )}
      {clips.map((c) => (
        <article key={c.id} className="saved-line">
          <div className="split">
            <strong className="zh" lang="zh-Hans">
              {c.hanzi}
            </strong>
            <ClipButton clip={c} compact />
          </div>
          <p className="py">{c.pinyin}</p>
          <p>{c.english}</p>
          <div className="flex flex-wrap">
            <Listen clip={c} />
            <button className="text" onClick={() => analyze(c.hanzi)}>
              <Icon name="Languages" size={17} />
              Explore
            </button>
            {practiceSentence(c.id) && (
              <button
                className="text"
                onClick={() => start([['Sentences', c.id]], 'Sentence builder')}
              >
                <Icon name="Rows3" size={17} />
                Practice
              </button>
            )}
            <Copy text={c.hanzi} />
          </div>
        </article>
      ))}
    </>
  )
}

function Definition({
  entry,
  choose,
  first = false,
}: {
  entry: Entry
  choose: (text: string) => void
  first?: boolean
}) {
  const compatible = supportsReading(entry)
  const key = readingKey(entry)
  const w = compatible ? deck().find((w) => wordKey(w) === key) : undefined
  const h = entry.hanzi
  const level = tags[key]
  const info = wordInfo(h, entry.pinyin)
  const { meaning, counters } = glossParts(entry.english)
  return (
    <div className="definition">
      <div className="split">
        <div className="grow">
          <div className="flex flex-wrap">
            {w ? (
              <button
                className="zh"
                lang="zh-Hans"
                data-action={'details:' + encodeURIComponent(key)}
              >
                {h}
              </button>
            ) : (
              <strong className="zh" lang="zh-Hans">
                {h}
              </strong>
            )}
            {entry.traditional && entry.traditional !== h && (
              <span className="variant zh" lang="zh-Hant">
                {entry.traditional}
              </span>
            )}
            <span className="py">{entry.pinyin}</span>
            {info.pos && <span className="lex-tag">{info.pos}</span>}
            {w && (
              <small>
                {level ? 'HSK ' + level + ' · ' : ''}
                {learningStatus(key)}
              </small>
            )}
          </div>
          <p>{meaning}</p>
        </div>
        <div className="lex-actions">
          {compatible && (
            <button
              className="say"
              data-action={'hear:' + encodeURIComponent(key)}
              aria-label={'Listen to ' + h}
            >
              <Icon name="Volume2" size={17} />
            </button>
          )}
          {w ? (
            <Save w={w} />
          ) : (
            compatible &&
            !entry.contextual &&
            canKeep(h) && (
              <button
                className="icon"
                aria-label={'Save ' + h}
                title="Save to Notebook"
                onClick={() => {
                  keepWord(entry)
                  toast('Saved to Notebook')
                }}
              >
                <Icon name="Bookmark" />
              </button>
            )
          )}
        </div>
      </div>
      {first && (
        <>
          {(
            [
              ['Measure words', info.counters.length ? info.counters : counters],
              ['Related', info.related],
              ['Opposites', info.opposites],
            ] as const
          ).map(
            ([label, values]) =>
              values.length > 0 && (
                <div className="lex-rel" key={label}>
                  <small>{label}</small>
                  {values.map((value) => (
                    <button type="button" key={value} onClick={() => choose(value.split(' ')[0])}>
                      {value}
                    </button>
                  ))}
                </div>
              ),
          )}
          {info.examples.map((e) => (
            <button className="lex-example" key={e.hanzi} onClick={() => choose(e.hanzi)}>
              <div className="grow">
                <span className="zh" lang="zh-Hans">
                  {e.hanzi}
                </span>
                <span className="py">{e.pinyin}</span>
                <span>{e.english}</span>
              </div>
              <Icon name="ArrowUpRight" size={17} />
            </button>
          ))}
        </>
      )}
    </div>
  )
}
function Definitions({ entries, choose }: { entries: Entry[]; choose: (text: string) => void }) {
  if (!entries.length) return null
  const rest = entries.slice(1)
  return (
    <div className="definitions">
      <Definition entry={entries[0]} choose={choose} first />
      {rest.length > 0 && (
        <details>
          <summary>More meanings & matches · {rest.length}</summary>
          {rest.map((entry, i) => (
            <Definition key={i} entry={entry} choose={choose} />
          ))}
        </details>
      )}
    </div>
  )
}
function Breakdown({
  result,
  query,
  choose,
}: {
  result: Result
  query: string
  choose: (text: string) => void
}) {
  const { phrase, pieces: parts, matches } = result
  const [pick, setPick] = useState(-1)
  const local = deck()
  const selected = pick >= 0 ? parts[pick] : parts.find((p) => p.entries.length)
  const words = local.filter((w) =>
    parts.some((p) => p.entries[0] && wordKey(p.entries[0]) === wordKey(w)),
  )
  const notes = grammarNotes(phrase?.hanzi || query)
  if (phrase?.note && !notes.some((n) => n.note === phrase.note))
    notes.unshift({ pattern: phrase.structure || 'Study tip', note: phrase.note })
  const showParts = parts.length > 1 || !!phrase
  return (
    <div className={'lex-layout' + (notes.length ? ' with-notes' : '')}>
      {showParts && (
        <section className="breakdown">
          <div className="split flex-wrap">
            <h2>Word breakdown</h2>
            {words.length > 0 && (
              <button className="text" onClick={() => createDeck(words)}>
                <Icon name="Plus" size={16} />
                Deck · {words.length}
              </button>
            )}
          </div>
          <p className="small">Select a word for meanings and usage.</p>
          <div className="segments">
            {parts.map((p, i) => {
              const head = p.entries[0]
              const gloss =
                p.meaning || (head ? glossParts(head.english).meaning.split(/[;,]/)[0] : '')
              return head ? (
                <button
                  key={i}
                  className={p.text.length > 2 || gloss.length > 12 ? 'lex-wide' : undefined}
                  aria-pressed={selected === p}
                  onClick={() => setPick(i)}
                >
                  <span className="py">{p.reading || head.pinyin.replaceAll(' ', '')}</span>
                  <span className="zh" lang="zh">
                    {p.text}
                  </span>
                  <small>{gloss}</small>
                </button>
              ) : (
                p.text.trim() && (
                  <span className="unknown zh" key={i}>
                    {p.text}
                  </span>
                )
              )
            })}
          </div>
          {selected && (
            <Definitions key={selected.text} entries={selected.entries} choose={choose} />
          )}
        </section>
      )}
      {notes.length > 0 && (
        <section className="notes">
          <h2>Grammar notes</h2>
          {notes.map(({ pattern, note }) => (
            <div key={pattern}>
              <Icon name="Lightbulb" />
              <div>
                <strong>{pattern}</strong>
                <p>{note}</p>
              </div>
            </div>
          ))}
        </section>
      )}
      {!phrase && matches.length > 0 && (
        <section className="breakdown">
          <h2>{matches.length > 1 ? 'Dictionary matches' : 'Dictionary entry'}</h2>
          <Definitions entries={matches} choose={choose} />
        </section>
      )}
      {!phrase && !chinese.test(query) && query.includes(' ') && (
        <section className="breakdown">
          <h2>Look up a word</h2>
          <div className="flex flex-wrap mt-4">
            {[...new Set(query.match(/[\p{L}’'-]+/gu))].map((t) => (
              <button key={t} className="pill" onClick={() => choose(t)}>
                {t}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
type HistoryEntry = { text: string; preview: string; from: string; pinyin: boolean }
function Recent({
  entries,
  choose,
  update,
}: {
  entries: HistoryEntry[]
  choose: (e: HistoryEntry) => void
  update: (entries: HistoryEntry[]) => void
}) {
  const [confirm, ask] = useState(false)
  return (
    <section className="lookup-history" id="recent-queries">
      <div className="split flex-wrap">
        <h2>Translation history</h2>
        {entries.length > 0 &&
          (confirm ? (
            <div className="flex">
              <button className="text" onClick={() => ask(false)}>
                Cancel
              </button>
              <button
                className="text"
                onClick={() => {
                  update([])
                  ask(false)
                }}
              >
                Clear all {entries.length}
              </button>
            </div>
          ) : (
            <button className="text" onClick={() => ask(true)}>
              <Icon name="Trash2" size={16} />
              Clear history
            </button>
          ))}
      </div>
      <p>Use Keep or press Enter to save up to 20 lookups in this tab.</p>
      <div className="lookup-list">
        {entries.map((e, i) => (
          <div key={i} className="split">
            <button className="grow" onClick={() => choose(e)}>
              <Icon name={e.pinyin ? 'AudioLines' : 'Languages'} size={18} />
              <span>
                <strong>{e.text}</strong>
                <small>{e.preview}</small>
              </span>
            </button>
            <button
              className="icon"
              aria-label={'Remove ' + e.text + ' from history'}
              onClick={() => {
                ask(false)
                update(entries.filter((item) => item !== e))
              }}
            >
              <Icon name="X" size={17} />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
export function Translate() {
  const [text, setText] = useState(waiting)
  const [from, setFrom] = useState('auto')
  const [result, setResult] = useState<Result | null>(null)
  const [retry, setRetry] = useState(0)
  const [pinyin, setPinyinMode] = useState(false)
  const [open, showHistory] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>(() => readHistory(currentNotebook()))
  const box = useRef<HTMLTextAreaElement>(null)
  const q = text.trim()
  const zh = from !== 'en'
  const isChinese = chinese.test(q)
  const lookupText = pinyin && !isChinese ? '' : q
  const pending = useRef(false)
  useEffect(() => {
    waiting = ''
    return () => stopAudio()
  }, [])
  useEffect(() => {
    let cancelled = false
    setResult(null)
    if (!lookupText) return
    const timer = setTimeout(() => {
      interpret(lookupText, pinyin ? 'zh' : from)
        .then((data) => {
          if (!cancelled) setResult(data)
        })
        .catch(() => {
          if (!cancelled)
            setResult({
              phrase: null,
              pieces: [],
              matches: [],
              failed: true,
              source: from,
              alternate: '',
            })
        })
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [lookupText, from, retry, pinyin])
  const phrase = result?.phrase
  const otherTranslation = isChinese ? phrase?.alternateEnglish : phrase?.alternateHanzi
  const head = result?.matches[0]
  const toEnglish = result
    ? result.source === 'zh'
    : from === 'zh' || (from === 'auto' && isChinese)
  const pinyinQuery = !isChinese && toEnglish
  const source = q ? toEnglish : zh
  const output = phrase
    ? isChinese
      ? phrase.english
      : phrase.hanzi
    : head
      ? toEnglish
        ? glossParts(head.english).meaning
        : head.hanzi
      : ''
  const reading = isChinese ? phrase?.pinyin || head?.pinyin || readingOf(result?.pieces ?? []) : q
  const converted = pinyin ? convertPinyin(reading) : null
  const preview = (converted?.numbered || output || (isChinese ? reading : '')).slice(0, 120)
  const busy = !!lookupText && !result
  const path = speakingPath(sentenceFile(phrase?.hanzi))
  const kept = history.some((e) => e.pinyin === pinyin && e.text === q && e.from === from)
  function update(entries: HistoryEntry[]) {
    setHistory(entries)
    if (!writeHistory(currentNotebook(), entries))
      toast('History is available until you leave this screen.')
  }
  function keep() {
    if (!q) return
    pending.current = busy
    if (busy) return
    if (!preview) return toast('Look up a word or phrase first.')
    update(remember(history, { text: q, preview, from, pinyin }))
    toast('Kept in history for this tab')
  }
  useEffect(() => {
    if (!busy && pending.current) keep()
  }, [busy])
  function change(s: string) {
    pending.current = false
    showHistory(false)
    const next = s.slice(0, 500)
    if (q !== next.trim()) setResult(null)
    setText(next)
    if (s.length > 500) toast('Using the first 500 characters.')
  }
  function chooseSource(next: string) {
    if (next === from) return
    pending.current = false
    setResult(null)
    setFrom(next)
  }
  function choose(s: string) {
    change(s)
    if (chinese.test(s) && from === 'en') chooseSource('zh')
    if (!chinese.test(s) && from === 'zh') chooseSource('en')
    const el = box.current
    if (el && el.getBoundingClientRect().top < 0)
      el.closest('.translator')?.scrollIntoView({ block: 'start' })
  }
  function switchMode(next: boolean) {
    if (next === pinyin) return
    showHistory(false)
    pending.current = false
    if (next && q && !isChinese && !pinyinQuery && output) {
      change(output)
      chooseSource('zh')
    }
    setPinyinMode(next)
  }
  function swap() {
    change(
      phrase
        ? output
        : head
          ? toEnglish
            ? glossParts(head.english).meaning.split(';')[0]
            : head.hanzi
          : text,
    )
    chooseSource(source ? 'en' : 'zh')
    box.current?.focus()
  }
  const examples = pinyin
    ? ['我想喝一杯茶。', 'ni3 hao3', 'xuésheng', 'nǚ’ér']
    : from === 'auto'
      ? ['我没去过上海。', 'I came by taxi.', 'shànghǎi', 'Where is the nearest library?']
      : zh
        ? ['我明天下午要去图书馆学习。', '我的书在哪儿？', '热', 'chūzūchē']
        : ['I like bananas.', 'How much is this?', 'Where is the nearest library?', 'taxi']
  return (
    <div className="translate-page">
      <div className="split lex-title">
        <h1>Translate</h1>
        <div className="lex-tools">
          <button
            className="text"
            aria-expanded={open}
            aria-controls="recent-queries"
            onClick={() => showHistory(!open)}
          >
            <Icon name="History" size={17} />
            History{history.length ? ' · ' + history.length : ''}
          </button>
          <a className="text" href="#notebook/sentences" title="Saved sentences">
            <Icon name="Bookmark" size={17} />
            Saved<span> sentences</span>
          </a>
        </div>
      </div>
      {open && (
        <Recent
          entries={history}
          choose={(e) => {
            change(e.text)
            setFrom(e.from)
            setPinyinMode(e.pinyin)
          }}
          update={update}
        />
      )}
      <div className="split flex-wrap lex-bar">
        <div className="skill-modes" role="group" aria-label="Translation tool">
          <button aria-pressed={!pinyin} onClick={() => switchMode(false)}>
            <Icon name="Languages" size={17} />
            Words & sentences
          </button>
          <button aria-pressed={pinyin} onClick={() => switchMode(true)}>
            <Icon name="AudioLines" size={17} />
            Pinyin
          </button>
        </div>
        <span>
          <Icon name="Lock" size={14} />
          Lookups stay on this device
        </span>
      </div>
      <div className="translator">
        {pinyin ? (
          <div className="direction py-direction">
            <span>Chinese or pinyin</span>
            <Icon name="ArrowRight" size={17} />
            <span>Marks & numbers</span>
          </div>
        ) : (
          <div className="direction">
            <select
              className="lex-source"
              aria-label="Input language"
              value={from}
              onChange={(e) => chooseSource(e.currentTarget.value)}
            >
              <option value="auto">
                {from === 'auto' && output
                  ? 'Auto · ' + (isChinese ? 'Chinese' : pinyinQuery ? 'Pinyin' : 'English')
                  : 'Auto-detect'}
              </option>
              <option value="en">English</option>
              <option value="zh">Chinese / pinyin</option>
            </select>
            <button
              className="icon"
              disabled={!!q && !output}
              onClick={swap}
              aria-label="Swap languages"
              title="Swap languages"
            >
              <Icon name="Repeat2" />
            </button>
            <span>
              {from === 'auto' && !output ? 'Chinese or English' : source ? 'English' : 'Chinese'}
            </span>
          </div>
        )}
        <div className="panes">
          <div className="input-pane">
            <textarea
              ref={box}
              dir="auto"
              value={text}
              maxLength={500}
              spellCheck={false}
              autoComplete="off"
              aria-label={pinyin ? 'Text to convert' : 'Text to translate'}
              className={isChinese ? 'zh' : ''}
              lang={isChinese ? 'zh' : 'en'}
              placeholder={
                pinyin
                  ? 'Try 中文, zhōngwén or zhong1wen2'
                  : from === 'auto'
                    ? 'Enter Chinese, English or pinyin'
                    : zh
                      ? 'Enter Chinese or pinyin'
                      : 'Enter an English word or sentence'
              }
              onChange={(e) => change(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  e.keyCode !== 229
                ) {
                  e.preventDefault()
                  keep()
                }
              }}
            />
            {text && (
              <button
                aria-label="Clear text"
                className="icon erase"
                onClick={() => {
                  change('')
                  box.current?.focus()
                }}
              >
                <Icon name="X" size={17} />
              </button>
            )}
            <div className="split">
              <div className="flex">
                <button
                  className="text"
                  onClick={async () => {
                    try {
                      change(await navigator.clipboard.readText())
                      box.current?.focus()
                    } catch {
                      toast('Paste directly into the text box.')
                      box.current?.focus()
                    }
                  }}
                >
                  <Icon name="SquarePen" size={16} />
                  Paste
                </button>
                {q && (
                  <button
                    className="text"
                    disabled={kept || (!busy && !preview)}
                    title="Keep in history for this tab (Enter)"
                    onClick={keep}
                  >
                    <Icon name={kept ? 'Check' : 'History'} size={16} />
                    {kept ? 'Kept' : 'Keep'}
                  </button>
                )}
              </div>
              <small>{text.length} / 500</small>
            </div>
          </div>
          <div className="output-pane" aria-live="polite" aria-busy={busy}>
            {!q ? (
              <div className="empty-output">
                <Icon name={pinyin ? 'AudioLines' : 'BookOpenText'} size={25} />
                <strong>{pinyin ? 'Two ways to read pinyin' : 'Words in context'}</strong>
                <p>
                  {pinyin
                    ? 'Convert between tone marks and numbers, or get a reading for Chinese text.'
                    : 'Look up a word or try a sentence from SIN 107. Select a word in the result to explore its meaning.'}
                </p>
              </div>
            ) : busy ? (
              <p>Looking up…</p>
            ) : converted ? (
              <>
                {(
                  [
                    ['Tone marks', converted.marked],
                    ['Tone numbers', converted.numbered],
                  ] as const
                ).map(([name, value]) => (
                  <div key={name} className="py-result">
                    <div className="split">
                      <span className="output-label">{name}</span>
                      <Copy label={'Copy ' + name.toLowerCase()} text={value} />
                    </div>
                    <div className="rendered">{value}</div>
                  </div>
                ))}
                {isChinese && (
                  <button className="text py-return" onClick={() => switchMode(false)}>
                    <Icon name="Languages" size={16} />
                    Explore this text
                  </button>
                )}
              </>
            ) : output ? (
              <>
                <div className="output-label">
                  {phrase
                    ? phrase.source === 'Pattern'
                      ? 'Sentence pattern'
                      : phrase.source === 'Listening'
                        ? 'Listening example'
                        : phrase.structure?.startsWith('SIN 107')
                          ? phrase.structure
                          : 'Course example'
                    : 'Dictionary match'}
                </div>
                <div
                  className={'rendered' + (toEnglish ? '' : ' zh')}
                  lang={toEnglish ? 'en' : 'zh-Hans'}
                >
                  {output}
                </div>
                <div className="py">
                  {pinyinQuery && !isChinese && !phrase ? head?.hanzi + ' · ' : ''}
                  {phrase?.pinyin || head?.pinyin}
                </div>
                {otherTranslation && (
                  <div className="lex-alternate">
                    <small>Also translated as</small>
                    <button
                      className="text"
                      lang={isChinese ? 'en' : 'zh-Hans'}
                      onClick={() => choose(otherTranslation)}
                    >
                      {otherTranslation}
                      <Icon name="ArrowUpRight" size={15} />
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap output-actions">
                  {phrase ? (
                    <Listen clip={phrase} />
                  ) : (
                    head &&
                    supportsReading(head) && (
                      <button
                        className="text"
                        data-action={'hear:' + encodeURIComponent(readingKey(head))}
                      >
                        <Icon name="Volume2" size={16} />
                        Listen
                      </button>
                    )
                  )}
                  <Copy text={output} />
                  {phrase && <ClipButton clip={phrase} />}
                  {path && (
                    <a href={path} className="text flex">
                      <Icon name="AudioLines" size={16} />
                      Speak
                    </a>
                  )}
                </div>
              </>
            ) : (
              <div className="empty-output">
                <Icon name="BookOpenText" size={26} />
                <p>
                  {result?.failed
                    ? 'Dictionary unavailable.'
                    : result?.alternate
                      ? 'No match in the selected language.'
                      : result?.pieces.some((p) => p.entries.length)
                        ? 'No full sentence match. Explore each word below.'
                        : 'No match found. Try a shorter phrase or a single word.'}
                </p>
              </div>
            )}
            {!pinyin && result?.alternate && (
              <button
                type="button"
                className="lex-read-as"
                onClick={() => chooseSource(result.alternate)}
              >
                <Icon name="Languages" size={15} />
                Read as {result.alternate === 'en' ? 'English' : isChinese ? 'Chinese' : 'pinyin'}
              </button>
            )}
          </div>
        </div>
      </div>
      {result?.failed && (
        <p className="help">
          The full dictionary could not load. Check your connection or offline copy.{' '}
          <button className="text" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </p>
      )}
      {!q && (
        <div className="sample-queries">
          <small>Try an example</small>
          {examples.map((s) => (
            <button key={s} className="chip" onClick={() => change(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {pinyin ? (
        <section className="py-guide">
          <div className="split flex-wrap">
            <h2>Five tone patterns</h2>
            <small>Select a syllable to hear it</small>
          </div>
          <div className="tone-examples">
            {['mā', 'má', 'mǎ', 'mà', 'ma'].map((syllable, i) => (
              <button key={i} onClick={() => void play(i === 4 ? '吗' : 'ma' + (i + 1))}>
                <span>{syllable}</span>
                <small>ma{i + 1}</small>
                <Icon name="Volume2" size={16} />
              </button>
            ))}
          </div>
          <p>
            Use v or u: for ü. Unmarked syllables get 5 for neutral tone. Add spaces between
            syllables to resolve ambiguous spellings. Check dictionary readings for characters with
            multiple pronunciations.
          </p>
        </section>
      ) : (
        result &&
        (output || !result.alternate) && (
          <Breakdown key={q} result={result} query={q} choose={choose} />
        )
      )}
      <div className="dictionary-credit">
        <a href="/vendor/cedict-NOTICE.txt" target="_blank" rel="noreferrer">
          CC-CEDICT contributors via MDBG · CC BY-SA 4.0 <Icon name="ArrowUpRight" size={14} />
        </a>
      </div>
    </div>
  )
}
