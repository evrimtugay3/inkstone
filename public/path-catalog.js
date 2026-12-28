import { pathOne } from './path-one.js'
import { pathTwo } from './path-two.js'
import { words } from './lessons.js'
import { wordKey } from './levels.js'

export const courseWords = new Map(words.map((w) => [wordKey(w), w]))
const numbered = (rows, level) =>
  rows.map((lesson, i) => ({
    ...lesson,
    level,
    number: i + 1,
    key: level + '/' + (i + 1),
    reading: 'path-' + level + '-' + (i + 1),
  }))
/** @typedef {{title:string,goal:string,words:string[],grammar:string,lines:string[][],question:string,choices:string[],answer:number,writing:string,level:number,number:number,key:string,reading:string}} Unit */
/** @type {Unit[]} */
export const units = [...numbered(pathOne, 1), ...numbered(pathTwo, 2)]
export const pathReadings = new Map(units.map((u) => [u.reading, u]))
export const pathUrl = (key = '') => '#courses/path' + (key ? '/' + key : '')
export const chapters = units
  .filter((u) => u.number % 5 === 1)
  .map((first) => {
    const group = units.slice(units.indexOf(first), units.indexOf(first) + 5)
    const { level, number } = first
    const n = (number + 4) / 5
    const items = group.map((u) => ({
      key: u.key,
      level,
      label: 'Unit ' + u.number,
      title: u.title,
      goal: u.goal,
      units: [u],
      checkpoint: false,
    }))
    const range = 'Units ' + number + '–' + (number + 4)
    items.push({
      key: level + '/check-' + n,
      level,
      label: 'Checkpoint ' + n,
      title: range,
      goal: 'Review vocabulary, listening, grammar and reading across these five units.',
      units: group,
      checkpoint: true,
    })
    return { level, number: n, range, items }
  })
export const pathPages = chapters.flatMap((ch) => ch.items)
export const pageByKey = new Map(pathPages.map((p) => [p.key, p]))
/** @typedef {typeof pathPages[number]} PathPage */
