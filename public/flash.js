import { examples } from './glossary.js'
import { deck, state, shuffle, planWords, dueWords, schedule, save } from './study.js'
import { levels, legacy, wordKey, isSense } from './levels.js'
import { hasRecording, play } from './audio.js'
import { exampleAudio, btn, modal, esc, star, zh, sound, icon, dialog, toast, $ } from './ui.js'

const directions = {
  read: 'Chinese → English',
  recall: 'English → Chinese',
  listen: 'Listen → Meaning',
  spell: 'Chinese → Pinyin',
  identify: 'Pinyin → Chinese',
  mixed: 'Mixed directions',
}
const grades = ['Again', 'Hard', 'Good', 'Easy']
export function picker(start, selected) {
  const all = deck(),
    review = (w) => state.reviews['Words|' + wordKey(w)]
  const decks = {
    ...(selected ? { 'Your selection': selected } : {}),
    'Daily mix': dueWords(planWords()),
    'HSK 1 · 3.0': all.filter((w) => levels[wordKey(w)] === 1),
    'HSK 2 · 3.0': all.filter((w) => levels[wordKey(w)] === 2),
    'HSK 1 · 2.0': all.filter((w) => legacy.includes(wordKey(w))),
    'Library vocabulary': all.filter((w) => examples.has(wordKey(w))),
    'Due now': all.filter((w) => review(w)?.due <= Date.now()),
    'New words': all.filter((w) => !review(w)),
    'Difficult words': all.filter(
      (w) =>
        review(w)?.level === 0 ||
        state.log.findLast((a) => a.id === wordKey(w) && a.kind === 'Words')?.answer === 'Hard',
    ),
    'Recently studied': [
      ...new Set(
        state.log
          .filter((a) => a.kind === 'Words')
          .map((a) => a.id)
          .reverse(),
      ),
    ]
      .slice(0, 30)
      .map((h) => all.find((w) => wordKey(w) === h))
      .filter(Boolean),
    'Saved words': all.filter((w) => state.saved.includes(wordKey(w))),
    'My words': state.extra,
    ...Object.fromEntries(
      Object.entries(state.decks || {}).map(([title, items]) => [
        'Deck · ' + title,
        all.filter((w) => items.includes(wordKey(w))),
      ]),
    ),
    'All words': all,
  }
  let pool, dir, size
  const settings = () => {
    dir = $('#direction').value
    size = Number($('#length').value)
    const name = $('#set').value
    pool = decks[name].filter((w) => dir !== 'listen' || hasRecording(wordKey(w)))
    $('#launch').disabled = !pool.length
    $('#pool').textContent = pool.length
      ? Math.min(size, pool.length) +
        ' of ' +
        pool.length +
        ' words · ' +
        (name === 'Daily mix' ? 'Due cards first' : 'Shuffled')
      : 'No matching cards. Choose another deck or direction.'
    $('#drop-deck').hidden = !name.startsWith('Deck · ')
  }
  modal(
    'Flashcards',
    `<div class="left stack entry">
    <label>Deck<select id="set">${Object.keys(decks)
      .map(
        (k) =>
          '<option value="' +
          esc(k) +
          '" ' +
          (!decks[k].length ? 'disabled' : '') +
          '>' +
          esc(k) +
          ' (' +
          decks[k].length +
          ')</option>',
      )
      .join('')}</select></label>
    <label>Direction<select id="direction">${Object.entries(directions)
      .map(([k, v]) => '<option value="' + k + '">' + v + '</option>')
      .join('')}</select></label>
    <label>Session length<select id="length">${[5, 10, 20, 30, 50, 5000].map((n) => '<option ' + (n === 10 ? 'selected' : '') + ' value="' + n + '">' + (n === 5000 ? 'Full deck' : n + ' cards') + '</option>').join('')}</select></label>
    <small id="pool" aria-live="polite"></small></div>
    ${btn('launch', 'Start flashcards ' + icon('ArrowRight', 17), 'primary', 'id="launch"')}
    ${btn('drop', 'Delete this deck', 'text', 'id="drop-deck" hidden')}`,
    {
      launch: () => {
        const options = Object.keys(directions).filter((k) => k !== 'mixed')
        const list = $('#set').value === 'Daily mix' ? pool : shuffle(pool)
        start(
          list
            .slice(0, size)
            .map((w) => [
              'Words',
              wordKey(w),
              dir === 'mixed'
                ? shuffle(options.filter((k) => k !== 'listen' || hasRecording(wordKey(w))))[0]
                : dir,
            ]),
          'Flashcards',
        )
      },
      drop: () => {
        const name = $('#set').value.slice(7)
        if (!confirm('Delete this deck? Your words and study history will stay available.')) return
        delete state.decks[name]
        save()
        picker(start, selected)
      },
    },
  )
  dialog.querySelectorAll('select').forEach((el) => (el.onchange = settings))
  settings()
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
    : (isSense(h) || h === '只') && word.pos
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
    (mode === 'recall' || mode === 'identify' ? '' : zh(h)) + (mode === 'spell' ? '' : py) + sound(key)
  const example = word.example
    ? `<details><summary>View example</summary><div class="example">${zh(word.example)}<p>${esc(word.translation)}</p>${exampleAudio(word.example)}</div></details>`
    : ''
  const frame = (body) =>
    `<div class="flipcard">${star(key)}<small>${directions[mode]}${cue}</small>${body}</div>`
  const review = state.reviews['Words|' + key]
  const buttons = grades
    .map((g, i) => {
      const days = schedule(review, g).interval
      return btn(
        'rate:' + i,
        '<strong>' +
          g +
          '</strong><span>' +
          (days ? days + (days === 1 ? ' day' : ' days') : '10 min') +
          '</span>',
        'rate',
      )
    })
    .join('')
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
        e.target.matches('input,textarea,select,summary')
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
          example,
      ) +
        '<div class="rating">' +
        buttons +
        '</div><small class="keys">1–4 to rate · Swipe left for Again, right for Good</small>',
      {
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
      '<small class="keys">' +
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
        } else if (!heard) toast('Could not play the word. Try again.')
      },
    },
    () => detach?.(),
  )
  detach = gestures(false)
}
