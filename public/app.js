import { validMemory, moveWord } from './memory.js'
import { validTests } from './exams.js'
import { validClasses, courseOptions } from './classes.js'
import { validCollection } from './collection.js'
import { catalog as words, examples } from './glossary.js'
import { patterns, concepts } from './lessons.js'
import {
  day,
  state,
  save,
  deck,
  daily,
  validPreferences,
  preferences,
  search,
  shuffle,
  skills,
  activityTotals,
} from './study.js'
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
import { picker } from './flash.js'
import { chooseDictation, toneLab, modes } from './drills.js'
import {
  signOut,
  setOffline,
  offlineEnabled,
  offlineDescription,
  downloadLocalCopy,
} from './sync.js'
import { levels, wordKey } from './levels.js'
function lookup(value = '') {
  return `<label class="lookup">${icon('Search', 20)}<input autocomplete="off" aria-label="Search vocabulary" type="search" id="search" placeholder="Hanzi, pinyin or English" value="${esc(value)}"></label>`
}
function resultRows(q, tab) {
  const base =
    tab === 'Saved'
      ? deck().filter((w) => state.saved.includes(wordKey(w)))
      : tab === 'My words'
        ? state.extra
        : deck()
  return (
    search(base, q)
      .map(
        (w) => `<div class="result">
    ${btn('details:' + encodeURIComponent(wordKey(w)), zh(w.hanzi) + '<span class="grow"><span class="py">' + esc(w.pinyin) + '</span><small>' + esc(w.english) + '</small></span>', 'grow')}
    ${sound(wordKey(w))}${star(wordKey(w))}</div>`,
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
  const meta = words.find((item) => wordKey(item) === wordKey(w)) || w
  const origin = examples.get(wordKey(w))
  const source = origin
    ? '<a class="word-origin" data-action="close" href="#library/' +
      origin.id +
      '/line-' +
      (origin.line + 1) +
      '">' +
      icon('BookOpen', 16) +
      esc(origin.title) +
      ' · Line ' +
      (origin.line + 1) +
      icon('ChevronRight', 14) +
      '</a>'
    : ''
  const available = [...new Set([...w.hanzi, ...(meta.traditional || '')].filter(canWrite))]
  const info = [
    ['Part of speech', meta.pos],
    ['Traditional', meta.traditional],
    ['Usage', meta.usage],
  ]
    .filter(([, value]) => value)
    .map(
      ([label, value]) =>
        '<div class="split"><small>' + label + '</small><span>' + esc(value) + '</span></div>',
    )
    .join('')
  const related = words
    .filter((item) => item.hanzi !== w.hanzi && [...w.hanzi].some((c) => item.hanzi.includes(c)))
    .slice(0, 4)
  const note = w.note ? '<p class="help left">' + esc(w.note) + '</p>' : ''
  modal(
    w.topic + (levels[wordKey(w)] ? ' · HSK ' + levels[wordKey(w)] : ''),
    wordHTML(w) +
      source +
      (info ? '<div class="info-rows">' + info + '</div>' : '') +
      note +
      (related.length
        ? '<div class="center"><small>Related</small>' +
          related
            .map((v) => btn('details:' + encodeURIComponent(wordKey(v)), zh(v.hanzi), 'pill'))
            .join('') +
          '</div>'
        : '') +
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
    {
      char: (c) =>
        start(
          [['Writing', c, { ...w, hanzi: w.hanzi.includes(c) ? w.hanzi : meta.traditional }]],
          'Hanzi writing',
        ),
    },
  )
}
function edit(id) {
  const w = id ? byWord(id) : {}
  const personal = state.extra.includes(w)
  const original = words.some((item) => wordKey(item) === wordKey(w))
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
    <label>Course<select name="course"><option value="">General</option>${courseOptions(state).map((code) => '<option ' + (w.course === code ? 'selected' : '') + '>' + esc(code) + '</option>').join('')}</select></label>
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
              if (!original) moveWord(state, w.hanzi, null)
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
    if (original) {
      const meta = words.find((item) => wordKey(item) === wordKey(w))
      if (meta.entryKey) next.entryKey = meta.entryKey
      next.pos = meta.pos
      next.traditional = meta.traditional
      next.usage = meta.usage
      next.examplePy = next.example === meta.example ? meta.examplePy : undefined
    }
    if (deck().some((x) => x !== w && wordKey(x) === wordKey(next)))
      return toast('This word is already in your notebook.')
    next.topic =
      [next.course, next.week ? 'Week ' + next.week : ''].filter(Boolean).join(' · ') ||
      'Class notes'
    if (personal) {
      if (w.hanzi !== next.hanzi) {
        moveWord(state, wordKey(w), wordKey(next))
      }
      Object.assign(w, next)
    } else state.extra.unshift(next)
    if (!personal && !state.saved.includes(wordKey(next))) state.saved.push(wordKey(next))
    if (state.daily?.index === 0) state.daily = null
    document.dispatchEvent(new Event('personal-words'))
    save()
    dialog.close()
    location.hash = 'notebook'
  }
}
function activity() {
  const size = new Blob([JSON.stringify(state)]).size
  const usage = Math.min(100, Math.ceil((size / (4 * 1024 * 1024)) * 100))
  const today = state.log.filter((r) => r.date === day())
  const scores = skills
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
    'Settings',
    `<div class="summary"><div><strong>${today.length}</strong><small>Attempts today</small></div><div><strong>${Object.keys(activityTotals()).length}</strong><small>Study days</small></div><div><strong>${reviewSet().length}</strong><small>To revisit</small></div></div>
    <a class="secondary" href="#today/plan">Study plan</a>
    <section class="left stack offline-settings">
      <h3>Offline study</h3>
      <p class="small">The first download includes about 37 MB of lessons, books, audio and dictionary data, plus any released Studio takes. Use a private device. Anyone using this browser profile can open the saved notebook offline.</p>
      ${btn('offline', offlineEnabled() ? 'Remove offline copy' : icon('Download', 16) + ' Download for offline use', 'secondary', 'id="offline"')}
      <small id="offline-note" role="status">${offlineEnabled() ? esc(offlineDescription()) : ''}</small>
    </section>
    <details class="left"><summary>First tries today</summary><div class="stack">${scores}</div></details>
    ${swaps.length ? '<p class="help">Last tone mix-up · You heard tone ' + esc(swaps.at(-1).id.slice(-1)) + ' and picked tone ' + esc(swaps.at(-1).answer) + '.</p>' : ''}
    <p class="small">Notebook · ${(size / 1048576).toFixed(2)} of 4 MiB used. ${usage >= 85 ? 'Back up your changes before adding more material.' : 'Progress syncs across signed-in devices.'}</p>
    <div class="control">${btn('backup', icon('Download', 16) + 'Export data', 'secondary')}${btn('restore', icon('Upload', 16) + 'Import data', 'secondary')}</div><input type="file" accept=".json" id="file" hidden>
    ${location.protocol.startsWith('http') ? btn('logout', icon('LogOut', 16) + 'Sign out', 'text') : ''}`,
  )
  $('#file').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      if (file.size > 4 * 1024 * 1024) throw Error()
      const obj = JSON.parse(await file.text())
      if (
        obj.format !== 'inkstone.v1' ||
        (obj.preferences != null && !validPreferences(obj.preferences)) ||
        !validCollection(obj) ||
        !validTests(obj.tests) ||
        !Array.isArray(obj.saved) ||
        !obj.saved.every((h) => typeof h === 'string') ||
        !Array.isArray(obj.extra) ||
        !obj.extra.every(
          (w) =>
            /^\p{Script=Han}{1,12}$/u.test(w.hanzi) &&
            typeof w.hanzi === 'string' &&
            (w.entryKey == null ||
              (words.some((row) => row.entryKey === w.entryKey) &&
                w.hanzi === w.entryKey.split('~')[0])) &&
            ['traditional', 'usage', 'pos', 'examplePy'].every(
              (k) => w[k] == null || typeof w[k] === 'string',
            ) &&
            ['pinyin', 'english', 'example', 'translation', 'note', 'topic'].every(
              (k) => typeof w[k] === 'string',
            ),
        ) ||
        !Array.isArray(obj.log) ||
        !validMemory(obj, skills) ||
        !obj.log.every(
          (r) =>
            r &&
            typeof r.date === 'string' &&
            typeof r.right === 'boolean' &&
            skills.includes(r.kind) &&
            (typeof r.id === 'string' || Number.isInteger(r.id)),
        ) ||
        !obj.reviews ||
        typeof obj.reviews !== 'object' ||
        !Object.values(obj.reviews).every(
          (x) =>
            Number.isInteger(x.level) && x.level >= 0 && x.level <= 6 && Number.isFinite(x.due),
        )
      )
        throw Error()
      if (
        obj.decks != null &&
        (typeof obj.decks !== 'object' ||
          Array.isArray(obj.decks) ||
          !Object.entries(obj.decks).every(
            ([k, items]) =>
              !(k in Object.prototype) &&
              Array.isArray(items) &&
              items.every((h) => typeof h === 'string'),
          ))
      )
        throw Error()
      if (
        obj.totals != null &&
        (typeof obj.totals !== 'object' ||
          Array.isArray(obj.totals) ||
          !Object.entries(obj.totals).every(
            ([key, row]) =>
              /^\d{4}-\d\d-\d\d$/.test(key) &&
              [row.attempts, row.seconds, row.right].every(
                (n) => Number.isSafeInteger(n) && n >= 0,
              ),
          ))
      )
        throw Error()
      if (
        !obj.log.every(
          (r) =>
            /^\d{4}-\d\d-\d\d$/.test(r.date) &&
            (r.seconds == null || Number.isFinite(r.seconds)) &&
            (r.kind !== 'Dictation' || Object.hasOwn(modes, r.answer)),
        )
      )
        throw Error()
      const all = [...words, ...obj.extra].map(wordKey)
      if (
        !validClasses(obj, new Set(all)) ||
        new Set(obj.extra.map(wordKey)).size !== obj.extra.length ||
        obj.saved.some((h) => !all.includes(h))
      )
        throw Error()
      if (
        obj.extra.some((w) =>
          ['week', 'course'].some((k) => w[k] != null && typeof w[k] !== 'string'),
        )
      )
        throw Error()
      if (obj.log.some((r) => r.kind === 'Tones' && typeof r.id !== 'string')) throw Error()
      modal(
        'Import backup?',
        `<p>This replaces your classes, study plan, notebook, practice tests and history with ${obj.extra.length} personal words and ${obj.log.length} attempts. Your daily session will restart.</p>
      <div class="control">${btn('close', 'Cancel', 'secondary')}${btn('confirm', 'Replace data')}</div>`,
        {
          confirm: () => {
            for (const key of ['extra', 'reviews', 'saved', 'log']) state[key] = obj[key]
            state.issues = obj.issues
            state.decks = obj.decks || {}
            state.shelf = obj.shelf || {}
            state.readingDays = obj.readingDays || {}
            state.clips = obj.clips || []
            state.classFolders = obj.classFolders
            state.classExams = obj.classExams
            state.preferences = obj.preferences || undefined
            state.tests = obj.tests || undefined
            state.totals = obj.totals || undefined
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
    `<div class="stack left about"><h2>Inkstone 2.13</h2>
    <p>Practice tests follow the <a href="https://www.chinesetest.cn/hsk" target="_blank" rel="noreferrer">HSK 3.0 sample format</a>. Inkstone supplies its own questions, illustrations and practice scores. Exam playback uses full recordings when available and word clips for remaining lines. Listening sets use complete spoken lines.</p>
    <p>Dictionary entries from <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict" target="_blank" rel="noreferrer">CC-CEDICT contributors via MDBG</a> · <a href="/vendor/cedict-NOTICE.txt" target="_blank" rel="noreferrer">CC BY-SA 4.0 and credits</a>.</p>
    <p>Independent Mandarin study. The Library includes original readings and licensed editions. Open a book’s credits for its source and terms. HSK tags use the <a href="https://www.chinesetest.cn/hsk" target="_blank" rel="noreferrer">HSK 3.0 syllabus</a> with the complete Level 1 and Level 2 lists. The legacy list uses HSK 2.0.</p>
    <p>Each flashcard direction uses <a href="/vendor/fsrs.LICENSE.txt" target="_blank" rel="noreferrer">FSRS</a> to schedule practice from your ratings. Recall percentages are estimates. Again schedules a ten-minute retry. Find unresolved items in the Mistake Notebook. For personal words, pronunciation depends on a Mandarin voice installed on your device.</p>
    <p>Pronunciation recordings from <a href="https://github.com/hugolpz/audio-cmn/" target="_blank" rel="noreferrer">Audio-CMN</a> (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez. The 你好 recording is by <a href="https://commons.wikimedia.org/wiki/File:Zh_n%C7%90_h%C7%8Eo.ogg" target="_blank" rel="noreferrer">Sjors Provoost</a> (CC BY-SA 3.0).</p>
    <p>Listening sets include AISHELL-3 speakers, Wen-Hua Teng’s Chinese Dialogues and stories narrated by Zhuo Sun. <a href="/VOICES.md" target="_blank" rel="noreferrer">Recording credits and licenses</a></p>
    <p><a href="/AUDIO.md" target="_blank" rel="noreferrer">Course audio credits</a> · <a href="/PRONUNCIATION.md" target="_blank" rel="noreferrer">Library vocabulary audio</a></p><p>Reading sources · <a href="/BOOKS.md" target="_blank" rel="noreferrer">Storybooks Canada</a> · <a href="/DAILY.md" target="_blank" rel="noreferrer">LIDA Stories</a> · <a href="/CULTURE.md" target="_blank" rel="noreferrer">Chinese culture</a></p><p>Handwriting uses <a href="https://hanziwriter.org/" target="_blank" rel="noreferrer">Hanzi Writer</a> with Make Me a Hanzi stroke data. Icons by Lucide. Type set in Newsreader and DM Sans.</p></div>`,
  )
}
export function cards(list) {
  if (!list.length) return toast('Add a word to practice first.')
  picker(start, list)
}
register({
  daily: () => {
    const s = daily()
    if (s.index === s.plan.length)
      return toast('Daily study complete. Choose a skill to keep practicing.')
    start(s.plan, 'Daily study', s)
  },
  cards: () => picker(start),
  tones: () => toneLab(start),
  dictation: () => chooseDictation(start),
  confusing: () => {
    location.hash = 'practice/pairs'
  },
  offline: async () => {
    const b = $('#offline'),
      msg = $('#offline-note'),
      enabled = !offlineEnabled()
    b.disabled = true
    msg.textContent = enabled
      ? 'Downloading audio and lessons. Keep this window open.'
      : 'Removing offline data…'
    try {
      await setOffline(enabled, (pct) => {
        msg.textContent = 'Downloading study materials · ' + Math.round(pct) + '%'
      })
      b.textContent = offlineEnabled() ? 'Remove offline copy' : 'Download for offline use'
      msg.textContent = offlineEnabled() ? offlineDescription() : 'Offline copy removed.'
    } catch (error) {
      msg.textContent = error.message
    } finally {
      b.disabled = false
    }
  },
  write: () => writing(),
  write2: () => writing(undefined, 2),
  char: (c) => writing(c),
  sentence: (code) =>
    start(
      shuffle(
        patterns
          .map((p, i) => [p.course, i])
          .filter(([name]) =>
            code === '2'
              ? name === 'HSK 2'
              : code
                ? name === 'SIN ' + code
                : (name === 'HSK 2') === (preferences().level === 2),
          ),
      )
        .slice(0, 5)
        .map(([, id]) => ['Sentences', id]),
      'Sentence builder',
    ),
  topic: (t) => {
    location.hash = 'courses/topic/' + encodeURIComponent(t)
  },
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
  mistakes: () => {
    location.hash = 'practice/mistakes'
  },
  savedRound: () => cards(deck().filter((w) => state.saved.includes(wordKey(w)))),
  search: find,
  details,
  activity,
  about,
  add: () => edit(),
  edit,
  guide: showGuide,
  backup: () => downloadLocalCopy(),
  restore: () => $('#file').click(),
  logout: async () => {
    try {
      await signOut()
    } catch (error) {
      toast(error.message)
    }
  },
})
