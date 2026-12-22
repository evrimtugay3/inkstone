import React, { useEffect, useState, useRef } from 'react'
import { Icon, Heading, Save, Sound } from './components'
import { deck, learningStatus, normalize } from '../public/study.js'
import { levels, senseKeys, wordKey } from '../public/levels.js'
import { translatePhrase, grammarNotes, phraseWordKeys } from '../public/phrases.js'
import { lookup, segment } from '../public/dictionary.js'
import { toast } from '../public/ui.js'
import { canKeep, keepWord, sentences, toggleSentence, practiceSentence } from '../public/collection.js'
import { createDeck } from '../public/flash.js'
import { start } from '../public/sessions.js'
import { sentenceFile } from '../public/voices.js'
import { play, stopAudio, hasRecording, localVoice } from '../public/audio.js'

type Clip = { hanzi: string; pinyin: string; english: string; tokens: string[] }
type Entry = Awaited<ReturnType<typeof lookup>>[number]
type Result = {
  phrase: (Clip & { source: string; note?: string; structure?: string }) | null
  pieces: Awaited<ReturnType<typeof segment>>
  matches: Entry[]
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
function Copy({ text }: { text: string }) {
  return (
    <button className="text" onClick={() => void copy(text)}>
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
              <button className="text" onClick={() => start([['Sentences', c.id]], 'Sentence builder')}>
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

async function interpret(q: string, from: string): Promise<Result> {
  const han = chinese.test(q)
  const local = deck()
  const exactMatches = local.filter(
    (w) => w.hanzi === q || w.traditional === q || w.english.toLowerCase() === q.toLowerCase(),
  )
  let phrase = translatePhrase(q, han ? 'zh' : 'en') as Result['phrase']
  let pieces: Result['pieces'] = [],
    matches: Entry[] = [],
    failed = false
  try {
    if (han || phrase) {
      pieces = await segment(phrase?.hanzi || q)
      if (!phrase && han) {
        const simplified = pieces.map((p) => p.entries[0]?.hanzi ?? p.text).join('')
        if (simplified !== q) phrase = translatePhrase(simplified, 'zh') as Result['phrase']
      }
    }
    if (!phrase && (!han || pieces.length === 1)) matches = await lookup(q, 12)
  } catch {
    failed = true
  }
  // Preserve the boundaries from the lesson when all tokens are course words.
  const localPieces = (tokens: string[]) =>
    tokens.map((t) => ({ text: t, entries: local.filter((w) => w.hanzi === t) as Entry[] }))
  if (phrase && phrase.tokens.every((t) => local.some((w) => w.hanzi === t))) {
    const original = pieces
    pieces = localPieces(phrase.tokens).map((p) => ({
      ...p,
      entries: original.find((o) => o.text === p.text)?.entries || p.entries,
    }))
  }
  if (exactMatches.length && !phrase)
    matches = [
      ...(exactMatches as Entry[]),
      ...matches.filter(
        (w) =>
          !exactMatches.some(
            (head) =>
              w.hanzi === head.hanzi &&
              w.pinyin.toLowerCase().replaceAll(' ', '') ===
                head.pinyin.toLowerCase().replaceAll(' ', ''),
          ),
      ),
    ]
  if (!han && !phrase && from === 'zh' && matches.length) {
    const isSound = (w: Entry) => normalize(w.pinyin) === normalize(q)
    matches.sort((a, b) => Number(isSound(b)) - Number(isSound(a)))
  }
  return { phrase, matches, pieces, failed }
}
function Definition({ entry }: { entry: Entry }) {
  const compatible = supportsReading(entry)
  const key = readingKey(entry)
  const w = compatible ? deck().find((w) => wordKey(w) === key) : undefined
  const h = entry.hanzi
  const level = tags[key]
  return (
    <div className="definition">
      <div className="grow">
        <div className="flex flex-wrap">
          {w ? (
            <button className="zh" lang="zh-Hans" data-action={'details:' + encodeURIComponent(key)}>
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
          {w && (
            <small>
              {level ? 'HSK ' + level + ' · ' : ''}
              {learningStatus(key)}
            </small>
          )}
        </div>
        <p>{entry.english}</p>
        {w?.example && (
          <button className="example-link" data-action={'details:' + encodeURIComponent(key)}>
            <span lang="zh-Hans">{w.example}</span> {w.translation}
          </button>
        )}
      </div>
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
  const { phrase, pieces, matches } = result
  const [pick, setPick] = useState(-1)
  const local = deck()
  const keys = phraseWordKeys(pieces.map((piece) => piece.text))
  const parts = pieces.map(({ entries, text }, i) => {
    const senses = local.filter((w) => w.hanzi === text || w.traditional === text)
    if (!senses.length) return { text, entries }
    const first = senses.find((w) => wordKey(w) === keys[i]) ?? senses[0]
    const other = senses.filter((w) => w !== first)
    const distinct = entries.filter((e) => !senses.some((w) => e.english === w.english))
    return { text, entries: [first as Entry, ...(other as Entry[]), ...distinct] }
  })
  const selected = pick >= 0 ? parts[pick] : parts.find((p) => p.entries.length)
  const words = local.filter((w) =>
    parts.some((p) => p.entries[0] && wordKey(p.entries[0]) === wordKey(w)),
  )
  const notes = grammarNotes(phrase?.hanzi || query)
  if (phrase?.note && !notes.some((n) => n.note === phrase.note))
    notes.unshift({ pattern: phrase.structure || 'Study tip', note: phrase.note })
  const showParts = parts.length > 1 || !!phrase
  return (
    <>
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
          <p className="small">
            Select a word to see its meanings. Decks include course words and words in your notebook.
          </p>
          <div className="segments">
            {parts.map((p, i) => {
              const head = p.entries[0]
              return head ? (
                <button key={i} aria-pressed={selected === p} onClick={() => setPick(i)}>
                  <span className="py">{head.pinyin}</span>
                  <span className="zh" lang="zh">
                    {p.text}
                  </span>
                  <small>{head.english.split(';')[0]}</small>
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
            <div className="definitions">
              {selected.entries.map((entry, i) => (
                <Definition key={i} entry={entry} />
              ))}
            </div>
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
          <div className="definitions">
            {matches.map((entry, i) => (
              <Definition entry={entry} key={i} />
            ))}
          </div>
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
    </>
  )
}
export function Translate() {
  const [text, setText] = useState(waiting)
  const [from, setFrom] = useState('zh')
  const [result, setResult] = useState<Result | null>(null)
  const [retry, setRetry] = useState(0)
  const box = useRef<HTMLTextAreaElement>(null)
  const q = text.trim()
  const zh = from === 'zh'
  useEffect(() => {
    waiting = ''
    return () => stopAudio()
  }, [])
  useEffect(() => {
    let cancelled = false
    setResult(null)
    if (!q) return
    const timer = setTimeout(() => {
      interpret(q, from)
        .then((data) => {
          if (!cancelled) setResult(data)
        })
        .catch(() => {
          if (!cancelled) setResult({ phrase: null, pieces: [], matches: [], failed: true })
        })
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [q, from, retry])
  const phrase = result?.phrase
  const head = result?.matches[0]
  const isChinese = chinese.test(q)
  const pinyinQuery = !!head && normalize(q) === normalize(head.pinyin)
  const toEnglish = isChinese || (!phrase && (head ? pinyinQuery : zh))
  const source = q ? toEnglish : zh
  const output = phrase
    ? isChinese
      ? phrase.english
      : phrase.hanzi
    : head
      ? toEnglish
        ? head.english
        : head.hanzi
      : ''
  function change(s: string) {
    setText(s.slice(0, 500))
    if (chinese.test(s)) setFrom('zh')
  }
  function swap() {
    setText(phrase ? output : head ? (toEnglish ? head.english.split(';')[0] : head.hanzi) : text)
    setFrom(source ? 'en' : 'zh')
    box.current?.focus()
  }
  const examples = zh
    ? ['我想喝一杯茶。', '你也学中文吗？', '图书馆', 'xuésheng']
    : ['I am a student.', 'I like apples.', 'Where are you?', 'tea']
  return (
    <div className="translate-page">
      <Heading
        label="Mandarin · English"
        title="Translate"
        text="Look up words, explore sentences and learn the grammar behind them."
      >
        <a className="secondary" href="#notebook/sentences">
          <Icon name="Bookmark" size={16} />
          Saved sentences
        </a>
      </Heading>
      <div className="translator">
        <div className="direction">
          <span>{source ? 'Chinese' : 'English'}</span>
          <button
            className="icon"
            disabled={!!q && !output}
            onClick={swap}
            aria-label="Swap languages"
            title="Swap languages"
          >
            <Icon name="Repeat2" />
          </button>
          <span>{source ? 'English' : 'Chinese'}</span>
        </div>
        <div className="panes">
          <div className="input-pane">
            <textarea
              ref={box}
              dir="auto"
              value={text}
              maxLength={500}
              spellCheck={false}
              autoComplete="off"
              aria-label="Text to translate"
              className={isChinese ? 'zh' : ''}
              lang={isChinese ? 'zh' : 'en'}
              placeholder={zh ? 'Enter Chinese or pinyin' : 'Enter an English word or sentence'}
              onChange={(e) => change(e.currentTarget.value)}
            />
            {text && (
              <button
                aria-label="Clear text"
                className="icon erase"
                onClick={() => {
                  setFrom(source ? 'zh' : 'en')
                  setText('')
                  box.current?.focus()
                }}
              >
                <Icon name="X" size={17} />
              </button>
            )}
            <div className="split">
              <button
                className="text"
                onClick={async () => {
                  try {
                    change(await navigator.clipboard.readText())
                    box.current?.focus()
                  } catch {
                    toast('Paste directly into the text box.')
                  }
                }}
              >
                <Icon name="SquarePen" size={16} />
                Paste
              </button>
              <small>{text.length} / 500</small>
            </div>
          </div>
          <div className="output-pane" aria-live="polite" aria-busy={!!q && !result}>
            {!q ? (
              <div className="empty-output">
                <Icon name="Languages" size={28} />
                <p>
                  Sentence translations for course examples and common patterns. Other text opens a
                  dictionary breakdown.
                </p>
              </div>
            ) : !result ? (
              <p>Looking up…</p>
            ) : output ? (
              <>
                <div className="output-label">
                  {phrase
                    ? phrase.source === 'Pattern'
                      ? 'Sentence pattern'
                      : phrase.source === 'Listening' ? 'Listening example' : 'Course example'
                    : 'Dictionary match'}
                </div>
                <div
                  className={'rendered' + (toEnglish ? '' : ' zh')}
                  lang={toEnglish ? 'en' : 'zh-Hans'}
                >
                  {output}
                </div>
                <div className="py">{phrase?.pinyin || head?.pinyin}</div>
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
                </div>
              </>
            ) : (
              <div className="empty-output">
                <Icon name="BookOpenText" size={26} />
                <p>
                  {result.failed
                    ? 'Dictionary unavailable.'
                    : result.pieces.some((p) => p.entries.length)
                      ? 'No full sentence match. Explore each word below.'
                      : 'No match found. Try a shorter phrase or a single word.'}
                </p>
              </div>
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
      {result && <Breakdown key={q} result={result} query={q} choose={change} />}
      <div className="dictionary-credit">
        <span>
          <Icon name="Lock" size={14} />
          Lookups stay on this device
        </span>
        <a href="/vendor/cedict-NOTICE.txt" target="_blank" rel="noreferrer">
          CC-CEDICT contributors via MDBG · CC BY-SA 4.0 <Icon name="ArrowUpRight" size={14} />
        </a>
      </div>
    </div>
  )
}
