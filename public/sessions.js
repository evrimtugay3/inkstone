import { pathReadings } from './path-catalog.js'
import { wordKey } from './levels.js'
import { currentNotebook } from './sync.js'
import { newRound, recoverRound, sessionKey, validResume } from './resume.js'
import { skill as testSkill, questions, partFor } from './exams.js'
import { voiceQuestions } from './voices.js'
let listeningQuestion
export function registerListening(renderer) {
  listeningQuestion = renderer
}
let practiceTestQuestion
export function registerTestReview(renderer) {
  practiceTestQuestion = renderer
}
import { readingChecks, practiceSentence, sentences } from './collection.js'
import { concepts, patterns } from './lessons.js'
import {
  deck,
  state,
  save,
  shuffle,
  record,
  chars,
  search,
  outstanding,
  mistakeInfo,
  day,
} from './study.js'
import { icon, btn, modal, dialog, esc, zh, sound, $ } from './ui.js'
import { createInk, canWrite } from './ink.js'
import { flash } from './flash.js'
import {
  penQuestion,
  dictation,
  shortExercise,
  pairQuestion,
  pairCards,
  recordedWords,
  recordedPairs,
} from './drills.js'
import { readings } from './readings.js'
import { grammarQuestions } from './grammar-bank.js'
let grammarQuestion
export function registerGrammar(renderer) {
  grammarQuestion = renderer
}
import { usageItems } from './usage.js'
import { recognition, recognitionTwo, handwriting } from './chars.js'
import { tones, play, hasRecording } from './audio.js'

/** @returns {[string,string|number,string?][]} */
export function reviewSet() {
  const valid = {
    Words: deck().map(wordKey),
    Tones: tones.flatMap((s) => [1, 2, 3, 4].map((t) => s + t)),
    Sentences: [
      ...patterns.map((_, i) => i),
      ...sentences()
        .filter((c) => practiceSentence(c.id))
        .map((c) => c.id),
    ],
  }
  Object.assign(valid, {
    Dictation: recordedWords().map(wordKey),
    Listening: [...voiceQuestions.keys()],
    Grammar: [...grammarQuestions.keys()],
    Reading: [...readings.flatMap(readingChecks), ...pathReadings.keys()],
    [testSkill]: [...questions.values()]
      .filter((q) => partFor(q).section !== 'writing')
      .map((q) => q.id),
    'Confusing words': [...pairCards.map((p) => p[0]), ...usageItems.map((item) => item.id)],
    'Tone pairs': recordedPairs(),
  })
  return outstanding().filter(
    ([kind, id, direction]) =>
      valid[kind]?.includes(id) && (direction !== 'listen' || hasRecording(id)),
  )
}
/** @typedef {import('./resume.js').SessionKey} SessionKey */
/** @returns {{key:SessionKey,title:string,index:number,total:number,updated:number}[]} */
export function pendingSessions() {
  if (!currentNotebook() || !state.resume) return []
  const items = []
  for (const key of /** @type {const} */ (['cards', 'exercise'])) {
    const saved = recoverRound(key)
    if (!saved) continue
    const { title, index, plan, updated } = saved.round
    items.push({ key, title, index, total: plan.length, updated })
  }
  return items.sort((a, b) => b.updated - a.updated)
}

/** @param {SessionKey} key */
export function dismissSession(key) {
  if (!currentNotebook() || !['cards', 'exercise'].includes(key) || !state.resume?.[key])
    return false
  delete state.resume[key]
  save()
  document.dispatchEvent(new Event('refresh'))
  return true
}

/** @param {SessionKey} key */
export function resumeSession(key) {
  if (!currentNotebook()) return false
  const saved = recoverRound(key)
  if (!saved) return false
  const { round, prompts, misses } = saved
  const { index, title } = round
  playRound(
    prompts,
    title,
    { index, score: index - round.missed.length },
    undefined,
    key,
    round,
    misses,
  )
  return true
}

/** @param {{index:number,score:number}=} progress @param {(()=>void)=} onRead */
export function start(plan, title, progress = undefined, onRead = undefined) {
  if (!plan.length) return
  // Daily study has its own cursor. Reading warm-ups carry a page-specific callback.
  const round = !progress && !onRead && currentNotebook() ? newRound(plan, title) : undefined
  const key = round && sessionKey(round.plan)
  const launch = () =>
    playRound(plan, title, progress ?? { index: 0, score: 0 }, onRead, key, round, [])
  const previous = key && state.resume?.[key]?.index && recoverRound(key)?.round
  if (!previous) return launch()

  const owner = currentNotebook()
  modal(
    'Unfinished round',
    `<div class="stack">
      <h2>${esc(previous.title)}</h2>
      <p>${previous.index} of ${previous.plan.length} complete. A new round will replace this one. Your grades will stay saved.</p>
      ${btn('resumeRound', 'Continue round ' + icon('ArrowRight', 17))}
      ${btn('replaceRound', 'Start new round', 'secondary')}
    </div>`,
    {
      resumeRound: () => {
        if (currentNotebook() === owner) resumeSession(key)
      },
      replaceRound: () => {
        if (currentNotebook() === owner && dialog.open) launch()
      },
    },
  )
}

function playRound(plan, title, progress, onRead, key, round, misses) {
  const owner = currentNotebook()
  if (round) {
    if (!validResume(state.resume)) {
      const other = key === 'cards' ? 'exercise' : 'cards'
      const previous = recoverRound(other)
      state.resume = previous ? { [other]: previous.round } : {}
    }
    state.resume ??= {}
    state.resume[key] = round
    save()
  }
  function current() {
    if (currentNotebook() !== owner) return false
    // A sync merge may replace a slot with an identical copy.
    const saved = state.resume?.[key]
    return !round || saved === round || JSON.stringify(saved) === JSON.stringify(round)
  }
  function show() {
    if (!current()) return
    if (progress.index >= plan.length) {
      const retry = misses.length
        ? btn('retry', icon('RotateCcw', 17) + 'Review missed', 'secondary')
        : ''
      modal(
        'Session complete',
        `<div class="focus">${icon('CircleCheck', 46)}<h2>Session complete</h2>
        <p>${progress.score} of ${plan.length} on the first try.</p>
        <p class="small">${onRead ? 'Read the text now, or review any words you missed.' : progress.score < plan.length ? 'Try these skills again in Practice.' : 'Take a break or try another skill.'}</p></div>
        <div class="control">${retry}${onRead ? btn('readnow', 'Start reading') : btn('close', 'Done')}</div>`,
        {
          retry: () => start(misses, 'Try again', undefined, onRead),
          readnow: () => {
            dialog.close()
            onRead?.()
          },
        },
      )
      return
    }
    const [kind, id, context] = plan[progress.index]
    // A notebook sync can remove a saved word or clip while the round is open.
    const word =
      kind === 'Words' || kind === 'Dictation' ? deck().find((w) => wordKey(w) === id) : undefined
    const item = kind === 'Sentences' ? practiceSentence(id) : undefined
    if (((kind === 'Words' || kind === 'Dictation') && !word) || (kind === 'Sentences' && !item)) {
      if (round) {
        plan = plan.filter((_, i) => i !== progress.index)
        round.plan = round.plan.filter((_, i) => i !== progress.index)
        if (progress.index === plan.length) {
          delete state.resume[key]
          round = null
        } else state.resume[key] = round
      } else progress.index++
      save()
      return show()
    }
    let since = document.hidden ? null : performance.now(),
      elapsed = 0
    function visibility() {
      if (since !== null) elapsed += performance.now() - since
      since = document.hidden ? null : performance.now()
    }
    let recorded = false,
      closed = false,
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
    function advance() {
      if (!closed && recorded) show()
    }
    function screen(body, actions, cleanup) {
      modal(title, header + body, { ...actions, next: advance }, () => {
        cleanup?.()
        abandon()
        closed = true
        document.removeEventListener('visibilitychange', visibility)
      })
      closed = false
      if (!recorded) document.addEventListener('visibilitychange', visibility)
    }
    function result(correct, answer = '', grade = 'Standard') {
      if (recorded || closed || !current()) return
      recorded = true
      window.removeEventListener('pagehide', abandon)
      const right = correct && firstTry
      if (right) progress.score++
      else if (kind !== 'Writing') misses.push([kind, id, context])
      progress.index++
      // record() saves the grade and its cursor in one notebook revision, even
      // if the learner closes the feedback screen without pressing Next.
      if (round) {
        if (progress.index === plan.length) {
          delete state.resume[key]
          round = null
        } else {
          if (!right) round.missed.push(progress.index - 1)
          round.index = progress.index
          round.updated = Date.now()
          state.resume[key] = round
        }
      }
      visibility()
      document.removeEventListener('visibilitychange', visibility)
      record(
        kind,
        id,
        right,
        answer,
        elapsed / 1000,
        grade,
        true,
        day(),
        kind === 'Words' ? context || 'read' : undefined,
      )
    }
    const next = btn('next', (count === plan.length ? 'Finish' : 'Next') + icon('ArrowRight', 17))
    if (kind === 'Listening') {
      let close
      screen('<div id="listen-question"></div>', {}, () => close?.())
      close = listeningQuestion(
        $('#listen-question'),
        voiceQuestions.get(id),
        result,
        advance,
        count === plan.length,
      )
    } else if (kind === testSkill) {
      let close
      screen('<div id="review-question"></div>', {}, () => close?.())
      close = practiceTestQuestion(
        $('#review-question'),
        questions.get(id),
        result,
        advance,
        count === plan.length,
      )
    } else if (kind === 'Words' || kind === 'Dictation') {
      if (kind === 'Dictation') {
        const prior =
          mistakeInfo(kind, id)?.answer ??
          state.log.findLast((r) => r.id === id && r.kind === kind)?.answer
        dictation(word, context || prior || 'choose', screen, result, next)
      } else flash(word, context, screen, result, advance)
    } else if (kind === 'Grammar') {
      let close
      screen('<div id="grammar-question"></div>', {}, () => close?.())
      close = grammarQuestion(
        $('#grammar-question'),
        grammarQuestions.get(id),
        result,
        advance,
        count === plan.length,
      )
    } else if (kind === 'Reading' || kind === 'Confusing words') {
      shortExercise(kind, id, screen, result, next)
    } else if (kind === 'Tone pairs') {
      pairQuestion(id, screen, result, next)
    } else if (kind === 'Sentences') sentence(item, screen, result, next, markMiss)
    else if (kind === 'Tones') tone(id, screen, result, next)
    else if (kind === 'Writing' && context?.pen)
      penQuestion(context, screen, result, next, markMiss)
    else if (kind === 'Writing') writeQuestion(id, screen, result, next, advance, markMiss, context)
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
    } else if (!ok && !heard)
      $('#listen-help').textContent = 'Replay the sound to unlock the choices.'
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
    `<div><small>Build the sentence</small><h2>${esc(item.en)}</h2></div>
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
          $('#answer').innerHTML =
            '<p class="help bad">Try another order. ' + esc(item.hint) + '</p>'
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
  const traditional = deck()
    .filter((w) => w.traditional && w.traditional !== w.hanzi)
    .map((w) => ({ ...w, hanzi: w.traditional }))
  return [...deck(), ...basics, ...concepts, ...traditional].map(
    ({ hanzi, pinyin, english, entryKey }) => ({
      entryKey,
      hanzi,
      pinyin,
      english,
      topic: '',
      example: '',
    }),
  )
}
function wordFor(character, words) {
  return words.find((w) => w.hanzi === character) || words.find((w) => w.hanzi.includes(character))
}
export function writing(c, initial = 0) {
  if (canWrite(c)) return start([['Writing', c]], 'Hanzi writing')
  const words = writingWords()
  const available = [...new Set([...chars(), ...words.flatMap((w) => [...w.hanzi])])].filter(
    canWrite,
  )
  let matches = words,
    section = available
  function filter(query) {
    matches = query ? search(words, query) : words
    const results = dialog.querySelector('#characters')
    results.innerHTML =
      section
        .map((h) => {
          const w = wordFor(h, matches)
          if (!w && query && !h.includes(query)) return ''
          const label = !w ? h : esc(`${h} · ${w.hanzi} · ${w.pinyin} · ${w.english}`)
          return btn('char:' + h, zh(h), 'chip', `title="${label}" aria-label="${label}"`)
        })
        .join('') || '<p class="help">No matching characters. Try another word.</p>'
    results.scrollTop = 0
  }
  modal(
    'Hanzi writing',
    `<div><h2>Choose a character</h2><p>Watch the strokes, trace the outline or write from memory.</p></div>
    <label class="lookup">${icon('Search')}<input id="character-search" aria-label="Search characters" type="search" autocomplete="off" placeholder="Hanzi, pinyin or English"></label>
    <div class="tabs center" id="sets">${['All', 'HSK 1 · Read', 'HSK 2 · Read', 'HSK 1–2 · Write'].map((t, i) => btn('set:' + i, t, i === 0 ? 'active' : '')).join('')}</div>
    <div class="center scroll-rows" id="characters"></div>`,
    {
      set: (i) => {
        section = [available, recognition, recognitionTwo, handwriting][+i].filter(canWrite)
        dialog.querySelectorAll('#sets button').forEach((b, k) => {
          b.classList.toggle('active', k === +i)
          b.setAttribute('aria-pressed', String(k === +i))
        })
        filter($('#character-search').value.trim())
      },
      char: (h) => start([['Writing', h, wordFor(h, matches)]], 'Hanzi writing'),
    },
  )
  $('#character-search').oninput = (e) => filter(e.target.value.trim())
  if (initial) dialog.querySelectorAll('#sets button')[initial].click()
  else filter('')
}
function writeQuestion(id, screen, result, next, advance, markMiss, context) {
  let ink,
    activeMode,
    completed = false
  const word = context || wordFor(id, writingWords())
  const multi = word && word.hanzi !== id
  const cue = word
    ? `<small>${esc(word.pinyin)} · ${esc(word.english)}</small>${sound(wordKey(word))}`
    : ''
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
