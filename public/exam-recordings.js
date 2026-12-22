import { scripts, builtIns } from './exam-scripts.js'
export { scripts } from './exam-scripts.js'

let approved = {}
export function setRecordings(next) {
  approved = next || {}
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('inkstone-recordings'))
}
export function hasTake(id) {
  return builtIns.has(id) || !!approved[id]
}
export function coverage(question) {
  const lines = scripts.get(question) ?? []
  return { ready: lines.filter((line) => hasTake(line.id)).length, total: lines.length }
}

/** @returns {Promise<ArrayBuffer|null>} */
export async function recording(id) {
  const paths = []
  if (approved[id]) paths.push('/api/studio/approved/' + id + '/' + approved[id])
  if (builtIns.has(id)) paths.push(builtIns.get(id))
  for (const path of paths) {
    try {
      const response = await fetch(path, {
        credentials: 'same-origin',
        signal: AbortSignal.timeout(6500),
      })
      if (response.ok) return await response.arrayBuffer()
    } catch {
      /* A missing take can still use the bundled audio. */
    }
  }
  return null
}
