import { strokes } from './strokes.js'

// Short, bounded vector answers. Store only normalized positions, no pointer IDs,
// pressure, timing or images. Twelve points per stroke keep notebook sizes small.
const distance = ([x, y], [a, b]) => Math.hypot(x - a, y - b)
const samples = 12
function resample(line) {
  const lengths = [0]
  for (let i = 1; i < line.length; i++) lengths.push(lengths[i - 1] + distance(line[i - 1], line[i]))
  let j = 1
  if (!lengths.at(-1)) return Array(samples).fill(line[0])
  return Array.from({ length: samples }, (_, i) => {
    const aim = (i * lengths.at(-1)) / (samples - 1)
    while (j < line.length - 1 && lengths[j] < aim) j++
    const w = (aim - lengths[j - 1]) / (lengths[j] - lengths[j - 1] || 1)
    return line[j].map((value, k) => line[j - 1][k] * (1 - w) + value * w)
  })
}
export const validInk = (v) => typeof v === 'string' && /^ink:(?:[a-f0-9]{48}){1,24}$/.test(v)
export function appendStroke(previous, points) {
  const base = validInk(previous) ? previous : 'ink:'
  if (!points.length || base.length >= 4 + 24 * 48) return previous
  const hex = (n) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return base + resample(points).flat().map(hex).join('')
}
/** @returns {number[][][]} */
export function pathsOf(value) {
  if (!validInk(value)) return []
  return value
    .slice(4)
    .match(/.{48}/g)
    .map((s) =>
      s.match(/.{4}/g).map((pair) => [parseInt(pair.slice(0, 2), 16), parseInt(pair.slice(2), 16)]),
    )
}
// Align the entire glyph, preserving aspect ratio and the relative positions
// of the strokes. Reversed, out-of-order or missing strokes should not pass.
function align(lines) {
  const points = lines.flat()
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.min(...ys)
  const w = Math.max(...xs) - x,
    h = Math.max(...ys) - y
  const size = Math.max(w, h, 1)
  return lines.map((line) => line.map(([a, b]) => [(a - x - w / 2) / size, (b - y - h / 2) / size]))
}
const models = new Map()
function modelFor(character) {
  if (!models.has(character)) {
    const lines = strokes[character].medians.map((line) => resample(line.map(([x, y]) => [x, -y])))
    models.set(character, align(lines))
  }
  return models.get(character)
}
function meanError(sketch, ideal) {
  let total = 0
  for (const [i, path] of sketch.entries()) {
    const model = ideal[i]
    const direction = (line) => line.at(-1).map((n, k) => n - line[0][k])
    const [x, y] = direction(path),
      [a, b] = direction(model)
    const length = Math.hypot(x, y),
      expected = Math.hypot(a, b)
    if (
      length < expected * 0.25 ||
      length > expected * 2 + 0.12 ||
      (expected > 0.12 && x * a + y * b < length * expected * 0.34)
    )
      return Infinity
    const error = path.reduce((sum, p, j) => sum + distance(p, model[j]), 0) / samples
    if (error > 0.32) return Infinity
    total += error
  }
  return total / sketch.length
}

export function matchesInk(value, target) {
  const input = pathsOf(value)
  if (!input.length || strokes[target]?.medians.length !== input.length) return false
  const sketch = align(input)
  const error = meanError(sketch, modelFor(target))
  if (error >= 0.17) return false
  // Similar glyphs can share both stroke count and direction. Reject an answer
  // if it fits another course character substantially better than the target.
  if (error > 0.025) {
    for (const other in strokes) {
      if (other === target || strokes[other].medians.length !== input.length) continue
      if (meanError(sketch, modelFor(other)) < error * 0.7) return false
    }
  }
  return true
}
