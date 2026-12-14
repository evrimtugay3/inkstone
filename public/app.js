import { words, patterns, concepts } from './lessons.js'
import { day, state, save, deck, daily, search, shuffle, dueWords } from './study.js'
import {
  $,
  btn,
  esc,
  zh,
  icon,
  dialog,
  modal,
  register,
  star,
  sound,
  toast,
  wordHTML,
  byWord,
} from './ui.js'
import { canWrite } from './ink.js'
import { start, writing, reviewSet } from './sessions.js'

import { showGuide } from './guide.js'
import { flush } from './sync.js'
import { levels } from './levels.js'
function lookup(value = '') {
  return `<label class="lookup">${icon('Search', 20)}<input autocomplete="off" aria-label="Search vocabulary" type="search" id="search" placeholder="Hanzi, pinyin or English" value="${esc(value)}"></label>`
}
function resultRows(q, tab) {
  const base =
    tab === 'Saved'
      ? deck().filter((w) => state.saved.includes(w.hanzi))
      : tab === 'My words'
        ? state.extra
        : deck()
  return (
    search(base, q)
      .map(
        (w) => `<div class="result">
    ${btn('details:' + encodeURIComponent(w.hanzi), zh(w.hanzi) + '<span class="grow"><span class="py">' + esc(w.pinyin) + '</span><small>' + esc(w.english) + '</small></span>', 'grow')}
    ${sound(w.hanzi)}${star(w.hanzi)}</div>`,
      )
      .join('') ||
    `<p class="help">${!base.length ? (tab === 'Saved' ? 'Bookmark a word to see it here.' : 'Add a word from class to get started.') : 'No matches. Try another word or add your own.'}</p>`
  )
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'search' && dialog.open && dialog.querySelector('#matches'))
    dialog.querySelector('#matches').innerHTML = resultRows(e.target.value)
})
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !dialog.open && !e.target.matches('input,textarea')) {
    e.preventDefault()
    find()
  }
})
function find() {
  modal(
    'Search vocabulary',
    lookup() +
      '<div id="matches" class="scroll-rows">' +
      resultRows('') +
      '</div>' +
      btn('add', icon('Plus', 18) + 'Add word', 'secondary'),
  )
  dialog.querySelector('input').focus()
}
function details(id) {
  const w = byWord(id)
  if (!w) return
  const available = [...w.hanzi].filter(canWrite)
  const note = w.note ? '<p class="help left">' + esc(w.note) + '</p>' : ''
  modal(
    w.topic + (levels[w.hanzi] ? ' · HSK ' + levels[w.hanzi] : ''),
    wordHTML(w) +
      note +
      (available.length
        ? '<div class="stack"><small>Choose a character to practice writing</small><div class="center">' +
          available.map((c) => btn('char:' + c, zh(c), 'chip')).join('') +
          '</div></div>'
        : '') +
      btn(
        'edit:' + id,
        icon('Pencil', 16) + (state.extra.includes(w) ? 'Edit word' : 'Add class notes'),
        'secondary',
      ),
  )
}
function edit(id) {
  const w = id ? byWord(id) : {}
  const personal = state.extra.includes(w)
  const original = words.some((item) => item.hanzi === w.hanzi)
  const field = (label, k, req = false, len = 100) =>
    `<label>${label}<input name="${k}" maxlength="${len}" value="${esc(w[k])}" ${req ? 'required' : ''}></label>`
  modal(
    personal ? 'Edit word' : original ? 'Add class notes' : 'Add a word',
    `<form class="entry stack" novalidate>
    ${original ? '<label>Hanzi<input name="hanzi" value="' + esc(w.hanzi) + '" readonly></label>' : field('Hanzi', 'hanzi', true, 12)}
    ${field('Pinyin', 'pinyin', true, 60)}
    ${field('English meaning', 'english', true)}
    ${field('Example sentence', 'example', false, 160)}
    ${field('English translation', 'translation', false, 160)}
    <div class="grid">
    <label>Course<select name="course"><option value="">General</option>${['SIN 107', 'SIN 113', 'SIN 115', 'SIN 121', 'SIN 123'].map((code) => '<option ' + (w.course === code ? 'selected' : '') + '>' + code + '</option>').join('')}</select></label>
    <label>Week<input type="number" min="1" max="52" name="week" placeholder="Optional" value="${esc(w.week)}"></label></div>
    <label>Class notes<textarea name="note" rows="2" maxlength="800">${esc(w.note)}</textarea></label>
    <div class="control">${personal ? btn('remove', original ? 'Reset word' : 'Delete', 'secondary', 'type="button"') : ''}<button type="submit" class="primary">Save word</button></div></form>`,
    {
      remove: () =>
        modal(
          original ? 'Reset word?' : 'Delete word?',
          `<p>${original ? 'Restore the original entry and remove your notes for ' + esc(w.hanzi) : 'Remove ' + esc(w.hanzi) + ' and its study history'}?</p><div class="control">${btn('cancel', 'Cancel', 'secondary')}${btn('confirm', original ? 'Reset' : 'Delete')}</div>`,
          {
            cancel: () => edit(id),
            confirm: () => {
              state.extra.splice(state.extra.indexOf(w), 1)
              if (!original) forget(w.hanzi)
              save()
              dialog.close()
            },
          },
        ),
    },
  )
  dialog.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    const next = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()]))
    if (!/^\p{Script=Han}+$/u.test(next.hanzi) || !next.english || !next.pinyin)
      return toast('Enter Chinese characters, pinyin and an English meaning.')
    if (next.week && !/^([1-9]|[1-4][0-9]|5[0-2])$/.test(next.week))
      return toast('Enter a week from 1 to 52.')
    if (deck().some((x) => x !== w && x.hanzi === next.hanzi))
      return toast('This word is already in your notebook.')
    next.topic =
      [next.course, next.week ? 'Week ' + next.week : ''].filter(Boolean).join(' · ') || 'Class notes'
    if (personal) {
      if (w.hanzi !== next.hanzi) {
        const keep = state.saved.includes(w.hanzi)
        forget(w.hanzi)
        if (keep) state.saved.push(next.hanzi)
      }
      Object.assign(w, next)
    } else state.extra.unshift(next)
    if (!personal && !state.saved.includes(next.hanzi)) state.saved.push(next.hanzi)
    if (state.daily?.index === 0) state.daily = null
    document.dispatchEvent(new Event('personal-words'))
    save()
    dialog.close()
    location.hash = 'notebook'
  }
}
function forget(h) {
  state.saved = state.saved.filter((t) => t !== h)
  delete state.reviews['Words|' + h]
  state.log = state.log.filter((r) => r.kind !== 'Words' || r.id !== h)
  if (state.daily?.plan.some(([k, id]) => k === 'Words' && id === h)) state.daily = null
}
function activity() {
  const today = state.log.filter((r) => r.date === day())
  const scores = ['Words', 'Tones', 'Sentences', 'Writing']
    .map((k) => {
      const attempts = today.filter((a) => a.kind === k)
      return (
        '<div class="split"><span>' +
        k +
        '</span><p>' +
        (attempts.length ? attempts.filter((r) => r.right).length + ' / ' + attempts.length : '—') +
        '</p></div>'
      )
    })
    .join('')
  const swaps = today.filter((r) => r.kind === 'Tones' && r.answer && !r.right)
  modal(
    'Study activity',
    `<div class="summary"><div><strong>${today.length}</strong><small>Attempts today</small></div><div><strong>${new Set(state.log.map((r) => r.date)).size}</strong><small>Study days</small></div><div><strong>${reviewSet().length}</strong><small>To revisit</small></div></div>
    <div class="stack left"><h3>First tries today</h3>${scores}</div>
    ${swaps.length ? '<p class="help">Last tone mix-up · You heard tone ' + esc(swaps.at(-1).id.slice(-1)) + ' and picked tone ' + esc(swaps.at(-1).answer) + '.</p>' : ''}
    <p class="small">Your notebook and progress sync across signed-in devices. Keep your access key private.</p>
    <div class="control">${btn('backup', icon('Download', 16) + 'Export data', 'secondary')}${btn('restore', icon('Upload', 16) + 'Import data', 'secondary')}</div><input type="file" accept=".json" id="file" hidden>
    ${location.protocol.startsWith('http') ? btn('logout', icon('LogOut', 16) + 'Sign out', 'text') : ''}`,
  )
  $('#file').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      if (file.size > 4000000) throw Error()
      const obj = JSON.parse(await file.text())
      if (
        obj.format !== 'inkstone.v1' ||
        !Array.isArray(obj.saved) ||
        !obj.saved.every((h) => typeof h === 'string') ||
        !Array.isArray(obj.extra) ||
        !obj.extra.every(
          (w) =>
            /^\p{Script=Han}{1,12}$/u.test(w.hanzi) &&
            typeof w.hanzi === 'string' &&
            ['pinyin', 'english', 'example', 'translation', 'note', 'topic'].every(
              (k) => typeof w[k] === 'string',
            ),
        ) ||
        !Array.isArray(obj.log) ||
        !obj.log.every(
          (r) =>
            r &&
            typeof r.date === 'string' &&
            typeof r.right === 'boolean' &&
            ['Words', 'Tones', 'Writing', 'Sentences'].includes(r.kind) &&
            (typeof r.id === 'string' || Number.isInteger(r.id)),
        ) ||
        !obj.reviews ||
        typeof obj.reviews !== 'object' ||
        !Object.values(obj.reviews).every(
          (x) => Number.isInteger(x.level) && x.level >= 0 && x.level <= 6 && Number.isFinite(x.due),
        )
      )
        throw Error()
      const all = [...words, ...obj.extra].map((w) => w.hanzi)
      if (
        new Set(obj.extra.map((w) => w.hanzi)).size !== obj.extra.length ||
        obj.saved.some((h) => !all.includes(h))
      )
        throw Error()
      if (
        obj.extra.some((w) => ['week', 'course'].some((k) => w[k] != null && typeof w[k] !== 'string'))
      )
        throw Error()
      if (obj.log.some((r) => r.kind === 'Tones' && typeof r.id !== 'string')) throw Error()
      modal(
        'Import backup?',
        `<p>This replaces your current notebook and practice history with ${obj.extra.length} personal words and ${obj.log.length} attempts. Your daily session will restart.</p>
      <div class="control">${btn('close', 'Cancel', 'secondary')}${btn('confirm', 'Replace data')}</div>`,
        {
          confirm: () => {
            for (const key of ['extra', 'reviews', 'saved', 'log']) state[key] = obj[key]
            state.daily = null
            save()
            dialog.close()
          },
        },
      )
    } catch {
      toast('Please choose an Inkstone backup file.')
    }
  }
}
function about() {
  modal(
    'About Inkstone',
    `<div class="stack left about"><h2>Inkstone</h2>
    <p>An independent first-semester Mandarin notebook. Course guides are original exercises. HSK tags use the <a href="https://www.chinesetest.cn/hsk" target="_blank" rel="noreferrer">HSK 3.0 syllabus</a> and cover a starter selection.</p>
    <p>Words are scheduled for review after 1, 3, 7, 14, 30 and 60 days. Missed words return in 10 minutes. Use Try again for immediate practice. For personal words, pronunciation depends on a Mandarin voice installed on your device.</p>
    <p>Pronunciation recordings from <a href="https://github.com/hugolpz/audio-cmn/" target="_blank" rel="noreferrer">Audio-CMN</a> (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez. The 你好 recording is by <a href="https://commons.wikimedia.org/wiki/File:Zh_n%C7%90_h%C7%8Eo.ogg" target="_blank" rel="noreferrer">Sjors Provoost</a> (CC BY-SA 3.0).</p>
    <p>Handwriting uses <a href="https://hanziwriter.org/" target="_blank" rel="noreferrer">Hanzi Writer</a> with Make Me a Hanzi stroke data. Icons by Lucide. Type set in Newsreader and DM Sans.</p></div>`,
  )
}
export function cards(list) {
  if (!list.length) return toast('Add a word to practice first.')
  const due = dueWords(list)
  start(
    (due.length ? due : shuffle(list)).slice(0, 10).map((w) => ['Words', w.hanzi]),
    'Flashcards',
  )
}
register({
  daily: () => {
    const s = daily()
    if (s.index === s.plan.length)
      return toast('Daily study complete. Choose a skill to keep practicing.')
    start(s.plan, 'Daily study', s)
  },
  cards: () => cards(deck()),
  tones: () =>
    start(
      shuffle(
        shuffle(['ma', 'ba', 'yi', 'shi', 'wen', 'xue', 'shui', 'shu', 'li', 'hao'])
          .slice(0, 8)
          .map((s, i) => ['Tones', s + ((i % 4) + 1)]),
      ),
      'Tone trainer',
    ),
  write: () => writing(),
  char: (c) => writing(c),
  sentence: (code) =>
    start(
      shuffle(patterns.map((p, i) => [p.course, i]).filter(([name]) => !code || name === 'SIN ' + code))
        .slice(0, 5)
        .map(([, id]) => ['Sentences', id]),
      'Sentence builder',
    ),
  topic: (t) => cards(words.filter((w) => w.topic === t)),
  concepts: () =>
    modal(
      'Introduction to Sinology',
      '<div class="stack left">' +
        concepts
          .map(
            (c) =>
              '<article class="sheet">' +
              zh(c.hanzi) +
              ' · ' +
              c.pinyin +
              '<h3>' +
              c.english +
              '</h3><p>' +
              c.note +
              '</p></article>',
          )
          .join('') +
        '</div>',
    ),
  mistakes: () => start(reviewSet().slice(0, 12), 'Try again'),
  savedRound: () => cards(deck().filter((w) => state.saved.includes(w.hanzi))),
  search: find,
  details,
  activity,
  about,
  add: () => edit(),
  edit,
  guide: showGuide,
  backup: () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify({ ...state, format: 'inkstone.v1' })], { type: 'application/json' }),
    )
    link.download = 'inkstone-' + day() + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  },
  restore: () => $('#file').click(),
  logout: async () => {
    try {
      if (!(await flush())) return toast('Finish syncing your changes before signing out.')
      const r = await fetch('/api/logout', { method: 'POST' })
      if (!r.ok && r.status !== 401) throw Error()
      location.replace('/')
    } catch {
      toast('Unable to sign out. Please try again.')
    }
  },
})
