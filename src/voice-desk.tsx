import React, { useState, useRef, useEffect } from 'react'
import { Recorder } from './recorder'
import {
  roles,
  paperName,
  position,
  lineState,
  message,
  type Line,
  type StudioState,
  type Api,
} from './studio-client'

function ListenTake({ src, label }: { src: () => Promise<Blob>; label: string }) {
  const [mode, setMode] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle')
  const player = useRef<HTMLAudioElement | null>(null)
  const run = useRef(0)
  function stop() {
    run.current++
    if (player.current) {
      player.current.pause()
      URL.revokeObjectURL(player.current.src)
      player.current = null
    }
  }
  useEffect(() => {
    const interrupt = () => {
      stop()
      setMode('idle')
    }
    window.addEventListener('inkstone-audio-stop', interrupt)
    return () => {
      window.removeEventListener('inkstone-audio-stop', interrupt)
      stop()
    }
  }, [])
  async function play() {
    window.dispatchEvent(new Event('inkstone-audio-stop'))
    if (mode === 'playing' || mode === 'loading') return
    const mark = run.current
    setMode('loading')
    try {
      const blob = await src()
      if (mark !== run.current) return
      const audio = new Audio(URL.createObjectURL(blob))
      player.current = audio
      audio.onended = () => {
        if (mark === run.current) {
          stop()
          setMode('idle')
        }
      }
      audio.onerror = () => {
        if (mark === run.current) {
          stop()
          setMode('error')
        }
      }
      await audio.play()
      if (mark === run.current) setMode('playing')
    } catch {
      if (mark === run.current) {
        stop()
        setMode('error')
      }
    }
  }
  return (
    <button className="secondary" onClick={() => void play()}>
      {mode === 'playing'
        ? 'Stop'
        : mode === 'loading'
          ? 'Cancel'
          : mode === 'error'
            ? 'Retry playback'
            : label}
    </button>
  )
}

export function VoiceDesk({
  api,
  lines,
  data,
  reload,
  review = false,
  source,
}: {
  api: Api
  lines: Line[]
  data: StudioState
  reload: () => Promise<void>
  review?: boolean
  source?: (id: string) => string | undefined
}) {
  const guest = !!data.guest
  const [filter, setFilter] = useState(review ? 'In review' : 'To record')
  const [selected, select] = useState('')
  const [notice, notify] = useState('')
  const [problem, warn] = useState('')
  const [busy, block] = useState(false)
  const [pending, confirm] = useState('')
  const [taken, reset] = useState(0)
  const list = lines.filter((l) => filter === 'All' || lineState(l, data) === filter)
  const at = Math.max(
    0,
    list.findIndex((l) => l.id === selected),
  )
  const line = list[at]
  const id = line?.id
  const draft = data.drafts[id],
    released = data.approved[id]
  useEffect(() => {
    confirm('')
  }, [id, draft, released])
  const preset = source?.(id)
  const next = list[at + 1] || list[0]
  const start = Math.max(0, Math.min(at - 1, list.length - 5))
  const current = (i: number) => {
    confirm('')
    notify('')
    warn('')
    select(list[i]?.id || '')
  }
  async function change(action: string, wav?: Blob) {
    if (busy) return
    warn('')
    notify('')
    block(true)
    try {
      if (wav) await api.take(line, wav, draft)
      else await api.action(action, { id, revision: action === 'unpublish' ? released : draft })
      const what = wav
        ? 'Submitted for review'
        : action === 'approve'
          ? 'Released to learners'
          : action === 'reject'
            ? 'Draft removed'
            : 'Release withdrawn'
      notify(what + ' · ' + id)
      select(next?.id || '')
      reset((k) => k + 1)
      confirm('')
      await reload()
    } catch (err) {
      warn(message(err))
    } finally {
      block(false)
    }
  }
  return (
    <div className="voice-desk">
      <div className="studio-flex">
        <div className="studio-chips" aria-label="Line status" role="group">
          {(review ? ['In review', 'Released'] : ['To record', 'In review', 'All']).map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              disabled={busy}
              onClick={() => {
                current(-1)
                setFilter(f)
              }}
            >
              {f} ·{' '}
              {f === 'All' ? lines.length : lines.filter((l) => lineState(l, data) === f).length}
            </button>
          ))}
        </div>
        {line && (
          <label className="studio-pick">
            <span>Jump to</span>
            <select
              aria-label="Jump to line"
              disabled={busy}
              value={id}
              onChange={(e) => current(list.findIndex((l) => l.id === e.target.value))}
            >
              {list.map((l) => (
                <option key={l.id} value={l.id}>
                  {paperName(l.paper)} · {position(l.id)} · {l.hanzi}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {notice && (
        <p className="studio-note" role="status">
          {notice}
        </p>
      )}
      {problem && <p role="alert">{problem}</p>}
      {!line ? (
        <div className="studio-nothing">
          <h3>{review ? 'No takes here' : 'Queue complete'}</h3>
          <p>
            {review
              ? 'Select another test or check back after recordings are submitted.'
              : 'There are no remaining lines in this selection.'}
          </p>
        </div>
      ) : (
        <div className="desk-layout">
          <section className="desk-script">
            <div className="studio-flex">
              <div className="eyebrow">
                {paperName(line.paper)} · {position(id)}
              </div>
              <small>
                {at + 1} / {list.length}
              </small>
            </div>
            <div className="desk-line">
              <span className={'studio-badge role-' + line.role}>{roles[line.role]}</span>
              <div lang="zh-Hans" className="zh">
                {line.hanzi}
              </div>
              <div className="py">{line.pinyin}</div>
              <p>{line.english}</p>
            </div>
            {line.context.length > 1 && (
              <details className="studio-context">
                <summary>Full script · Read only the highlighted line</summary>
                {line.context.map((s, i) => (
                  <p className={id.endsWith('-' + (i + 1)) ? 'target' : ''} key={i} lang="zh-Hans">
                    {s}
                  </p>
                ))}
              </details>
            )}
            {(released || draft || preset) && (
              <div className="studio-bar">
                {draft && (
                  <ListenTake
                    key={draft}
                    label="Play draft"
                    src={() => api.listen(id, draft, 'draft')}
                  />
                )}
                {released ? (
                  <ListenTake
                    key={released}
                    label="Play release"
                    src={() => api.listen(id, released, 'approved')}
                  />
                ) : (
                  preset && (
                    <ListenTake
                      key={preset}
                      label="Play included audio"
                      src={async () => (await fetch(preset)).blob()}
                    />
                  )
                )}
              </div>
            )}
            {!review && (!guest || (!released && !data.busy.includes(id))) && (
              <Recorder
                key={id + '-' + taken}
                allowImport
                label={draft ? 'Replace draft & next' : 'Save & next'}
                busy={busy}
                onTake={(blob) => void change('save', blob)}
              />
            )}
            {guest && data.busy.includes(id) && <p>Another speaker has submitted this line.</p>}
            {review && (
              <div className="studio-review">
                {draft && (
                  <p>
                    Check the full line, tones, pacing and background noise. Only release audio you
                    have permission to use.
                  </p>
                )}
                {pending ? (
                  <div className="studio-bar">
                    <span>
                      {pending === 'approve'
                        ? 'Publish this take to all learners, including offline copies?'
                        : pending === 'reject'
                          ? 'Delete this draft?'
                          : 'Remove this take from future playback?'}
                    </span>
                    <button className="secondary" disabled={busy} onClick={() => confirm('')}>
                      Cancel
                    </button>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => void change(pending)}
                    >
                      Confirm
                    </button>
                  </div>
                ) : (
                  <div className="studio-bar">
                    {draft && (
                      <>
                        <button className="primary" onClick={() => confirm('approve')}>
                          Approve & release
                        </button>
                        <button className="text" onClick={() => confirm('reject')}>
                          Reject draft
                        </button>
                      </>
                    )}
                    {!draft && released && (
                      <button className="text" onClick={() => confirm('unpublish')}>
                        Withdraw release
                      </button>
                    )}
                    {!draft && !released && preset && (
                      <small>Included in Inkstone · Chinese Dialogues, COERLL</small>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="studio-flex desk-nav">
              <button className="text" disabled={busy || at === 0} onClick={() => current(at - 1)}>
                ← Previous
              </button>
              <button
                className="text"
                disabled={busy || at >= list.length - 1}
                onClick={() => current(at + 1)}
              >
                Next line →
              </button>
            </div>
          </section>
          <aside className="desk-side">
            <h3>Recording queue</h3>
            {list.slice(start, start + 5).map((l, i) => (
              <button
                key={l.id}
                disabled={busy}
                aria-current={id === l.id ? 'step' : undefined}
                onClick={() => current(i + start)}
              >
                <span>{String(i + start + 1).padStart(2, '0')}</span>
                <span>
                  <small>
                    {roles[l.role]} · {position(l.id)}
                  </small>
                  <span className="zh" lang="zh-Hans">
                    {l.hanzi}
                  </span>
                </span>
              </button>
            ))}
          </aside>
        </div>
      )}
    </div>
  )
}
