// The vocabulary list supplies a modest ranking preference for first-year readings.
import { headwords } from './lexicon.js'

/** @typedef {{hanzi:string,traditional:string,pinyin:string,english:string}} Entry */

const workerUrl = new URL('./vendor/cedict-worker.js', import.meta.url)
const pending = new Map()
let worker
let serial = 0

function openWorker() {
  const instance = new Worker(workerUrl, { type: 'module', name: 'Inkstone dictionary' })
  instance.onmessage = ({ data: { id, result, error } }) => {
    const job = pending.get(id)
    if (!job) return
    pending.delete(id)
    if (error) job.reject(new Error(error))
    else job.resolve(result)
  }
  instance.onmessageerror = instance.onerror = () => {
    if (instance !== worker) return
    worker = undefined
    instance.terminate()
    for (const job of pending.values()) job.reject(new Error('The dictionary could not load.'))
    pending.clear()
  }
  return instance
}

async function request(message) {
  // The same module also works directly in Node tests and browsers without Worker.
  if (typeof Worker === 'undefined') {
    const { run } = await import(workerUrl.href)
    return run({ ...message, preferred: headwords })
  }
  if (!worker) {
    worker = openWorker()
    message.preferred = headwords
  }
  return new Promise((resolve, reject) => {
    const id = ++serial
    pending.set(id, { resolve, reject })
    try {
      worker.postMessage({ ...message, id })
    } catch (error) {
      pending.delete(id)
      reject(error)
    }
  })
}

/**
 * Find Chinese words, pinyin readings and English glosses.
 * @param {string} query
 * @param {number} [limit]
 * @returns {Promise<Entry[]>}
 */
export async function lookup(query, limit = 20) {
  const text = String(query ?? '')
    .trim()
    .normalize('NFC')
  if (!text || !Number.isFinite(limit) || limit < 1) return []
  return request({ type: 'lookup', text, limit: Math.floor(limit) })
}

/**
 * Distinguish English glosses from exact pinyin readings in one dictionary scan.
 * @param {string} text
 * @returns {Promise<{en:Entry[], zh:Entry[], exactEnglish:boolean, preferEnglish:boolean}>}
 */
export async function lookupLatin(text) {
  if (!text.trim() || /\p{Script=Han}/u.test(text))
    return { en: [], zh: [], exactEnglish: false, preferEnglish: true }
  return request({ type: 'latin', text: text.trim().normalize('NFC'), limit: 12 })
}

/**
 * Preserve every character. Unrecognized spans have no dictionary entries.
 * @param {string} text
 * @returns {Promise<{text:string,entries:Entry[]}[]>}
 */
export async function segment(text) {
  if (!text) return []
  return request({ type: 'segment', text: String(text) })
}
