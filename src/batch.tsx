import React, { useEffect, useRef, useState } from 'react'
import { decode } from './recorder'
import { prepareTake, studioRate } from '../public/pcm.js'

type Line = { id: string; hanzi: string }
type Props = { lines: Line[]; submit: (id: string, blob: Blob) => Promise<void>; done: () => void }
type Row = {
  name: string
  line?: Line
  clip?: ReturnType<typeof prepareTake>
  issue?: string
  saved?: boolean
}
type Work = { task: 'Checking' | 'Uploading'; count: number; total: number }

const audioTypes = 'audio/*,.wav,.mp3,.m4a,.webm,.ogg'
const stopEvent = 'inkstone-audio-stop'

// Detect pauses in a single-speaker session using 20 ms energy windows.
// Keep internal pauses and the edges of quiet consonants. Never infer which
// line is missing if the number of parts differs from the script.
function split(samples: Float32Array) {
  const frame = studioRate / 50
  const levels: number[] = []
  for (let start = 0; start < samples.length; start += frame) {
    let energy = 0
    const end = Math.min(start + frame, samples.length)
    for (let i = start; i < end; i++) energy += samples[i] * samples[i]
    levels.push(Math.sqrt(energy / (end - start)))
  }
  const sorted = levels.slice().sort((a, b) => a - b)
  const floor = sorted[Math.floor(sorted.length / 10)]
  const peak = sorted.at(-1) ?? 0
  const threshold = Math.max(0.002, peak * 0.025, Math.min(floor * 3, peak * 0.18))
  const parts: Float32Array[] = []
  let start = 0,
    last = -1,
    count = 0
  function finish() {
    if (count >= 4)
      parts.push(samples.subarray(Math.max(0, (start - 4) * frame), (last + 7) * frame))
    count = 0
  }
  for (let i = 0; i < levels.length; i++) {
    if (levels[i] <= threshold) continue
    if (count && i - last > 60) finish()
    if (!count) start = i
    last = i
    count++
  }
  finish()
  return parts
}

function failed(error: unknown) {
  return error instanceof Error && !(error instanceof DOMException)
    ? error.message
    : 'Could not read this audio.'
}

export function BatchImport({ lines, submit, done }: Props) {
  const [rows, setRows] = useState<Row[]>([])
  const [work, setWork] = useState<Work>()
  const [stopping, setStopping] = useState(false)
  const [alert, setAlert] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [playing, setPlaying] = useState(-1)
  const stop = useRef(false)
  const mounted = useRef(true)
  const saved = useRef(new Set<string>())
  const release = useRef<(() => void) | null>(null)
  const named = useRef<HTMLInputElement>(null)
  const long = useRef<HTMLInputElement>(null)
  const pending = new Map(lines.map((line) => [line.id, line]))
  function eligible(row: Row) {
    return (
      !!row.clip &&
      !!row.line &&
      !row.saved &&
      !saved.current.has(row.line.id) &&
      pending.get(row.line.id)?.hanzi === row.line.hanzi
    )
  }
  const ready = rows.filter(eligible)
  const complete = rows.filter((row) => row.saved).length
  function silence() {
    release.current?.()
    release.current = null
    setPlaying(-1)
  }
  useEffect(() => {
    mounted.current = true
    window.addEventListener(stopEvent, silence)
    return () => {
      mounted.current = false
      stop.current = true
      window.removeEventListener(stopEvent, silence)
      release.current?.()
    }
  }, [])

  function preview(row: Row, index: number) {
    window.dispatchEvent(new Event(stopEvent))
    if (playing === index || !row.clip) return
    const url = URL.createObjectURL(row.clip.wav)
    const audio = new Audio(url)
    const close = () => {
      audio.pause()
      URL.revokeObjectURL(url)
    }
    release.current = close
    setPlaying(index)
    audio.onended = () => {
      if (release.current === close) silence()
    }
    audio.play().catch(() => {
      if (release.current !== close || !mounted.current) return
      silence()
      setAlert('Could not play the selected line.')
    })
  }

  function reset() {
    silence()
    setAlert('')
    setRows([])
    setConfirmed(false)
  }
  async function inspect(files: File[], separate: boolean) {
    if (!files.length || work) return
    reset()
    stop.current = false
    const next: Row[] = []
    setWork({ task: 'Checking', count: 0, total: files.length })
    try {
      if (separate) {
        const parts = split(await decode(files[0]))
        if (stop.current) return
        if (parts.length !== lines.length) {
          setAlert(
            'Found ' +
              parts.length +
              ' parts for ' +
              lines.length +
              ' pending lines. Check the pauses or select a matching set of lines. No lines were assigned.',
          )
          return
        }
        parts.forEach((samples, i) => {
          const row: Row = { line: lines[i], name: 'Part ' + (i + 1) }
          try {
            row.clip = prepareTake(samples)
          } catch (err) {
            row.issue = failed(err)
          }
          next.push(row)
        })
      } else {
        const ids = files.map((file) => file.name.replace(/\.[^.]+$/, '').toLowerCase())
        const counts = new Map<string, number>()
        for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1)
        for (const [i, file] of files.entries()) {
          if (stop.current) return
          const id = ids[i]
          const line = pending.get(id)
          const row: Row = { name: file.name, line }
          if (counts.get(id)! > 1) row.issue = 'Duplicate ID'
          else if (!line || saved.current.has(id)) row.issue = 'No matching pending line'
          else {
            try {
              row.clip = prepareTake(await decode(file))
            } catch (err) {
              row.issue = failed(err)
            }
          }
          next.push(row)
          if (mounted.current) setWork({ task: 'Checking', count: i + 1, total: files.length })
        }
      }
      if (mounted.current && !stop.current) setRows(next)
    } catch (error) {
      if (mounted.current) setAlert(failed(error))
    } finally {
      if (mounted.current) {
        setWork(undefined)
        setStopping(false)
      }
    }
  }

  async function upload() {
    if (work || !confirmed || !ready.length) return
    silence()
    setAlert('')
    setConfirmed(false)
    stop.current = false
    let count = 0
    setWork({ task: 'Uploading', count, total: ready.length })
    for (const row of ready) {
      if (stop.current || !row.line || !row.clip) break
      let issue = ''
      try {
        await submit(row.line.id, row.clip.wav)
        saved.current.add(row.line.id)
      } catch (error) {
        issue =
          error instanceof Error && !(error instanceof TypeError)
            ? error.message || 'Upload failed'
            : 'Upload failed. Check your connection.'
      }
      if (!mounted.current) return
      setRows((prev) => prev.map((r) => (r === row ? { ...r, saved: !issue, issue } : r)))
      setWork({ task: 'Uploading', count: ++count, total: ready.length })
    }
    if (!mounted.current) return
    setWork(undefined)
    setStopping(false)
    done()
  }

  function select(event: React.ChangeEvent<HTMLInputElement>, separate: boolean) {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    void inspect(files, separate)
  }

  return (
    <details
      className="batch-import"
      onToggle={(e) => {
        if (!e.currentTarget.open) silence()
      }}
    >
      <summary>Batch import · {lines.length} pending</summary>
      <div className="batch-body">
        <p>
          Match audio files by line ID, such as <code>{lines[0]?.id ?? 'p1-q1-1'}.wav</code>. For
          one longer recording, read the pending lines in order with at least 1.2 seconds of silence
          between them. Use files up to six minutes and 32 MB each.
        </p>
        <input
          type="file"
          hidden
          multiple
          ref={named}
          accept={audioTypes}
          aria-label="Choose named audio files"
          onChange={(e) => select(e, false)}
        />
        <input
          type="file"
          hidden
          ref={long}
          accept={audioTypes}
          aria-label="Choose a recording with pauses"
          onChange={(e) => select(e, true)}
        />
        {work ? (
          <div className="batch-work">
            <span role="status">
              {work.task} · {work.count} of {work.total}
            </span>
            <progress max={work.total} value={work.count} aria-label={work.task} />
            <button
              type="button"
              className="text"
              disabled={stopping}
              onClick={() => {
                stop.current = true
                setStopping(true)
              }}
            >
              {stopping ? 'Stopping…' : 'Stop'}
            </button>
          </div>
        ) : (
          <div className="capture-buttons">
            <button
              type="button"
              className="secondary"
              disabled={!lines.length}
              onClick={() => named.current?.click()}
            >
              Match files
            </button>
            <button
              type="button"
              className="secondary"
              disabled={!lines.length}
              onClick={() => long.current?.click()}
            >
              Split by pauses
            </button>
            {!!rows.length && (
              <button type="button" className="text" onClick={reset}>
                Clear list
              </button>
            )}
          </div>
        )}
        {alert && <p role="alert">{alert}</p>}
        {!!rows.length && (
          <>
            <strong role="status">
              {ready.length} ready · {rows.length - ready.length - complete} skipped · {complete}{' '}
              saved
            </strong>
            <ol className="batch-rows">
              {rows.map((row, i) => (
                <li key={i}>
                  <div>
                    <small>
                      {row.name} {row.line && ' · ' + row.line.id}
                    </small>
                    {row.line && (
                      <div className="zh" lang="zh-Hans">
                        {row.line.hanzi}
                      </div>
                    )}
                    {row.saved ? (
                      <small>Saved for review</small>
                    ) : row.issue || !eligible(row) ? (
                      <small className="batch-issue">{row.issue || 'Line no longer pending'}</small>
                    ) : null}
                  </div>
                  {row.clip && (
                    <button
                      disabled={!!work}
                      type="button"
                      className="text"
                      aria-label={
                        (playing === i ? 'Stop ' : 'Preview ') + (row.line?.id ?? row.name)
                      }
                      onClick={() => preview(row, i)}
                    >
                      {playing === i ? 'Stop' : 'Play'} · {row.clip.seconds.toFixed(1)}s
                    </button>
                  )}
                </li>
              ))}
            </ol>
            {!!ready.length && !work && (
              <>
                <label className="batch-check">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.currentTarget.checked)}
                  />
                  I checked the matched lines and have permission to share these recordings.
                </label>
                <button
                  type="button"
                  className="primary"
                  disabled={!confirmed}
                  onClick={() => void upload()}
                >
                  Upload {ready.length} for review
                </button>
              </>
            )}
          </>
        )}
      </div>
    </details>
  )
}
