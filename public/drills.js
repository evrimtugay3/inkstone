import { pathReadings } from './path-catalog.js'
import { readings } from './readings.js'
import { usageItem } from './usage.js'
import { pairs, tonePairs, tonesNames, contours } from './material.js'
import { play, tones, hasRecording, stopAudio } from './audio.js'
import { btn, esc, zh, $, dialog, modal, icon, sound, toast } from './ui.js'
import { deck, state, shuffle, normalize, preferences } from './study.js'
import { levels, wordKey, isSense } from './levels.js'
import { createInk, canWrite } from './ink.js'
import { comparePinyin } from './pinyin.js'

const path = (n) =>
  `<svg width="48" viewBox="0 0 52 30" aria-hidden="true"><path d="${contours[+n - 1]}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`
export const pairCards = pairs.flatMap(([a, ap, ae, b, bp, be, tip]) => [
  [a, ap, ae, b, bp, be, tip],
  [b, bp, be, a, ap, ae, tip],
])
export const recordedPairs = () => Object.keys(tonePairs).filter(hasRecording)
export const recordedWords = () => deck().filter((w) => hasRecording(wordKey(w)))
export const modes = {
  choose: 'Choose Hanzi',
  type: 'Type Hanzi',
  pinyin: 'Type Pinyin',
  meaning: 'Choose meaning',
  english: 'Type English',
  pen: 'Handwrite a character',
}
export function chooseDictation(start) {
  const all = recordedWords()
  const groups = {
    'HSK 1': all.filter((w) => levels[wordKey(w)] === 1),
    'HSK 2': all.filter((w) => levels[wordKey(w)] === 2),
    'Saved words': all.filter((w) => state.saved.includes(wordKey(w))),
    'All recordings': all,
    ...Object.fromEntries(
      [...new Set(all.map((w) => w.topic))].map((t) => [
        'Topic · ' + t,
        all.filter((w) => w.topic === t),
      ]),
    ),
  }
  modal(
    'Dictation',
    `<div class="left"><h2>Listen and recall</h2><p>Play a word at normal or slow speed. Give your answer before the text appears.</p></div>
  <div class="stack entry"><label>Answer with<select id="mode">${Object.entries(modes)
    .map(([k, n]) => '<option value="' + k + '">' + n + '</option>')
    .join('')}</select></label>
  <label>Word list<select id="set">${Object.entries(groups)
    .map(
      ([name, ls]) =>
        '<option value="' +
        esc(name) +
        '" ' +
        (!ls.length ? 'disabled' : '') +
        '>' +
        esc(name) +
        ' (' +
        ls.length +
        ')</option>',
    )
    .join('')}</select></label>
  <label>Words per session<select id="size"><option>5</option><option selected>10</option><option>20</option></select></label></div>${btn('begin', 'Start dictation ' + icon('ArrowRight', 17))}`,
    {
      begin: () => {
        const mode = $('#mode').value
        const pool = groups[$('#set').value].filter(
          (w) => mode !== 'pen' || (w.hanzi.length === 1 && canWrite(w.hanzi)),
        )
        if (!pool.length) return toast('Choose a list with single characters to handwrite.')
        start(
          shuffle(pool)
            .slice(0, +$('#size').value)
            .map((w) =>
              mode === 'pen'
                ? ['Writing', w.hanzi, { pen: true, ...w }]
                : ['Dictation', wordKey(w), mode],
            ),
          'Dictation',
        )
      },
    },
  )
  $('#set').value = 'HSK ' + preferences().level
  $('#mode').onchange = () => {
    dialog.querySelector('p').textContent =
      $('#mode').value === 'pen'
        ? 'Listen to single characters, then draw them from memory. These results count only toward handwriting.'
        : 'Play a word at normal or slow speed. Give your answer before the text appears.'
  }
}

function listenPanel(label) {
  return `<div class="stack"><h2>${label}</h2><div class="center">${btn('listen', icon('Volume2', 34), 'speaker', 'aria-label="Play recording"')}</div>
    ${btn('slow', 'Play slowly', 'text')}<small id="listen-help" aria-live="polite">Listen to unlock the question.</small></div>`
}
function listening(id, onReady) {
  let heard = false
  const run = async (speed) => {
    const speaker = $('.speaker'),
      label = $('#listen-help')
    speaker.classList.add('playing')
    const ok = await play(id, speed)
    if (!speaker.isConnected) return
    speaker.classList.remove('playing')
    if (ok && !heard) {
      heard = true
      label.textContent = ''
      onReady()
    } else if (!ok && !heard) label.textContent = 'Audio unavailable. Replay to try again.'
  }
  return { listen: () => run(1), slow: () => run(0.72) }
}
function gradeButtons(correct, picked) {
  dialog.querySelectorAll('[data-choice]').forEach((b) => {
    b.disabled = true
    if (b.dataset.choice === correct) b.classList.add('good')
    else if (b.dataset.choice === picked) b.classList.add('bad')
  })
}
function options(labels, render = esc) {
  return (
    '<div class="option-grid">' +
    labels
      .map((item, i) => btn('choose:' + i, render(item), 'choice', 'data-choice="' + esc(item) + '"'))
      .join('') +
    '</div>'
  )
}
function feedback(right, body, next) {
  $('#answer').innerHTML =
    `<div class="help ${right ? 'good' : 'bad'}"><strong>${right ? 'Correct' : 'Review'}</strong> · ${body}</div>${next}`
  $('#answer').scrollIntoView({ block: 'nearest' })
}
const resultArea = '<div id="answer" class="stack" aria-live="polite"></div>'
export function dictation(w, mode = 'choose', screen, result, next) {
  const meaning = mode === 'meaning' || mode === 'english',
    typed = ['type', 'pinyin', 'english'].includes(mode)
  const answer = meaning ? w.english : w.hanzi
  const pool = shuffle(recordedWords()).filter(
    (v) =>
      v.hanzi !== w.hanzi && normalize(v.pinyin) !== normalize(w.pinyin) && v.english !== w.english,
  )
  pool.sort(
    (a, b) => Math.abs(a.hanzi.length - w.hanzi.length) - Math.abs(b.hanzi.length - w.hanzi.length),
  )
  const labels = shuffle([
    answer,
    ...[...new Set(pool.map((v) => (meaning ? v.english : v.hanzi)))].slice(0, 3),
  ])
  const hint =
    mode === 'english'
      ? 'Enter an English meaning. You can review other valid translations.'
      : mode === 'type'
        ? esc(w.english)
        : 'Use tone marks or numbers, e.g. cha2. Use 5 for a neutral syllable.'
  let locked = true
  const check = (entry, giveUp = false) => {
    if (locked) return
    const candidate = entry.trim()
    if (!candidate && !giveUp) return toast('Enter an answer first.')
    locked = true
    if (mode === 'english' && !giveUp) {
      const clean = (s) =>
        s
          .toLowerCase()
          .trim()
          .replace(/^to /, '')
          .replace(/[.!?]$/, '')
      if (![answer, ...answer.split(/[,;/]/)].some((s) => clean(s) === clean(candidate))) {
        $('#typing input').disabled = true
        $('#typing .control').innerHTML =
          btn('miss', 'Missed it', 'secondary') + btn('synonym', 'My synonym fits')
        $('#answer').innerHTML = '<div class="help">' + zh(w.hanzi) + ' · ' + esc(answer) + '</div>'
        return
      }
    }
    const right =
      !giveUp &&
      (mode === 'pinyin'
        ? comparePinyin(candidate, w.pinyin)
        : mode === 'english' ||
          candidate === answer ||
          (mode === 'type' && candidate === w.traditional))
    result(right, mode)
    gradeButtons(answer, candidate)
    dialog.querySelectorAll('#exercise input,#exercise button').forEach((b) => (b.disabled = true))
    feedback(right, zh(w.hanzi) + ' · ' + esc(w.pinyin) + ' · ' + esc(w.english), next)
  }
  const form = `<form id="typing" class="stack entry"><label>${hint}<input aria-label="Your answer" autocomplete="off" autocapitalize="off" placeholder="${mode === 'type' ? 'Hanzi' : mode === 'english' ? 'English meaning' : 'Pinyin with tones'}" maxlength="60" spellcheck="false"></label>
    <div class="control">${btn('skip', 'Show answer', 'secondary', 'type="button"')}<button class="primary">Check answer</button></div></form>`
  screen(
    listenPanel(modes[mode] + (meaning && isSense(w.hanzi) && w.pos ? ' · ' + esc(w.pos) : '')) +
      '<div id="exercise" hidden>' +
      (typed ? form : options(labels, meaning ? esc : zh)) +
      '</div>' +
      resultArea,
    {
      ...listening(wordKey(w), () => {
        locked = false
        $('#exercise').hidden = false
        $('#typing input')?.focus()
      }),
      choose: (i) => check(labels[+i]),
      skip: () => check('', true),
      miss: () => {
        result(false, mode)
        $('#typing .control').replaceChildren()
        feedback(false, zh(w.hanzi) + ' · ' + esc(answer), next)
      },
      synonym: () => {
        result(true, mode)
        $('#typing .control').replaceChildren()
        feedback(true, zh(w.hanzi) + ' · ' + esc(answer), next)
      },
    },
  )
  if (typed)
    $('#typing').onsubmit = (e) => {
      e.preventDefault()
      check($('#typing input').value)
    }
}
function readingLine({ speaker, tokens }) {
  const text = zh(tokens.join(''))
  return speaker
    ? '<span class="reading-turn"><strong>' + esc(speaker) + '</strong> ' + text + '</span>'
    : text
}
export function shortExercise(kind, id, screen, result, next) {
  let question, choices, tip, answer
  if (kind === 'Reading' && pathReadings.has(id)) {
    const unit = pathReadings.get(id)
    question = '<div class="passage">' +
      unit.lines.map(([line]) => zh(line)).join('<br>') +
      '</div><h2>' + esc(unit.question) + '</h2>'
    answer = unit.choices[unit.answer]
    choices = shuffle(unit.choices)
    tip = unit.lines.map((line) => esc(line[2])).join('<br>')
  } else if (kind === 'Reading') {
    const [story, index = '0'] = String(id).split('~')
    const page = readings.find((r) => r.id === story)
    const check = page.questions[Number(index)]
    question =
      '<div class="passage">' +
      page.lines.map(readingLine).join('') +
      '</div><h2>' +
      esc(check.question) +
      '</h2>'
    answer = check.answer
    choices = shuffle([answer, check.other])
    const line = page.lines[check.evidence]
    tip = readingLine(line) + '<br>' + esc(line.en)
  } else if (String(id).startsWith('usage-')) {
    const item = usageItem(id)
    question =
      '<small>Complete the sentence</small><h2>' + zh(item.gap) + '</h2><p>' + esc(item.prompt) + '</p>'
    answer = item.word
    choices = shuffle([answer, item.other])
    tip =
      zh(item.sentence) +
      '<br>' +
      esc(item.pinyin) +
      ' · ' +
      esc(item.meaning) +
      '<br>' +
      esc(item.note)
  } else {
    const [a, ap, ae, b, bp, be, note] = pairCards.find((p) => p[0] === id)
    question = '<small>Choose the matching character</small><h2>' + esc(ae) + '</h2>'
    choices = shuffle([a, b])
    answer = a
    tip =
      zh(a) +
      ' ' +
      esc(ap) +
      ' · ' +
      esc(ae) +
      '<br>' +
      zh(b) +
      ' ' +
      esc(bp) +
      ' · ' +
      esc(be) +
      '<br>' +
      esc(note)
  }
  let done = false
  screen('<div>' + question + '</div>' + options(choices, kind === 'Reading' && pathReadings.has(id) ? esc : zh) + resultArea, {
    choose: (i) => {
      if (done) return
      done = true
      const chosen = choices[+i]
      const right = chosen === answer
      result(right, chosen)
      gradeButtons(answer, chosen)
      feedback(right, tip, next)
    },
  })
}
export function pairQuestion(id, screen, result, next) {
  const key = tonePairs[id]
  const choices = shuffle([
    key,
    ...shuffle([...new Set(Object.values(tonePairs))].filter((n) => n !== key)).slice(0, 3),
  ])
  const w = deck().find((v) => v.hanzi === id)
  let locked = true
  screen(
    listenPanel('Which two tones?') +
      '<div id="exercise" hidden>' +
      options(
        choices,
        (x) => '<span class="center">' + path(x[0]) + path(x[1]) + '</span>' + x[0] + ' + ' + x[1],
      ) +
      '</div>' +
      resultArea,
    {
      ...listening(id, () => {
        locked = false
        $('#exercise').hidden = false
      }),
      choose: (i) => {
        if (locked) return
        locked = true
        const pick = choices[+i]
        result(pick === key, pick)
        gradeButtons(key, pick)
        feedback(
          pick === key,
          zh(id) + ' · ' + esc(w.pinyin) + ' · ' + [...key].map((n) => tonesNames[+n - 1]).join(' + '),
          next,
        )
      },
    },
  )
}
export function toneLab(start) {
  const singles = () =>
    shuffle(tones)
      .slice(0, 8)
      .map((s, i) => ['Tones', s + ((i % 4) + 1)])
  const rounds = () =>
    shuffle(recordedPairs())
      .slice(0, 8)
      .map((h) => ['Tone pairs', h])
  const labels = ['mā', 'má', 'mǎ', 'mà', 'ma']
  modal(
    'Tone trainer',
    `<div class="left"><h2>Hear the contour</h2><p>Listen to each pitch. The fifth, light tone is short and changes with the preceding syllable.</p></div>
    <div class="tone-reference">${labels.map((label, i) => btn('hear:' + (i === 4 ? encodeURIComponent('吗') : 'ma' + (i + 1)), path(i + 1) + '<b>' + label + '</b><small>' + tonesNames[i] + '</small>', 'sample')).join('')}</div>
    <div class="control">${btn('one', 'Single tones')}${btn('two', 'Tone pairs', 'secondary')}</div>
    <small>In pairs, 5 means neutral. A third tone often stays low before another tone.</small>
    ${btn('echo', icon('AudioLines', 18) + ' Record and compare', 'secondary')}`,
    {
      one: () => start(shuffle(singles()), 'Single tones'),
      two: () => start(rounds(), 'Tone pairs'),
      echo: recordVoice,
    },
  )
}

function recordVoice() {
  let stream,
    recorder,
    url,
    timer,
    closed = false
  const release = () => {
    clearTimeout(timer)
    if (recorder?.state === 'recording') recorder.stop()
    stream?.getTracks().forEach((t) => t.stop())
  }
  const record = async () => {
    if (recorder?.state === 'recording') {
      release()
      return
    }
    const b = $('#capture')
    b.disabled = true
    stopAudio()
    $('#mine').pause()
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (closed) {
        release()
        return
      }
      const chunks = []
      recorder = new MediaRecorder(stream)
      recorder.ondataavailable = (e) => chunks.push(e.data)
      recorder.onstop = () => {
        if (closed) return
        if (url) URL.revokeObjectURL(url)
        url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }))
        $('#mine').src = url
        $('#mine').hidden = false
        b.textContent = 'Record again'
      }
      recorder.start()
      b.textContent = 'Stop recording'
      timer = setTimeout(release, 6000)
    } catch {
      release()
      if (!closed) toast('Check microphone access and browser support.')
    } finally {
      b.disabled = false
    }
  }
  modal(
    'Record and compare',
    `<p>Play a sample. Record up to six seconds, then play your voice back. Audio stays on this device until you close this panel.</p>
    <div class="entry"><label>Sample<select id="sample">${[...['ma1', 'ma2', 'ma3', 'ma4'], ...recordedPairs()].map((h) => '<option value="' + h + '">' + (tonePairs[h] ? h + ' · ' + tonePairs[h].split('').join(' + ') : 'ma · Tone ' + h[2]) + '</option>').join('')}</select></label></div>
    ${btn('sample', icon('Volume2') + ' Play sample', 'secondary')}
    ${btn('capture', 'Start recording', 'primary', 'id="capture"')}
    <audio controls id="mine" hidden></audio>`,
    {
      sample: () => {
        $('#mine').pause()
        play($('#sample').value)
      },
      capture: record,
    },
    () => {
      closed = true
      release()
      if (url) URL.revokeObjectURL(url)
    },
  )
}

export function penQuestion(w, screen, result, next, markMiss) {
  let writer,
    done = false,
    assisted = false
  screen(
    listenPanel('Listen and write') +
      '<div id="exercise" hidden><p>' +
      esc(w.english) +
      '</p><div class="inkbox" id="sheet"></div><small id="tip">Draw the character from memory.</small><div class="control">' +
      btn('hint', 'Hint', 'secondary') +
      btn('show', 'Show answer', 'secondary') +
      '</div></div>' +
      resultArea,
    {
      ...listening(wordKey(w), () => {
        $('#exercise').hidden = false
        writer = createInk(
          $('#sheet'),
          w.hanzi,
          ({ mistakes }) => {
            if (done) return
            done = true
            result(!mistakes)
            $('#exercise .control').replaceChildren()
            $('#tip').textContent = 'Complete'
            feedback(!mistakes && !assisted, zh(w.hanzi) + ' · ' + esc(w.pinyin), next)
          },
          ({ mistake, stroke, total }) => {
            if (mistake) {
              assisted = true
              markMiss()
            }
            $('#tip').textContent = mistake
              ? 'Try this stroke again.'
              : 'Stroke ' + stroke + ' of ' + total
          },
        )
        writer.write()
      }),
      hint: () => {
        if (writer && !done) {
          assisted = true
          markMiss()
          writer.hint()
        }
      },
      show: () => {
        if (!writer || done) return
        done = true
        result(false)
        writer.watch()
        $('#exercise .control').replaceChildren()
        $('#tip').textContent = 'Follow the stroke order.'
        feedback(false, zh(w.hanzi) + ' · ' + esc(w.pinyin), next)
      },
    },
    () => writer?.destroy(),
  )
}
