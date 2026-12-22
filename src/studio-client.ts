export type Line = {
  id: string
  paper: string
  role: string
  hanzi: string
  pinyin: string
  english: string
  context: string[]
  version: string
  builtIn?: boolean
}
export type Invite = { id: string; role: string; paper: string; expires: number }
export type StudioState = {
  admin: boolean
  offline?: boolean
  approved: Record<string, string>
  drafts: Record<string, string>
  invites: Invite[]
  busy: string[]
  guest?: Omit<Invite, 'id'>
  lines?: Record<string, Line>
}

export const roles: Record<string, string> = { A: 'Speaker A', B: 'Speaker B', N: 'Narrator' }
export function paperName(paper: string) {
  if (paper === 'pilot') return 'Pilot · Test 1 at both levels'
  if (paper === 'all') return 'All 15 tests'
  return 'HSK ' + (paper.startsWith('h2') ? 2 : 1) + ' · Test ' + paper.split('p').at(-1)
}
export const position = (id: string) => {
  const [q, turn] = id.split('-q')[1].split('-')
  return 'Q' + q + ' · Line ' + turn
}
export const message = (err: unknown) => (err instanceof Error ? err.message : 'Try again.')

export function studioApi(auth: () => Record<string, string>, guest = false) {
  async function request(path: string, init: RequestInit = {}) {
    const res = await fetch('/api/studio' + path, {
      ...init,
      headers: { ...auth(), ...init.headers },
      credentials: guest ? 'omit' : 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    })
    if (!res.ok) {
      const error = await res.json().catch(() => ({}))
      throw Error(error.error || 'Studio unavailable. Reconnect and try again.')
    }
    return res
  }
  return {
    status: async (): Promise<StudioState> => (await request('')).json(),
    action: async (method: string, payload: object) => {
      const res = await request('/' + method, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      return res.json()
    },
    take: async (line: Line, wav: Blob, revision = 'new'): Promise<{ revision: string }> => {
      const res = await request('/draft/' + line.id, {
        method: 'PUT',
        headers: {
          'X-Inkstone-Script': line.version,
          'X-Inkstone-Revision': revision,
          'Content-Type': 'audio/wav',
        },
        body: wav,
      })
      return res.json()
    },
    listen: async (id: string, revision: string, type: 'draft' | 'approved') =>
      (await request('/' + type + '/' + id + '/' + revision)).blob(),
  }
}
export type Api = ReturnType<typeof studioApi>
export function lineState(line: Line, data: StudioState) {
  if (data.drafts[line.id] || data.busy.includes(line.id)) return 'In review'
  if (data.approved[line.id] || line.builtIn) return 'Released'
  return 'To record'
}
