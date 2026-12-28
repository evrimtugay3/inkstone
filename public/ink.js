import HanziWriter from './vendor/hanzi-writer.min.js'
import { strokes } from './strokes.js'

export function canWrite(character) {
  return typeof character === 'string' && Object.hasOwn(strokes, character)
}

/** @param {((p:{mode:string,stroke:number,total:number,mistake:boolean,backwards:boolean})=>void) | null} [onProgress] */
export function createInk(element, character, onComplete, onProgress = null) {
  if (!canWrite(character)) throw new RangeError('No stroke data for ' + character)

  // A fixed viewBox keeps pointer coordinates aligned as the sheet resizes.
  const svgNS = 'http://www.w3.org/2000/svg'
  const sheet = document.createElementNS(svgNS, 'svg')
  sheet.setAttribute('viewBox', '0 0 320 320')
  sheet.setAttribute('aria-label', 'Writing practice for ' + character)
  sheet.style.cssText = 'display:block;width:100%;height:auto;aspect-ratio:1;user-select:none'
  const guides = document.createElementNS(svgNS, 'path')
  guides.setAttribute('d', 'M0 160H320 M160 0V320 M0 0L320 320 M0 320L320 0')
  guides.setAttribute('stroke', '#8d9f91')
  guides.setAttribute('stroke-opacity', '.28')
  guides.setAttribute('stroke-dasharray', '4 5')
  sheet.append(guides)
  element.replaceChildren(sheet)

  const writer = new HanziWriter(sheet, {
    width: 320,
    height: 320,
    padding: 23,
    strokeColor: '#25382f',
    drawingColor: '#25382f',
    highlightColor: '#bc4b38',
    outlineColor: '#dfe3d9',
    showCharacter: true,
    showOutline: true,
    strokeAnimationSpeed: 1.3,
    delayBetweenStrokes: 180,
    strokeHighlightSpeed: 1.1,
    strokeFadeDuration: 130,
    drawingWidth: 6,
    charDataLoader: (char) => strokes[char],
  })

  const ready = writer.setCharacter(character)
  const total = strokes[character].strokes.length
  let nextStroke = 0
  let turn = 0
  let guide
  let destroyed = false

  async function start(mode) {
    const current = ++turn
    clearTimeout(guide)
    nextStroke = 0
    await ready
    if (destroyed || turn !== current) return
    writer.cancelQuiz()
    sheet.setAttribute(
      'aria-label',
      mode === 'write' ? 'Writing from memory' : 'Writing practice for ' + character,
    )
    if (mode === 'write') writer.hideOutline({ duration: 0 })
    else writer.showOutline({ duration: 0 })
    if (mode === 'watch') {
      sheet.style.touchAction = 'auto'
      return writer.animateCharacter()
    }
    sheet.style.touchAction = 'none'

    function prompt(mistake = false, backwards = false) {
      clearTimeout(guide)
      if (destroyed || turn !== current || nextStroke >= total) return
      onProgress?.({ mode, stroke: nextStroke + 1, total, mistake, backwards })
      // The built-in hint already animates a missed trace. Demonstrate each new stroke as well.
      if (mode === 'trace' && !mistake) {
        guide = setTimeout(() => writer.highlightStroke(nextStroke), 200)
      }
    }
    prompt()
    return writer.quiz({
      leniency: mode === 'trace' ? 1.35 : 1.1,
      showHintAfterMisses: mode === 'trace' ? 1 : 2,
      onCorrectStroke: ({ strokeNum }) => {
        nextStroke = strokeNum + 1
        prompt()
      },
      onMistake: ({ isBackwards }) => prompt(true, isBackwards),
      onComplete: ({ totalMistakes }) => {
        if (destroyed || turn !== current) return
        sheet.style.touchAction = 'auto'
        writer.cancelQuiz()
        onComplete?.({ mistakes: totalMistakes, mode })
      },
    })
  }

  return {
    watch: () => start('watch'),
    trace: () => start('trace'),
    write: () => start('write'),
    hint() {
      clearTimeout(guide)
      if (!destroyed && nextStroke < total) {
        return writer.highlightStroke(nextStroke)
      }
    },
    destroy() {
      clearTimeout(guide)
      destroyed = true
      writer.cancelQuiz()
      writer.pauseAnimation()
      writer.target.releaseEvents()
      sheet.remove()
    },
  }
}
