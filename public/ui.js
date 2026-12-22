import { sentenceFile } from './voices.js'
import { wordKey } from './levels.js'
import { icons } from './icons.js'
import { state, save, deck } from './study.js'
import { play, stopAudio } from './audio.js'
export const $ = (s) => document.querySelector(s)
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const zh = (s) => '<span class="zh" lang="zh-Hans">' + esc(s) + '</span>'
export const icon = (name, size = 20) =>
  `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[
    name
  ]
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')}</svg>`
export const glyph = (name, color = '') => `<span class="glyph ${color}">${icon(name, 24)}</span>`
export const btn = (action, label, cls = 'primary', attrs = '') =>
  `<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`
export const ib = (action, name, title, cls = '', attrs = '') =>
  btn(action, icon(name), 'icon ' + cls, `title="${esc(title)}" aria-label="${esc(title)}" ${attrs}`)
export const dialog = $('dialog')
const toastEl = $('.toast')
let toastTimer
export function toast(message) {
  clearTimeout(toastTimer)
  ;(dialog.open ? dialog : document.body).append(toastEl)
  toastEl.textContent = message
  toastTimer = setTimeout(() => (toastEl.textContent = ''), 2500)
}
document.addEventListener('storage-failed', () => toast('This browser could not save progress.'))
const handlers = {}
export function register(events) {
  Object.assign(handlers, events)
}
let actions = {},
  dispose
export function modal(title, content, events = {}, cleanup) {
  stopAudio()
  dispose?.()
  actions = events
  dispose = cleanup
  toastEl.textContent = ''
  dialog.innerHTML = `<div class="modal-head split"><span id="modalname">${esc(title)}</span>${ib('close', 'X', 'Close')}</div><div class="content">${content}</div>`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return
  const b = dialog.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    dialog.close()
})
dialog.addEventListener('close', () => {
  if (dialog.open) return
  stopAudio()
  dispose?.()
  dispose = null
  actions = {}
  toastEl.textContent = ''
  document.body.append(toastEl)
  dialog.replaceChildren()
  document.dispatchEvent(new Event('refresh'))
})
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]')
  if (!target || target.disabled) return
  const [key, ...args] = target.dataset.action.split(':')
  const fn = (dialog.contains(target) && actions[key]) || handlers[key]
  fn?.(args.join(':'), target)
})
export const sound = (h) =>
  btn(
    'hear:' + encodeURIComponent(h),
    icon('Volume2', 17),
    'say',
    'aria-label="Play pronunciation" title="Play pronunciation"',
  )
export const star = (h) =>
  ib(
    'star:' + encodeURIComponent(h),
    'Bookmark',
    state.saved.includes(h) ? 'Remove bookmark' : 'Bookmark word',
    'save',
    'aria-pressed="' + state.saved.includes(h) + '"',
  )
export function exampleAudio(text) {
  return sentenceFile(text)
    ? btn('hear:' + encodeURIComponent(text), icon('Volume2', 16) + 'Listen to sentence', 'text')
    : ''
}
export function wordHTML(w) {
  return `<div class="word">${star(wordKey(w))}<div class="word-main">
    <span class="big">${zh(w.hanzi)}</span>
    <div class="flex"><span class="py">${esc(w.pinyin)}</span>${sound(wordKey(w))}</div>
    <span class="meaning">${esc(w.english)}</span>
    </div>${w.example ? `<div class="example">${zh(w.example)}<p class="small">${esc(w.translation)}</p>${exampleAudio(w.example)}</div>` : ''}</div>`
}
let last = 0
register({
  close: () => dialog.close(),
  hear: async (id) => {
    const n = ++last
    if (!(await play(decodeURIComponent(id))) && n === last)
      toast('Audio unavailable. Check your device’s Mandarin voice.')
  },
  star: (id) => {
    const h = decodeURIComponent(id)
    const saved = state.saved.includes(h)
    state.saved = saved ? state.saved.filter((x) => x !== h) : [...state.saved, h]
    if (!dialog.querySelector('.flipcard') && !state.daily?.index) state.daily = null
    save()
    dialog.querySelectorAll('button.save').forEach((b) => {
      if (b.dataset.action === 'star:' + id) b.outerHTML = star(h)
    })
    if (!dialog.open) document.dispatchEvent(new Event('refresh'))
    toast(saved ? 'Bookmark removed' : 'Saved to Notebook')
  },
})
export const byWord = (id) => deck().find((w) => wordKey(w) === decodeURIComponent(id))
