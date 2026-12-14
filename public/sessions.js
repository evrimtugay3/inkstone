import { concepts, patterns } from './lessons.js'
import { deck, state, save, shuffle, record, chars, search } from './study.js'
import { icon, btn, modal, dialog, esc, zh, wordHTML, sound, $ } from './ui.js'
import { createInk, canWrite } from './ink.js'
import { tones, play } from './audio.js'

/** @returns {[string,string|number][]} */
export function reviewSet() {
  const valid = {
    Words: deck().map((w) => w.hanzi),
    Tones: tones.flatMap((s) => [1, 2, 3, 4].map((t) => s + t)),
    Sentences: patterns.map((_, i) => i),
  }
  const used = new Set(),
    items = []
  for (const { kind, id, right } of [...state.log].reverse()) {
    const available = kind === 'Writing' ? canWrite(id) : valid[kind]?.includes(id)
    if (!available || used.has(kind + '|' + id)) continue
    used.add(kind + '|' + id)
    if (!right) items.push([kind, id])
  }
  return items
}
export function start(plan, title, progress = { index: 0, score: 0 }) {
  if (!plan.length) return
  const misses = []
  function show() {
    if (progress.index >= plan.length) {
      const retry = misses.length
        ? btn('retry', icon('RotateCcw', 17) + 'Review missed', 'secondary')
        : ''
      modal(
        'Session complete',
        `<div class="focus">${icon('CircleCheck', 46)}<h2>Session complete</h2>
        <p>${progress.score} of ${plan.length} on the first try.</p>
        <p class="small">${progress.score < plan.length ? 'Revisit difficult items in Practice.' : 'Take a break or try another skill.'}</p></div>
        <div class="control">${retry}${btn('close', 'Done')}</div>`,
        { retry: () => start(misses, 'Try again') },
      )
      return
    }
    const [kind, id, context] = plan[progress.index]
    let recorded = false,
      firstTry = true
    const count = progress.index + 1
    const header = `<div class="stack"><div class="split"><span class="eyebrow">${kind}</span><small>${count} of ${plan.length}</small></div>
      <progress class="track" max="${plan.length}" value="${count}"></progress></div>`
    // A hint or a failed attempt stays with the question across retries and mode changes.
    function abandon() {
      if (!firstTry && !recorded) result(false)
    }
    function markMiss() {
      if (firstTry) window.addEventListener('pagehide', abandon, { once: true })
      firstTry = false
    }
    function screen(body, actions, cleanup) {
      modal(title, header + body, { ...actions, next: show }, () => {
        cleanup?.()
        abandon()
      })
    }
    function result(correct, answer = '') {
      if (recorded) return
      recorded = true
      window.removeEventListener('pagehide', abandon)
      const right = correct && firstTry
      if (right) progress.score++
      else misses.push([kind, id])
      progress.index++
      record(kind, id, right, answer)
    }
    const next = btn('next', (count === plan.length ? 'Finish' : 'Next') + icon('ArrowRight', 17))
    if (kind === 'Words') {
      const word = deck().find((w) => w.hanzi === id)
      if (!word) {
        progress.index++
        save()
        return show()
      }
      screen(
        `<div class="focus"><p>What does this mean?</p><span class="big">${zh(id)}</span>${sound(id)}</div>${btn('reveal', 'Show answer')}`,
        {
          reveal: () =>
            screen(
              wordHTML(word) +
                `<div class="control">${btn('again', 'Again', 'secondary')}${btn('known', icon('Check', 17) + 'I knew it')}</div>`,
              {
                again: () => {
                  result(false)
                  show()
                },
                known: () => {
                  result(true)
                  show()
                },
              },
            ),
        },
      )
    } else if (kind === 'Sentences') sentence(patterns[id], screen, result, next, markMiss)
    else if (kind === 'Tones') tone(id, screen, result, next)
    else if (kind === 'Writing') writeQuestion(id, screen, result, next, show, markMiss, context)
  }
  show()
}
const toneLabels = ['High and level', 'Rising', 'Low and dipping', 'Falling']
const marks = {
  ma: 'mā má mǎ mà',
  ba: 'bā bá bǎ bà',
  yi: 'yī yí yǐ yì',
  shi: 'shī shí shǐ shì',
  wen: 'wēn wén wěn wèn',
  xue: 'xuē xué xuě xuè',
  shui: 'shuī shuí shuǐ shuì',
  shu: 'shū shú shǔ shù',
  li: 'lī lí lǐ lì',
  hao: 'hāo háo hǎo hào',
}
function tone(id, screen, result, next) {
  const syllable = id.slice(0, -1)
  const target = Number(id.at(-1))
  const paths = ['M4 6 H48', 'M4 23 L48 4', 'M4 11 Q22 40 48 8', 'M4 4 L48 24']
  let heard = false,
    answer = 0,
    alive = true
  const showOptions = paths
    .map((d, i) =>
      btn(
        'choose:' + (i + 1),
        `<svg viewBox="0 0 52 30" height="30" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>Tone ${i + 1}`,
        'choice',
        'disabled',
      ),
    )
    .join('')
  async function listen(speed) {
    const b = $('.speaker')
    b.classList.add('playing')
    const ok = await play(id, speed)
    if (!alive) return
    b.classList.remove('playing')
    if (ok && !answer) {
      heard = true
      dialog.querySelectorAll('.choice').forEach((b) => (b.disabled = false))
      $('#listen-help').textContent = 'Choose the pitch pattern you heard.'
    } else if (!ok && !heard) $('#listen-help').textContent = 'Replay the sound to unlock the choices.'
  }
  screen(
    `<div class="stack"><h2>Which tone do you hear?</h2>
    <div class="center">${btn('listen', icon('Volume2', 35), 'speaker', 'aria-label="Listen"')}</div>
    ${btn('slow', 'Play slowly', 'text')}
    <small id="listen-help">Play the recording, then select a tone.</small></div>
    <div class="choices">${showOptions}</div><div id="answer" class="stack" aria-live="polite"></div>`,
    {
      listen: () => listen(1),
      slow: () => listen(0.75),
      choose: (t) => {
        if (!heard || answer) return
        answer = Number(t)
        const right = answer === target
        result(right, answer)
        dialog.querySelectorAll('.choice').forEach((b, i) => {
          b.disabled = true
          if (i + 1 === target) b.classList.add('good')
          else if (i + 1 === answer) b.classList.add('bad')
        })
        $('#answer').innerHTML =
          `<div class="help ${right ? 'good' : 'bad'}">${right ? 'Correct.' : 'You heard tone ' + target + '.'} ${marks[syllable].split(' ')[target - 1]} · ${toneLabels[target - 1]}</div>
        ${right ? '' : '<div class="center">' + btn('compare', 'Your choice ' + icon('Volume2', 16), 'pill') + btn('listen', 'Correct tone ' + icon('Volume2', 16), 'pill') + '</div>'}${next}`
      },
      compare: () => play(syllable + answer),
    },
    () => {
      alive = false
    },
  )
}
function sentence(item, screen, result, next, markMiss) {
  const solution = item.tokens.join('')
  const order = shuffle(item.tokens)
  if (order.join('') === solution) order.push(order.shift())
  let picked = [],
    solved = false
  function refresh() {
    $('#target').innerHTML =
      picked.map((i) => btn('undo:' + i, zh(order[i]), 'chip active')).join('') +
      (picked.length ? zh(item.end) : '<small>Tap the words below</small>')
    $('#supply').innerHTML = order
      .map((v, i) => btn('pick:' + i, zh(v), 'chip', picked.includes(i) ? 'disabled' : ''))
      .join('')
    $('#test').disabled = picked.length !== order.length
    $('#answer').textContent = ''
  }
  screen(
    `<div><small>${item.course} · Build the sentence</small><h2>${esc(item.en)}</h2></div>
    <div id="target" class="lineup target"></div><div class="lineup" id="supply"></div>
    <div class="split">${btn('hint', icon('Lightbulb', 17) + 'Hint', 'text')}${btn('reset', icon('RotateCcw', 17) + 'Clear', 'text')}</div>
    <div id="answer" aria-live="polite"></div><div class="control" id="check">${btn('test', 'Check answer', 'primary', 'id="test"')}</div>`,
    {
      pick: (i) => {
        if (!solved && !picked.includes(+i)) {
          picked.push(+i)
          refresh()
        }
      },
      undo: (i) => {
        if (!solved) {
          picked = picked.filter((j) => j !== +i)
          refresh()
        }
      },
      hint: () => {
        if (!solved) {
          markMiss()
          $('#answer').innerHTML = '<p class="help">' + esc(item.hint) + '</p>'
        }
      },
      reset: () => {
        if (!solved) {
          picked = []
          refresh()
        }
      },
      test: () => {
        if (solved) return
        if (picked.map((i) => order[i]).join('') === solution) {
          solved = true
          result(true)
          $('#answer').innerHTML = '<p class="help good">Correct. ' + esc(item.hint) + '</p>'
          $('#check').innerHTML = next
          dialog
            .querySelectorAll('.chip,[data-action="reset"],[data-action="hint"]')
            .forEach((b) => (b.disabled = true))
        } else {
          markMiss()
          $('#answer').innerHTML = '<p class="help bad">Try another order. ' + esc(item.hint) + '</p>'
          $('#check').innerHTML =
            btn('solution', 'Show answer', 'secondary') +
            btn('test', 'Check answer', 'primary', 'id="test"')
        }
      },
      solution: () => {
        result(false)
        screen(
          '<div class="focus"><h2>' +
            zh(solution + item.end) +
            '</h2><p>' +
            esc(item.en) +
            '</p><div class="help">' +
            esc(item.hint) +
            '</div></div>' +
            next,
          {},
        )
      },
    },
  )
  refresh()
}
function writingWords() {
  const basics = [
    { hanzi: '一', pinyin: 'yī', english: 'one' },
    { hanzi: '大', pinyin: 'dà', english: 'big' },
    { hanzi: '木', pinyin: 'mù', english: 'wood, tree' },
    { hanzi: '口', pinyin: 'kǒu', english: 'mouth' },
  ]
  return [...deck(), ...basics, ...concepts].map(({ hanzi, pinyin, english }) => ({
    hanzi,
    pinyin,
    english,
    topic: '',
    example: '',
  }))
}
function wordFor(character, words) {
  return words.find((w) => w.hanzi === character) || words.find((w) => w.hanzi.includes(character))
}
export function writing(c) {
  if (canWrite(c)) return start([['Writing', c]], 'Hanzi writing')
  const words = writingWords()
  const available = [...new Set([...chars(), ...words.flatMap((w) => [...w.hanzi])])].filter(canWrite)
  let matches = words
  function filter(query) {
    matches = query ? search(words, query) : words
    const results = dialog.querySelector('#characters')
    results.innerHTML =
      available
        .map((h) => {
          const w = wordFor(h, matches)
          if (!w) return ''
          const label = esc(`${h} · ${w.hanzi} · ${w.pinyin} · ${w.english}`)
          return btn('char:' + h, zh(h), 'chip', `title="${label}" aria-label="${label}"`)
        })
        .join('') || '<p class="help">No matching characters. Try another word.</p>'
    results.scrollTop = 0
  }
  modal(
    'Hanzi writing',
    `<div><h2>Choose a character</h2><p>Watch the strokes, trace the outline or write from memory.</p></div>
    <label class="lookup">${icon('Search')}<input id="character-search" aria-label="Search characters" type="search" autocomplete="off" placeholder="Hanzi, pinyin or English"></label>
    <div class="center scroll-rows" id="characters"></div>`,
    {
      char: (h) => start([['Writing', h, wordFor(h, matches)]], 'Hanzi writing'),
    },
  )
  $('#character-search').oninput = (e) => filter(e.target.value.trim())
  filter('')
}
function writeQuestion(id, screen, result, next, advance, markMiss, context) {
  let ink,
    activeMode,
    completed = false
  const word = context || wordFor(id, writingWords())
  const multi = word && word.hanzi !== id
  const cue = word ? `<small>${esc(word.pinyin)} · ${esc(word.english)}</small>${sound(word.hanzi)}` : ''
  const skip = btn('skip', 'Review later', 'secondary')
  const switchMode = (mode) => {
    if (completed) return
    activeMode = mode
    const action =
      mode === 'watch'
        ? btn('trace', 'Start tracing')
        : btn('hint', icon('Lightbulb', 16) + 'Hint', 'secondary', 'id="hint"')
    $('#ink-actions').innerHTML = action + skip
    dialog.querySelectorAll('.tabs [data-action^="mode:"]').forEach((b) => {
      const active = b.dataset.action === 'mode:' + mode
      b.classList.toggle('active', active)
      b.setAttribute('aria-pressed', String(active))
    })
    $('#tip').textContent = {
      watch: 'Follow the stroke order. Choose Trace when ready.',
      trace: 'Follow each stroke over the outline.',
      write: 'Write the character from memory.',
    }[mode]
    $('#target-character').innerHTML =
      mode === 'write'
        ? multi
          ? `<small>Character ${word.hanzi.indexOf(id) + 1} of ${word.hanzi.length}</small>`
          : ''
        : zh(id) + (multi ? ' in ' + zh(word.hanzi) : '')
    ink[mode]()
  }
  screen(
    `<div class="center tabs">${['watch', 'trace', 'write'].map((m) => btn('mode:' + m, m[0].toUpperCase() + m.slice(1), '')).join('')}</div>
    <div class="inkbox" id="sheet"></div>
    <div><div class="center"><span id="target-character"></span>${cue}</div><small aria-live="polite" id="tip"></small></div>
    <div class="control" id="ink-actions"></div>`,
    {
      mode: switchMode,
      trace: () => switchMode('trace'),
      hint: () => {
        if (activeMode === 'write') markMiss()
        ink.hint()
      },
      skip: () => {
        result(false)
        advance()
      },
      another: () => switchMode('write'),
    },
    () => ink?.destroy(),
  )
  ink = createInk(
    $('#sheet'),
    id,
    ({ mistakes, mode }) => {
      if (mode === 'trace') {
        $('#tip').textContent = 'Tracing complete. Try writing without the outline.'
        $('#ink-actions').innerHTML = btn('another', 'Write from memory') + skip
      } else {
        completed = true
        result(!mistakes)
        $('#tip').textContent = mistakes
          ? `Completed with ${mistakes} stroke correction${mistakes === 1 ? '' : 's'}.`
          : 'All strokes in order.'
        $('#ink-actions').innerHTML = next
        dialog.querySelectorAll('.tabs [data-action^="mode:"]').forEach((b) => (b.disabled = true))
      }
    },
    ({ mode, stroke, total, mistake, backwards }) => {
      if (mode === 'write' && mistake) markMiss()
      const cue = mistake
        ? backwards
          ? 'Try the other direction.'
          : 'Try this stroke again.'
        : mode === 'trace'
          ? 'Follow the highlighted stroke.'
          : 'Write from memory.'
      $('#tip').textContent = `Stroke ${stroke} of ${total}. ${cue}`
    },
  )
  switchMode('watch')
}
