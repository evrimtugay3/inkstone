import React, { useState } from 'react'
import { Icon, type Word } from './components'
import {
  ankiCards,
  ankiFilename,
  ankiTsv,
  dictionaryCredit,
  printSheets,
} from '../public/class-export.js'

const formats = [
  ['writing', 'Hanzi worksheet', 'Brush'],
  ['list', 'Vocabulary list', 'Rows3'],
  ['anki', 'Anki cards', 'Layers'],
] as const
type Format = (typeof formats)[number][0]
type Row = { word: Word; index: number; letters: string[] }

function Worksheet({ rows }: { rows: Row[] }) {
  return rows.map(({ word, index, letters }) => (
    <div className="ce-practice" key={index}>
      <div className="ce-prompt">
        <span className="ce-number">{index + 1}</span>
        <span className="ce-hanzi" lang="zh-Hans">
          {word.hanzi}
        </span>
        <span className="ce-reading">{word.pinyin}</span>
        <span>{word.english}</span>
      </div>
      {letters.map((character, i) => (
        <div className="ce-trace" key={i} aria-hidden="true" lang="zh-Hans">
          {Array.from({ length: 10 }, (_, n) => (
            <span key={n}>{n < 3 ? character : ''}</span>
          ))}
        </div>
      ))}
    </div>
  ))
}

function Vocabulary({ rows }: { rows: Row[] }) {
  return (
    <table className="ce-words" aria-label="Vocabulary list">
      <thead>
        <tr>
          <th>#</th>
          <th>Hanzi</th>
          <th>Pinyin</th>
          <th>English</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ word, index }) => (
          <tr key={index}>
            <td className="ce-number">{index + 1}</td>
            <td className="ce-hanzi" lang="zh-Hans">
              {word.hanzi}
            </td>
            <td className="ce-reading">{word.pinyin}</td>
            <td>{word.english}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function download(cards: ReturnType<typeof ankiCards>, title: string) {
  const file = new Blob([ankiTsv(cards)], { type: 'text/tab-separated-values;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = ankiFilename(title)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export function ClassExport({
  words,
  title,
  subtitle,
  onCancel,
}: {
  words: Word[]
  title: string
  subtitle: string
  onCancel: () => void
}) {
  const [format, setFormat] = useState<Format>('writing')
  const [page, setPage] = useState(0)
  const writing = format === 'writing'
  const anki = format === 'anki'
  const cards = anki ? ankiCards(words) : []
  const pages: Row[][] = anki ? [] : printSheets(words, writing, title, subtitle)
  const current = Math.min(page, pages.length - 1)
  const wordCount = words.length + (words.length === 1 ? ' word' : ' words')

  return (
    <section className="class-export">
      <div className="ce-controls">
        <button className="text ce-back" onClick={onCancel}>
          <Icon name="ArrowLeft" size={17} />
          Back to folder
        </button>
        <h1>Export study materials</h1>
        <p>
          {title} · {wordCount}
        </p>
        <div className="ce-formats" role="group" aria-label="Export format">
          {formats.map(([id, label, icon]) => (
            <button
              key={id}
              aria-pressed={format === id}
              onClick={() => {
                setFormat(id)
                setPage(0)
              }}
            >
              <Icon name={icon} size={20} />
              {label}
              {format === id && <Icon name="Check" size={17} />}
            </button>
          ))}
        </div>
        {anki ? (
          <>
            <button
              className="primary"
              disabled={!cards.length}
              onClick={() => download(cards, title)}
            >
              <Icon name="Download" size={17} />
              Download Anki TSV
            </button>
            <p>
              In Anki, import the UTF-8 file as <strong>Basic</strong> notes. Choose your deck, use
              Tab as the separator and leave HTML off.
            </p>
            <p>
              Map Hanzi to Front and pinyin with English to Back. Review duplicates before importing
              because Anki can update notes with the same front.
            </p>
            {cards.length < words.length && <p>Words with the same Hanzi share one card.</p>}
          </>
        ) : (
          <>
            <button className="primary" disabled={!pages.length} onClick={() => window.print()}>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 8V3h12v5M6 18H3V8h18v10h-3M6 14h12v7H6zM16 11h2" />
              </svg>
              Print or save as PDF
            </button>
            <p>
              Choose <strong>Save as PDF</strong> or a printer in the print dialog. Use portrait A4
              or Letter and turn off browser headers and footers.
            </p>
          </>
        )}
      </div>
      <div className="ce-preview">
        {!words.length ? (
          <p role="status">Add words to this folder to preview and export them.</p>
        ) : anki ? (
          <>
            <div className="ce-bar" role="status">
              <strong>Anki preview</strong>
              <span>
                {cards.length} {cards.length === 1 ? 'card' : 'cards'}
              </span>
            </div>
            <div className="ce-cards">
              <table aria-label="Anki cards">
                <thead>
                  <tr>
                    <th>Front</th>
                    <th>Back</th>
                  </tr>
                </thead>
                <tbody>
                  {cards.map(({ front, back }) => (
                    <tr key={front}>
                      <td lang="zh-Hans" className="ce-hanzi">
                        {front}
                      </td>
                      <td>{back}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div className="ce-bar">
              <strong>Print preview</strong>
              <div>
                <button
                  aria-label="Previous page"
                  disabled={current <= 0}
                  onClick={() => setPage(current - 1)}
                >
                  <Icon name="ChevronLeft" size={18} />
                </button>
                <span role="status">
                  Page {current + 1} of {pages.length}
                </span>
                <button
                  aria-label="Next page"
                  disabled={current === pages.length - 1}
                  onClick={() => setPage(current + 1)}
                >
                  <Icon name="ChevronRight" size={18} />
                </button>
              </div>
            </div>
            {pages.map((rows, i) => (
              <article key={i} className="ce-sheet" data-current={i === current}>
                <div className="ce-mast">
                  <span>Inkstone · {writing ? 'Hanzi worksheet' : 'Vocabulary list'}</span>
                  <span>
                    {i + 1} / {pages.length}
                  </span>
                </div>
                <h2>{title}</h2>
                {subtitle && <div className="ce-subtitle">{subtitle}</div>}
                {writing ? (
                  <>
                    <div className="ce-direction">
                      Trace the two gray copies in each row, then fill the empty squares.
                    </div>
                    <Worksheet rows={rows} />
                  </>
                ) : (
                  <Vocabulary rows={rows} />
                )}
                {rows.some(({ word }) => word.topic === 'Dictionary') && (
                  <div className="ce-credit">{dictionaryCredit}</div>
                )}
              </article>
            ))}
          </>
        )}
      </div>
    </section>
  )
}
