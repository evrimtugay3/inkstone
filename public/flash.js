import { examples } from './glossary.js'
import {
  cardSchedule,
  deck,
  state,
  shuffle,
  planWords,
  dueCards,
  directionLabels,
  reviewFor,
  retrievability,
  remainingNew,
  preferences,
  save,
} from './study.js'
import { levels, legacy, wordKey, isSense } from './levels.js'
import { isCourseHomograph } from './course-words.js'
import { translatePhrase } from './phrases.js'
import { hasRecording, play } from './audio.js'
import { exampleAudio, btn, modal, esc, star, zh, sound, icon, dialog, toast, $ } from './ui.js'

const directions = { ...directionLabels, mixed: 'Mixed directions' }
const grades = ['Again', 'Hard', 'Good', 'Easy']
const guided = ['Due now', 'At risk', 'Difficult words']
const ordered = new Set([...guided, 'Daily mix', 'Recently studied'])

// A mixed review can include two directions of the same word. Ordinary
// vocabulary decks still represent each word once, in an eligible direction.
export function flashDecks(direction, selected) {
  const now = Date.now()
  const all = deck()
  const modes = direction === 'mixed' ? Object.keys(directionLabels) : [direction]
  const rows = []
  const byWord = new Map()
  const recent = new Map()
  for (const entry of state.log) {
    if (entry.kind === 'Words') recent.set((entry.direction || 'read') + '|' + entry.id, entry)
  }
  for (const word of all) {
    const id = wordKey(word)
    const variants = []
    for (const mode of modes) {
      if (mode === 'listen' && !hasRecording(id)) continue
      const review = reviewFor(id, mode)
      const prior = recent.get(mode + '|' + id)
      const grade = review?.history?.at(-1)?.grade || prior?.answer
      const recall = review ? retrievability(review, now) : null
      const row = {
        id,
        direction: mode,
        review,
        last: review?.last || (prior ? Date.parse(prior.date) : 0),
        recall: recall ?? 1,
        difficult:
          !!review &&
          (review.level === 0 || grade === 'Hard' || grade === 'Again' || review.difficulty >= 7),
      }
      variants.push(row)
      rows.push(row)
    }
    if (variants.length) {
      const urgent = variants
        .filter((r) => r.review?.due <= now)
        .sort((a, b) => a.review.due - b.review.due)
      const fresh = variants.filter((r) => !r.review)
      const options = fresh.length ? fresh : variants
      byWord.set(id, urgent[0] || options[Math.floor(Math.random() * options.length)])
    }
  }
  const pick = (list) => list.map((w) => byWord.get(wordKey(w))).filter(Boolean)
  const due = rows.filter((r) => r.review?.due <= now).sort((a, b) => a.review.due - b.review.due)
  const scheduled = dueCards().filter(
    (r) =>
      modes.includes(r.direction) &&
      byWord.has(r.id) &&
      (r.direction !== 'listen' || hasRecording(r.id)),
  )
  const saved = new Set(state.saved)
  const fresh = (r) => !state.reviews['Words|' + r.id]
  const newCards = pick(planWords())
    .filter(fresh)
    .sort((a, b) => Number(saved.has(b.id)) - Number(saved.has(a.id)))
    .slice(0, remainingNew())
  return {
    ...(selected ? { 'Your selection': pick(selected) } : {}),
    'Daily mix': [...scheduled, ...newCards],
    'Due now': due,
    'At risk': due.filter((r) => r.recall < 0.9).sort((a, b) => a.recall - b.recall),
    'Difficult words': rows
      .filter((r) => r.difficult)
      .sort((a, b) => a.recall - b.recall || b.last - a.last),
    'Recently studied': rows
      .filter((r) => r.review && r.last)
      .sort((a, b) => b.last - a.last)
      .slice(0, 30),
    'New words': [...byWord.values()].filter(fresh),
    'HSK 1 · 3.0': pick(all.filter((w) => levels[wordKey(w)] === 1)),
    'HSK 2 · 3.0': pick(all.filter((w) => levels[wordKey(w)] === 2)),
    'HSK 1 · 2.0': pick(all.filter((w) => legacy.includes(wordKey(w)))),
    'Library vocabulary': pick(all.filter((w) => examples.has(wordKey(w)))),
    'Saved words': pick(all.filter((w) => saved.has(wordKey(w)))),
    'My words': pick(state.extra),
    ...Object.fromEntries(
      Object.entries(state.decks || {}).map(([title, items]) => [
        'Deck · ' + title,
        items.map((id) => byWord.get(id)).filter(Boolean),
      ]),
    ),
    'All words': [...byWord.values()],
  }
}

export function picker(start, selected, preset = {}) {
  let direction =
    preset.direction ||
    (!selected && dueCards().some((r) => r.direction !== 'read') ? 'mixed' : 'read')
  let name = preset.name || (selected ? 'Your selection' : 'Daily mix')
  let decks = flashDecks(direction, selected)
  const settings = () => {
    const count = Number($('#length').value)
    const pool = decks[name]
    const size = Math.min(count, pool.length)
    const due = pool.slice(0, size).filter((r) => r.due != null).length
    $('#launch').disabled = !size
    $('#drop-deck').hidden = !name.startsWith('Deck · ')
    const descriptions = {
      'Daily mix':
        due + ' due · ' + (size - due) + ' new · New word limit ' + (preferences().newLimit ?? 10),
      'Due now': 'Oldest due first, across all levels.',
      'At risk': 'Due cards with estimated recall below 90%.',
      'Difficult words': 'High difficulty or last rated Hard or Again.',
      'Recently studied': 'Your latest reviews, most recent first.',
    }
    let help = descriptions[name] || 'Shuffled for this session.'
    if (!size) {
      help =
        name === 'Daily mix' && !remainingNew()
          ? 'No reviews due in this direction. Choose a deck to study beyond your daily limit.'
          : 'No matching cards. Choose another deck or direction.'
    }
    $('#pool').textContent =
      (size && name !== 'Daily mix' ? size + (size === 1 ? ' card · ' : ' cards · ') : '') + help
    const empty = !guided.some((key) => decks[key].length) && !decks['Recently studied'].length
    $('.flash-shortcuts').hidden = empty
    $('.flash-intro').hidden = !empty
    dialog.querySelectorAll('.flash-shortcut').forEach((el, i) => {
      const label = guided[i]
      el.setAttribute('aria-pressed', String(name === label))
      el.querySelector('strong').textContent = String(decks[label].length)
      el.disabled = !decks[label].length
    })
  }
  function updateOptions() {
    const menu = $('#set')
    menu.replaceChildren(
      ...Object.entries(decks).map(([key, items]) => {
        const option = new Option(key + ' (' + items.length + ')', key)
        option.disabled = !items.length && key !== name && !key.startsWith('Deck · ')
        return option
      }),
    )
    menu.value = name
    settings()
  }
  const shortcut = (index) => {
    name = guided[index]
    $('#set').value = name
    settings()
  }
  modal(
    'Flashcards',
    `<div class="left stack entry flash-picker">
    <label>Direction<select id="direction">${Object.entries(directions)
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '"' +
          (direction === k ? ' selected' : '') +
          '>' +
          v +
          '</option>',
      )
      .join('')}</select></label>
    <div class="flash-intro" hidden>${icon('Repeat2', 19)}<span>Each direction has its own review schedule. Rate a card to start tracking recall.</span></div>
    <div class="flash-shortcuts">${guided.map((title, i) => btn('focusdeck:' + i, '<strong>0</strong>' + (i === 2 ? 'Difficult' : title), 'flash-shortcut')).join('')}</div>
    <label>Deck<select id="set"></select></label>
    <label>Session length<select id="length">${[5, 10, 20, 30, 50, 5000].map((n) => '<option ' + (n === 10 ? 'selected' : '') + ' value="' + n + '">' + (n === 5000 ? 'Full deck' : n + ' cards') + '</option>').join('')}</select></label>
    <small id="pool" aria-live="polite"></small></div>
    ${btn('launch', 'Start flashcards ' + icon('ArrowRight', 17), 'primary', 'id="launch"')}
    ${btn('drop', 'Delete this deck', 'text', 'id="drop-deck" hidden')}`,
    {
      focusdeck: shortcut,
      launch: () => {
        const preserveOrder = ordered.has(name) || (preset.examSession && name === 'Your selection')
        const entries = preserveOrder ? decks[name] : shuffle(decks[name])
        start(
          entries.slice(0, Number($('#length').value)).map((r) => ['Words', r.id, r.direction]),
          'Flashcards',
        )
      },
      drop: () => {
        if (!confirm('Delete this deck? Your words and study history will stay available.')) return
        delete state.decks[name.slice(7)]
        save()
        picker(start, selected)
      },
    },
  )
  $('#length').onchange = settings
  $('#set').onchange = () => {
    name = $('#set').value
    settings()
  }
  $('#direction').onchange = () => {
    direction = $('#direction').value
    decks = flashDecks(direction, selected)
    updateOptions()
  }
  if (preset.examSession && selected?.length <= 30) $('#length').value = '5000'
  updateOptions()
}
export function createDeck(list) {
  modal(
    'New deck',
    `<form class="stack entry left"><label>Deck name<input maxlength="48" required autocomplete="off" placeholder="e.g. Week 3"></label><p>${list.length} words selected. If the deck already exists, these words will be added.</p><button type="submit" class="primary">Save deck</button></form>`,
  )
  const form = dialog.querySelector('form')
  form.querySelector('input').focus()
  form.onsubmit = (e) => {
    e.preventDefault()
    const name = form.querySelector('input').value.trim()
    if (!name || name in Object.prototype) return toast('Choose another deck name.')
    state.decks ??= {}
    state.decks[name] = [...new Set([...(state.decks[name] || []), ...list.map((w) => wordKey(w))])]
    save()
    dialog.close()
    toast('Saved to Flashcards')
  }
}

// Match the original example as a complete sentence. Personal examples with
// no verified reading remain usable without an invented pronunciation.
let showExampleReading = false
function exampleFor(word) {
  if (!word.example) return ''
  const reading = word.examplePy || translatePhrase(word.example, 'zh')?.pinyin
  const toggle = reading
    ? btn(
        'showpy',
        showExampleReading ? 'Hide pinyin' : 'Show pinyin',
        'text',
        'aria-controls="flash-pinyin" aria-expanded="' + showExampleReading + '"',
      )
    : ''
  const audio = exampleAudio(word.example)
  return `<details class="flash-example">
    <summary>View example</summary>
    <div class="example">
      ${zh(word.example)}
      ${reading ? '<p class="py" id="flash-pinyin" ' + (showExampleReading ? '' : 'hidden') + '>' + esc(reading) + '</p>' : ''}
      <p>${esc(word.translation)}</p>
      ${toggle || audio ? '<div class="flash-example-actions">' + toggle + audio + '</div>' : ''}
    </div>
  </details>`
}
function toggleExampleReading(_, button) {
  showExampleReading = !showExampleReading
  button.setAttribute('aria-expanded', String(showExampleReading))
  button.textContent = showExampleReading ? 'Hide pinyin' : 'Show pinyin'
  $('#flash-pinyin').hidden = !showExampleReading
}

function nextReview(review, grade, now) {
  const { interval, due } = cardSchedule(review, grade, now)
  if (interval) return interval + (interval === 1 ? ' day' : ' days')
  return Math.max(1, Math.round((due - now) / 60000)) + ' min'
}

function memoryFor(review, now) {
  if (!review) return ''
  const estimated = retrievability(review, now)
  const difficulty = review.difficulty
  const last = review.history?.slice(-5).reverse() || []
  const trend = last
    .map(
      ({ date, grade }) =>
        '<li><span>' + esc(date) + '</span><strong>' + esc(grade) + '</strong></li>',
    )
    .join('')
  const label =
    estimated == null
      ? 'Review history'
      : estimated === 1
        ? 'Recent review'
        : Math.floor(estimated * 100) + '% estimated recall'
  const due =
    review.due <= now
      ? 'Due now'
      : review.due - now < 3600000
        ? 'Due in ' + Math.ceil((review.due - now) / 60000) + ' min'
        : 'Due ' +
          new Date(review.due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  return `<details class="flash-memory">
    <summary>${label} · ${due}</summary>
    <div class="flash-history">
      <div class="flash-metrics">
        ${Number.isFinite(difficulty) ? '<span>Difficulty <strong>' + difficulty.toFixed(1) + ' / 10</strong></span>' : ''}
        ${review.reps ? '<span>Reviews <strong>' + esc(review.reps) + '</strong></span>' : ''}
      </div>
      ${trend ? '<ol aria-label="Recent ratings, newest first">' + trend + '</ol>' : ''}
      <small>${estimated == null ? 'Rate this card to start estimating recall.' : 'FSRS estimates memory for this direction from your ratings. Recall estimates appear after a day.'}</small>
    </div>
  </details>`
}

export function flash(word, mode = 'read', screen, result, advance) {
  const { hanzi: h, pinyin: p, english: meaning } = word
  const key = wordKey(word)
  const ambiguous =
    mode === 'recall' && deck().some((other) => wordKey(other) !== key && other.english === meaning)
  const cue = ambiguous
    ? ' · ' +
      h.length +
      ' character' +
      (h.length === 1 ? '' : 's') +
      (levels[key] ? ' · HSK ' + levels[key] : '')
    : (isSense(h) || h === '只' || isCourseHomograph(h)) && word.pos
      ? ' · ' + esc(word.pos)
      : ''
  const large = (label) => '<div class="translation">' + esc(label) + '</div>'
  const glyph = '<span class="big">' + zh(h) + '</span>'
  const py = '<span class="py">' + esc(p) + '</span>'
  const prompt = {
    read: glyph + sound(key),
    recall: large(meaning),
    spell: glyph,
    identify: large(p),
    listen: btn('listen', icon('Volume2', 34), 'speaker', 'aria-label="Play word"'),
  }[mode]
  const answer =
    mode === 'read' || mode === 'listen' ? large(meaning) : mode === 'spell' ? large(p) : glyph
  const foot =
    (mode === 'recall' || mode === 'identify' ? '' : zh(h)) +
    (mode === 'spell' ? '' : py) +
    sound(key)
  const frame = (body) =>
    `<div class="flipcard">${star(key)}<small>${directions[mode]}${cue}</small>${body}</div>`
  let heard = mode !== 'listen'
  function gestures(back) {
    const abort = new AbortController()
    const on = (el, event, fn) => el.addEventListener(event, fn, { signal: abort.signal })
    on(document, 'keydown', (e) => {
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.matches('input,textarea,select,summary') ||
        (e.code === 'Space' && e.target.matches('button:not([data-action="reveal"])'))
      )
        return
      const key =
        back && /^[1-4]$/.test(e.key)
          ? 'rate:' + (Number(e.key) - 1)
          : !back && e.code === 'Space'
            ? 'reveal'
            : ''
      if (key) {
        e.preventDefault()
        dialog.querySelector('[data-action="' + key + '"]')?.click()
      }
    })
    let x, y
    const card = dialog.querySelector('.flipcard')
    on(card, 'touchstart', (e) => {
      x = e.touches[0].clientX
      y = e.touches[0].clientY
    })
    on(card, 'touchend', (e) => {
      const dx = e.changedTouches[0].clientX - x
      if (Math.abs(dx) < 85 || Math.abs(dx) < Math.abs(e.changedTouches[0].clientY - y) * 2) return
      if (e.cancelable) e.preventDefault()
      dialog
        .querySelector('[data-action="' + (back ? (dx > 0 ? 'rate:2' : 'rate:0') : 'reveal') + '"]')
        ?.click()
    })
    return () => abort.abort()
  }
  let detach
  function reveal() {
    if (!heard) return
    const now = Date.now()
    const review = reviewFor(key, mode)
    const buttons = grades
      .map((grade, i) =>
        btn(
          'rate:' + i,
          '<strong>' + grade + '</strong><span>' + nextReview(review, grade, now) + '</span>',
          'rate',
        ),
      )
      .join('')
    screen(
      frame(
        answer +
          '<div class="center">' +
          foot +
          '</div>' +
          (mode === 'read' || mode === 'listen' ? '' : '<p>' + esc(meaning) + '</p>') +
          '<small>' +
          esc([word.pos, levels[key] ? 'HSK ' + levels[key] : ''].filter(Boolean).join(' · ')) +
          '</small>' +
          exampleFor(word),
      ) +
        '<div class="rating">' +
        buttons +
        '</div>' +
        memoryFor(review, now) +
        '<small class="keys">1–4 to rate · Swipe left for Again, right for Good</small>',
      {
        showpy: toggleExampleReading,
        rate: (i) => {
          result(i !== '0', grades[i], grades[i])
          advance()
        },
      },
      () => detach?.(),
    )
    detach = gestures(true)
  }
  screen(
    frame(prompt) +
      btn('reveal', 'Show answer', 'primary', heard ? '' : 'disabled') +
      '<small id="flash-hint" class="keys" aria-live="polite">' +
      (heard ? 'Press Space or swipe to reveal' : 'Play the recording to reveal the answer') +
      '</small>',
    {
      reveal,
      listen: async () => {
        const b = dialog.querySelector('[data-action="reveal"]')
        const ok = await play(key)
        if (!b.isConnected) return
        if (ok) {
          heard = true
          b.disabled = false
          $('#flash-hint').textContent = 'Press Space or swipe to reveal'
        } else if (!heard) toast('Could not play the word. Try again.')
      },
    },
    () => detach?.(),
  )
  detach = gestures(false)
}
