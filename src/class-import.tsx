import React, { useMemo, useRef, useState } from 'react'
import { classSample, previewClassImport, readClassFile } from '../public/class-import.js'
import { deck } from '../public/study.js'
import { Icon } from './components'

export type ImportedWord = import('../public/class-import.js').ImportedWord
type Props = {
  existing: string[]
  onImport: (keys: string[], additions: ImportedWord[]) => void
  onCancel: () => void
}

const template =
  'data:text/csv;charset=utf-8,' +
  encodeURIComponent('\uFEFF' + classSample.replaceAll('\n', '\r\n') + '\r\n')
function message(error: unknown) {
  return error instanceof Error && !(error instanceof DOMException)
    ? error.message
    : 'Could not open this list. Paste your rows below.'
}

export function ClassImport({ existing, onImport, onCancel }: Props) {
  const [text, setText] = useState('')
  const [filename, setFilename] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [issuesOnly, setIssuesOnly] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  function edit(value: string, name = '') {
    setText(value)
    setFilename(name)
    setError('')
    setIssuesOnly(false)
  }
  async function load(chosen: File) {
    setBusy(true)
    setError('')
    try {
      edit(await readClassFile(chosen), chosen.name)
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  const result = useMemo(() => {
    if (!text.trim()) return
    try {
      return { preview: previewClassImport(text, deck(), existing) }
    } catch (e) {
      return { error: message(e) }
    }
  }, [text, existing])
  const preview = result?.preview
  const ready = preview?.keys.length ?? 0
  const added = preview?.additions.length ?? 0
  const skipped = (preview?.rows.length ?? 0) - ready
  const issues =
    preview?.rows.filter(
      (row) => row.kind === 'error' || row.kind === 'duplicate' || row.message,
    ) ?? []
  const problem = error || result?.error
  return (
    <div className="class-import">
      <div className="ci-files">
        <input
          ref={file}
          hidden
          type="file"
          aria-label="Choose vocabulary file"
          accept=".csv,.tsv,.xlsx,.txt"
          onChange={(event) => {
            const chosen = event.target.files?.[0]
            event.target.value = ''
            if (chosen) void load(chosen)
          }}
        />
        <button
          className="secondary"
          type="button"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          <Icon name="Upload" size={17} />
          {busy ? 'Reading…' : 'Choose file'}
        </button>
        <a href={template} download="inkstone-vocabulary.csv">
          <Icon name="Download" size={16} />
          CSV template
        </a>
      </div>
      <p>
        XLSX (first sheet), CSV or TSV · Up to 1,000 words and 2 MB. Files are read on this device.
      </p>
      <div className="ci-editor">
        <div className="ci-line">
          <strong>{filename || (text ? 'Review or edit rows' : 'Or paste a list')}</strong>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              edit(text ? '' : classSample)
              editor.current?.focus()
            }}
          >
            {text ? 'Clear' : 'Try sample'}
          </button>
        </div>
        <textarea
          ref={editor}
          rows={5}
          aria-label="Vocabulary rows"
          disabled={busy}
          value={text}
          spellCheck={false}
          autoCapitalize="off"
          onChange={(event) => edit(event.target.value)}
          placeholder={'Hanzi, Pinyin, English\n大学, dàxué, university\n讲座, jiǎngzuò, lecture'}
        />
      </div>
      <p>
        Use one row per word. Separate Hanzi, pinyin and English with commas or tabs. For words
        already in Inkstone, Hanzi alone usually works.
      </p>
      <details>
        <summary>Optional columns and existing words</summary>
        <p>
          Add example, translation and note in that order, or use the template headings to rearrange
          columns. Quote fields that contain commas in CSV.
        </p>
        <p>
          Existing cards keep their definitions, examples, notes and progress. If a word has several
          meanings, include the reading or meaning you want.
        </p>
      </details>
      {problem && (
        <p className="ci-problem" role="alert">
          {problem}
        </p>
      )}
      {!busy &&
        !problem &&
        preview &&
        (preview.rows.length ? (
          <div className="ci-preview">
            <div className="ci-line">
              <div role="status">
                <strong>
                  {ready} ready · {skipped} skipped
                </strong>
                <p>
                  {added} new · {ready - added} from your deck
                </p>
              </div>
              {issues.length > 0 && (
                <button
                  type="button"
                  aria-pressed={issuesOnly}
                  onClick={() => setIssuesOnly(!issuesOnly)}
                >
                  {issuesOnly ? 'Show all' : 'Review flags (' + issues.length + ')'}
                </button>
              )}
            </div>
            <ol aria-label="Import preview" tabIndex={0}>
              {(issuesOnly ? issues : preview.rows).map((row) => (
                <li key={row.number}>
                  <span className="ci-number">{row.number}</span>
                  <div>
                    <b lang="zh">{row.hanzi || '—'}</b>
                    {row.pinyin && <span className="ci-reading">{row.pinyin}</span>}
                    {row.english && <div>{row.english}</div>}
                    {row.message && (
                      <p className={row.kind === 'error' ? 'ci-problem' : ''}>{row.message}</p>
                    )}
                  </div>
                  <span className={'ci-kind ci-' + row.kind}>
                    {row.kind === 'new'
                      ? 'New'
                      : row.kind === 'known'
                        ? 'In deck'
                        : row.kind === 'duplicate'
                          ? 'Duplicate'
                          : 'Skipped'}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <p role="status">Add vocabulary below the column headings.</p>
        ))}
      <div className="ci-actions">
        <button
          type="button"
          className="primary"
          disabled={busy || !ready || !!problem}
          onClick={() => {
            if (preview) onImport(preview.keys, preview.additions)
          }}
        >
          {ready && !busy && !problem
            ? 'Import ' + ready + (ready === 1 ? ' word' : ' words')
            : 'Import words'}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  )
}
