import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { VoiceDesk } from './voice-desk'
import { roles, paperName, studioApi, message, type StudioState } from './studio-client'

// Invitation never travels in the page request, cookies or the referrer.
const token = location.hash.slice(1)
const api = studioApi(() => ({ Authorization: 'Bearer ' + token }), true)
function RecordingInvitation() {
  const [data, set] = useState<StudioState>()
  const [error, warn] = useState('')
  const [consent, allow] = useState(false)
  async function load() {
    try {
      if (!/^[a-zA-Z0-9_-]{43}$/.test(token))
        throw Error('Open the private link from your invitation.')
      const next = await api.status()
      if (!next.guest) throw Error('This link is unavailable.')
      set(next)
      warn('')
    } catch (e) {
      warn(message(e))
    }
  }
  useEffect(() => {
    void load()
  }, [])
  if (error)
    return (
      <section className="studio-nothing">
        <h2>Unable to open this invitation</h2>
        <p role="alert">{error}</p>
        <button className="secondary" onClick={() => void load()}>
          Try again
        </button>
      </section>
    )
  if (!data?.guest) return <p>Checking invitation…</p>
  const guest = data.guest,
    lines = Object.values(data.lines || {})
  return (
    <>
      <div className="eyebrow">Recording Studio · {roles[guest.role]}</div>
      <h1>{paperName(guest.paper)}</h1>
      <p className="guest-sub">
        {lines.length} lines · Invitation expires {new Date(guest.expires).toLocaleString('en-GB')}
      </p>
      {!consent ? (
        <section className="guest-intro">
          <h2>Before you record</h2>
          <p>
            Use standard Mandarin in a quiet room. Read only the Chinese line, in a clear, natural
            voice. Keep names, numbers and question tones intact.
          </p>
          <p>
            Preview each take on this device. Only saved clips are sent to the Inkstone
            administrator for review. Approved audio is shared with learners and may be downloaded
            for offline use.
          </p>
          <p>
            Use only your own voice or recordings you are authorized to share. Keep your invitation
            link private.
          </p>
          <button className="primary" onClick={() => allow(true)}>
            I agree · Open studio
          </button>
        </section>
      ) : (
        <VoiceDesk api={api} lines={lines} data={data} reload={load} />
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <main className="wrap studio guest-studio">
    <div className="guest-brand">
      <img src="/seal.svg" alt="" width="30" height="30" /> Inkstone
    </div>
    <RecordingInvitation />
  </main>,
)
