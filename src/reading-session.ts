export type ReadingTimer = {
  mode: 'idle' | 'paused' | 'done'
  elapsed: number
  notice: string
}

export type Stopwatch = ReadingTimer | {
  mode: 'running'
  started: number
  elapsed: number
  notice: string
}

export const idleTimer: ReadingTimer = { mode: 'idle', elapsed: 0, notice: '' }

export function runTimer(timer: Stopwatch, now: number): Stopwatch {
  if (timer.mode === 'running') return timer
  const elapsed = timer.mode === 'paused' ? timer.elapsed : 0
  return { mode: 'running', elapsed, started: now, notice: '' }
}

// Record the fraction of a second since the last display tick. Only elapsed
// milliseconds can travel to Translate and back, never the start timestamp.
export function pauseTimer(timer: Stopwatch, now: number): ReadingTimer {
  if (timer.mode !== 'running') return timer
  const elapsed = Math.round(timer.elapsed + (now - timer.started))
  return { mode: 'paused', elapsed, notice: '' }
}

type ReadingSession = {
  line: number
  target?: number
  offset?: number
  pin: boolean
  en: boolean
  parallel: boolean
  large: boolean
  slow: boolean
  narration: boolean
  pictures: boolean
  showAllWords: boolean
  shown: number[]
  timer: ReadingTimer
}

// Explore unmounts the reader. Keep the return trip in this tab only, separate
// from synced shelf progress. A fresh visit after returning starts normally.
const pending = new Map<string, { notebook: string; session: ReadingSession }>()

export function rememberReading(notebook: string, id: string, session: ReadingSession) {
  if (notebook) pending.set(id, { notebook, session })
}

export function readingSession(notebook: string, id: string) {
  const entry = pending.get(id)
  return entry?.notebook === notebook ? entry.session : undefined
}

export function clearReadingSession(id: string, session: ReadingSession) {
  if (pending.get(id)?.session === session) pending.delete(id)
}
