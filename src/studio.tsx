import React, { useState, useEffect, useSyncExternalStore } from 'react'
import { Heading, Icon } from './components'
import { studioBinding, connectLibrary } from '../public/sync.js'
import { allLines, builtIns, examPapers } from '../public/exam-scripts.js'
import { hasTake, coverage, setRecordings } from '../public/exam-recordings.js'
import { skill } from '../public/exams.js'
import { reviewSet, start } from '../public/sessions.js'
import { VoiceDesk } from './voice-desk'
import { BatchImport } from './batch'
import {
  studioApi,
  message,
  roles,
  paperName,
  lineState,
  type StudioState,
  type Line,
} from './studio-client'

const api = studioApi(() => ({ 'X-Inkstone-Notebook': studioBinding() }))
const root = '#practice/studio'
let current: StudioState | undefined
let error = ''
let attempt = 0
const listeners = new Set<() => void>()
const subscribe = (notify: () => void) => {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}
const get = () => current
function useStudio() {
  return useSyncExternalStore(subscribe, get)
}
export async function refreshStudio() {
  const mine = ++attempt
  try {
    const next = await api.status()
    if (attempt !== mine) return
    const changed = current && JSON.stringify(current.approved) !== JSON.stringify(next.approved)
    current = next
    error = ''
    setRecordings(next.approved)
    if (changed && !next.offline) connectLibrary()
  } catch (e) {
    if (attempt !== mine) return
    current = { admin: false, offline: true, approved: {}, drafts: {}, busy: [], invites: [] }
    setRecordings({})
    error = message(e)
  }
  listeners.forEach((notify) => notify())
}
const lineCount = (lines: Line[]) => lines.filter((l) => hasTake(l.id)).length
function mistakes() {
  return reviewSet().filter(
    ([kind, id, direction]) =>
      (kind === 'Words' && direction === 'listen') ||
      kind === 'Listening' ||
      (kind === skill && allLines.some((l) => l.question === id)),
  )
}
function MissLink() {
  const missed = mistakes().length
  return missed ? (
    <a href="#practice/mistakes/listening" className="text">
      <Icon name="History" size={16} /> Listening mistakes · {missed}
    </a>
  ) : null
}
export function StudioLink() {
  const data = useStudio()
  return (
    <div className="studio-links">
      <a href={root} className="text">
        <Icon name="AudioLines" size={17} />
        {data?.admin ? 'Recording Studio' : 'Exam audio coverage'}{' '}
        <Icon name="ChevronRight" size={14} />
      </a>
      <MissLink />
    </div>
  )
}
export function ExamStudioLink({ level }: { level: number }) {
  const data = useStudio()
  const lines = examPapers.filter((p) => p.level === level).flatMap((p) => p.lines)
  return (
    <div className="studio-links exam-audio-link">
      <a href={data?.admin ? root + '/coverage' : root} className="text">
        <Icon name="AudioLines" size={16} /> HSK {level} · {lineCount(lines)} of {lines.length}{' '}
        lines recorded
        <Icon name="ChevronRight" size={14} />
      </a>
      <MissLink />
    </div>
  )
}

const paperOptions = ['pilot', 'all', ...examPapers.map((p) => p.key)]
function group(scope: string) {
  return allLines.filter(
    (l) =>
      scope === 'all' ||
      l.paper === scope ||
      (scope === 'pilot' && ['p1', 'h2-p1'].includes(l.paper)),
  )
}
function PaperPicker({ value, onChange }: { value: string; onChange: (k: string) => void }) {
  return (
    <label>
      Assignment
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {paperOptions.map((p) => (
          <option key={p} value={p}>
            {p === 'pilot' ? 'Pilot · Both levels' : paperName(p)}
          </option>
        ))}
      </select>
    </label>
  )
}

function ScriptDownload({ lines, scope, role }: { lines: Line[]; scope: string; role: string }) {
  const [format, choose] = useState('Sheet')
  function download() {
    const csv = format === 'Sheet'
    const quote = (v: string) => '"' + v.replaceAll('"', '""') + '"'
    const sheet = [
      ['Clip ID', 'Test', 'Voice', 'Read aloud', 'Pinyin', 'English', 'Scene', 'Included'],
      ...lines.map((l) => [
        l.id,
        paperName(l.paper),
        roles[l.role],
        l.hanzi,
        l.pinyin,
        l.english,
        l.context.join(' / '),
        l.builtIn ? 'Yes' : 'No',
      ]),
    ]
    const body = csv
      ? sheet.map((row) => row.map(quote).join(',')).join('\r\n')
      : lines.map((l) => l.hanzi).join('\r\n')
    const url = URL.createObjectURL(
      new Blob(['\uFEFF', body], {
        type: csv ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8',
      }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'inkstone-' + scope + '-' + role + '-' + lines.length + (csv ? '.csv' : '.txt')
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="studio-bar script-download">
      <select value={format} aria-label="Script format" onChange={(e) => choose(e.target.value)}>
        <option value="Sheet">CSV · Casting sheet</option>
        <option value="Text">TXT · Chinese only</option>
      </select>
      <button className="secondary" disabled={!lines.length} onClick={download}>
        <Icon name="Download" size={17} />
        Export {lines.length} lines
      </button>
    </div>
  )
}

function Speakers({ data }: { data: StudioState }) {
  const [scope, assign] = useState('pilot')
  const [role, select] = useState('A')
  const [remaining, limit] = useState(true)
  const [link, setLink] = useState<{ url: string; id: string }>()
  const [status, show] = useState('')
  const [busy, setBusy] = useState(false)
  const [remove, mark] = useState('')
  const all = group(scope).filter((l) => !role || l.role === role)
  const pending = all.filter((l) => lineState(l, data) === 'To record')
  async function create() {
    if (!role || busy) return
    show('')
    setBusy(true)
    try {
      const result = await api.action('invite', { role, paper: scope })
      setLink({ url: location.origin + '/record#' + result.token, id: result.id })
      await refreshStudio()
    } catch (e) {
      show(message(e))
    } finally {
      setBusy(false)
    }
  }
  async function revoke(id: string) {
    setBusy(true)
    try {
      await api.action('revoke', { id })
      if (link?.id === id) setLink(undefined)
      mark('')
      show('Invitation revoked.')
      await refreshStudio()
    } catch (e) {
      show(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="speaker-page">
      <div className="studio-filters">
        <PaperPicker
          value={scope}
          onChange={(s) => {
            assign(s)
            setLink(undefined)
            show('')
          }}
        />
        <label>
          Voice
          <select
            value={role}
            onChange={(e) => {
              select(e.target.value)
              setLink(undefined)
              show('')
            }}
          >
            <option value="">All voices · Export only</option>
            {Object.entries(roles).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="speaker-grid">
        <section>
          <Icon name="ScrollText" size={25} />
          <h3>Prepare a script</h3>
          <p>
            Send a casting sheet to a Mandarin speaker or use a Chinese-only script for a
            read-through. Keep the clip IDs as filenames.
          </p>
          <label className="studio-check">
            <input type="checkbox" checked={remaining} onChange={(e) => limit(e.target.checked)} />
            Only lines still needed
          </label>
          <ScriptDownload lines={remaining ? pending : all} scope={scope} role={role || 'all'} />
        </section>
        <section>
          <Icon name="KeyRound" size={25} />
          <h3>Invite a speaker</h3>
          <p>
            Give one person a private link for this role. It expires after seven days. They can
            submit recordings without accessing learner notebooks.
          </p>
          <button
            className="primary"
            disabled={!role || busy || pending.length === 0}
            onClick={() => void create()}
          >
            <Icon name="Plus" size={16} />
            Create private link
          </button>
          {!role && <small>Choose a single voice to create a link.</small>}
          {link && (
            <div className="share-link">
              <p>Copy this link now. Share it privately with your speaker.</p>
              <input
                aria-label="Private invitation link"
                value={link.url}
                readOnly
                onFocus={(e) => e.target.select()}
              />
              <button
                className="text"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link.url)
                    show('Private link copied.')
                  } catch {
                    show('Select and copy the link above.')
                  }
                }}
              >
                Copy link
              </button>
            </div>
          )}
          <small role="status">{status}</small>
        </section>
      </div>
      <div className="studio-demo studio-flex">
        <div>
          <strong>Looking for a speaker?</strong>
          <p>Use a bilingual request with 13 sample lines across all seven question types.</p>
        </div>
        <a className="secondary" href="/mandarin-demo.txt" download="inkstone-mandarin-demo.txt">
          <Icon name="Download" size={16} />
          Demo script
        </a>
      </div>
      <details className="studio-notes">
        <summary>How to brief a speaker</summary>
        <p>
          Ask for clear, natural Putonghua at a beginner’s pace. Use Speaker A for the female role,
          Speaker B for the male role and a consistent narrator. Check the scene before reading.
          Read only the marked Chinese text, without numbers or explanations from the sheet.
        </p>
        <p>
          Record in a quiet room without music. Leave two seconds of silence between lines in a
          continuous take. Keep each file under six minutes. For separate clips, use the exact clip
          ID as the filename.
        </p>
        <p>
          Agree on permission to edit, host and share recordings for private learning, including
          offline playback. Arrange any additional distribution rights before using them elsewhere.
        </p>
      </details>
      <h3>Active invitations</h3>
      {!data.invites.length && <p>No active links.</p>}
      {data.invites.map((i) => (
        <div className="studio-invite studio-flex" key={i.id}>
          <div>
            <strong>
              {roles[i.role]} · {paperName(i.paper)}
            </strong>
            <small>
              Expires {new Date(i.expires).toLocaleString('en-GB')} · {i.id.slice(0, 6)}
            </small>
          </div>
          {remove === i.id ? (
            <div className="studio-bar">
              <button className="text" onClick={() => mark('')}>
                Cancel
              </button>
              <button className="secondary" disabled={busy} onClick={() => void revoke(i.id)}>
                Confirm revoke
              </button>
            </div>
          ) : (
            <button className="text" onClick={() => mark(i.id)}>
              Revoke
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
function Board({ data }: { data: StudioState }) {
  const [level, choose] = useState(1)
  const list = examPapers.filter((p) => p.level === level)
  return (
    <section className="coverage-board">
      <div className="studio-flex">
        <h2>Exam audio</h2>
        <div className="studio-chips" role="group" aria-label="Test level">
          {[1, 2].map((k) => (
            <button key={k} aria-pressed={level === k} onClick={() => choose(k)}>
              HSK {k}
            </button>
          ))}
        </div>
      </div>
      <p>
        Each bar shows full lines recorded for one paper. A question is complete when every line is
        ready. Other lines use word audio.
      </p>
      {list.map((p) => {
        const count = lineCount(p.lines)
        const complete = p.items.filter((q) => {
          const c = coverage(q.id)
          return c.ready === c.total
        }).length
        const recorded = p.items.filter((q) => coverage(q.id).ready > 0)
        return (
          <div className="studio-paper" key={p.key}>
            <div>
              <strong>Test {String(p.number).padStart(2, '0')}</strong>
              <small>
                {complete} of {p.items.length} questions complete
              </small>
            </div>
            <div>
              <small>
                {count} / {p.lines.length} lines
              </small>
              <progress max={p.lines.length} value={count} aria-label={paperName(p.key)} />
            </div>
            {recorded.length > 0 ? (
              <button
                className="secondary"
                onClick={() =>
                  start(
                    recorded.map((q) => [skill, q.id]),
                    'Listening practice',
                  )
                }
              >
                Practice · {recorded.length}
              </button>
            ) : data.admin ? (
              <a className="text" href={root + '/record/' + p.key}>
                Record <Icon name="ArrowRight" size={15} />
              </a>
            ) : (
              <small>Word audio</small>
            )}
          </div>
        )
      })}
      <p>
        Practice saves answers to Progress and the Mistake Notebook.{' '}
        <a href="/VOICES.md" target="_blank" rel="noreferrer">
          Recording credits
        </a>
      </p>
    </section>
  )
}

function StudioWork({ review, data }: { review: boolean; data: StudioState }) {
  const initial = location.hash.split('/')[3] || ''
  const [scope, assign] = useState(
    paperOptions.includes(initial) ? initial : review ? 'all' : 'pilot',
  )
  const [role, select] = useState('')
  const lines = group(scope).filter((l) => !role || l.role === role)
  const pending = lines.filter((l) => lineState(l, data) === 'To record')
  const byId = new Map(lines.map((l) => [l.id, l]))
  return (
    <>
      <div className="studio-filters">
        <PaperPicker value={scope} onChange={assign} />
        <label>
          Voice
          <select value={role} onChange={(e) => select(e.target.value)}>
            <option value="">All voices</option>
            {Object.entries(roles).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!review && (
        <BatchImport
          key={scope + role}
          lines={pending}
          submit={async (id, blob) => {
            await api.take(byId.get(id)!, blob, 'empty')
          }}
          done={() => void refreshStudio()}
        />
      )}
      <VoiceDesk
        key={scope + role + review}
        lines={lines}
        api={api}
        data={data}
        review={review}
        source={(id) => builtIns.get(id)}
        reload={refreshStudio}
      />
    </>
  )
}
function StudioArt() {
  return (
    <svg viewBox="0 0 250 105" fill="none" aria-hidden="true" className="studio-art">
      {Array.from({ length: 56 }, (_, i) => {
        const half =
          1.6 +
          Math.abs(Math.sin(i * 0.57) * Math.cos(i * 0.22)) * (i < 28 ? i * 1.65 : (56 - i) * 1.45)
        return (
          <path
            key={i}
            stroke={i < 29 ? '#b2e8cb' : '#7da995'}
            strokeWidth="2.6"
            strokeLinecap="round"
            d={'M' + (5 + 4.35 * i) + ' ' + (52 - half) + 'v' + half * 2}
          />
        )
      })}
      <path stroke="#ffc0a3" strokeWidth="2" d="M129 9v85" />
      <circle fill="#ffc0a3" cx="129" cy="9" r="4" />
    </svg>
  )
}
export function StudioPage() {
  const data = useStudio()
  const [refreshing, setRefreshing] = useState(false)
  useEffect(() => {
    void refreshStudio()
  }, [])
  const menu = [
    ['record', 'Record'],
    ['review', 'Review'],
    ['speakers', 'Speakers'],
    ['coverage', 'Coverage'],
  ]
  const route = location.hash.split('/')[2] || 'record'
  const tab = data?.admin ? menu.find(([k]) => k === route)?.[0] || 'record' : 'coverage'
  const count = lineCount(allLines)
  const drafts = Object.keys(data?.drafts ?? {}).length
  return (
    <div className="studio">
      <div className="studio-flex">
        <a className="back" href="#practice">
          <Icon name="ChevronLeft" size={17} /> Practice
        </a>
        <button
          className="text"
          disabled={refreshing}
          onClick={async () => {
            setRefreshing(true)
            await refreshStudio()
            setRefreshing(false)
          }}
        >
          <Icon name="RefreshCw" size={15} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      <Heading
        label={data?.admin ? 'Studio · HSK 1 & 2' : 'Listening · HSK 1 & 2'}
        title={data?.admin ? 'Recording Studio' : 'Exam audio coverage'}
        text={
          data?.admin
            ? 'Record Mandarin lines, invite speakers and review their takes.'
            : 'Find recorded questions and revisit missed answers.'
        }
      />
      {!data ? (
        <p>Checking recordings…</p>
      ) : (
        <>
          <section className="studio-total">
            <div>
              <small>Lines released</small>
              <strong>
                {count} <span>/ {allLines.length}</span>
              </strong>
            </div>
            {data.admin && (
              <div>
                <small>In review</small>
                <strong>{drafts}</strong>
              </div>
            )}
            <div>
              <small>Still needed</small>
              <strong>
                {allLines.length -
                  count -
                  Object.keys(data.drafts).filter((k) => !hasTake(k)).length}
              </strong>
            </div>
            <StudioArt />
          </section>
          {data.offline && (
            <p role="status" className="studio-note">
              {error
                ? 'Studio unavailable. Showing bundled recordings.'
                : 'Offline copy · Reconnect to manage recordings.'}
            </p>
          )}
          {data.admin && (
            <div role="navigation" aria-label="Studio sections" className="studio-tabs">
              {menu.map(([key, label]) => (
                <a
                  key={key}
                  href={root + '/' + key}
                  aria-current={tab === key ? 'page' : undefined}
                >
                  {label}
                  {key === 'review' && drafts > 0 ? ' · ' + drafts : ''}
                </a>
              ))}
            </div>
          )}
          {tab === 'coverage' ? (
            <>
              <Board data={data} />
              <MissLink />
            </>
          ) : tab === 'speakers' ? (
            <Speakers data={data} />
          ) : (
            <StudioWork review={tab === 'review'} data={data} />
          )}
        </>
      )}
    </div>
  )
}
