import { strict as assert } from 'node:assert'
import { readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import { allLines, builtIns, examPapers, scripts, studioCatalog } from '../public/exam-scripts.js'
import { coverage, hasTake, setRecordings } from '../public/exam-recordings.js'

test('every exam turn has a unique recording script and matching fallback', () => {
  const catalog = studioCatalog()
  assert.equal(examPapers.length, 15)
  assert.equal(scripts.size, 325)
  assert.equal(allLines.length, 622)
  assert.equal(Object.keys(catalog).length, 622)
  for (const [question, lines] of scripts) {
    lines.forEach(({ id, hanzi, pinyin, english, version, role, context, tokens }, i) => {
      assert.equal(id, question + '-' + (i + 1))
      assert.equal(context[i], hanzi)
      assert.equal(
        tokens.join('').replace(/~\d+/g, ''),
        hanzi.replace(/[^\p{Script=Han}]/gu, ''),
        id,
      )
      assert.ok(pinyin && english, id)
      assert.ok(['A', 'B', 'N'].includes(role))
      assert.match(version, /^[a-f0-9]{8}$/)
      assert.equal(catalog[id].tokens, undefined)
    })
  }
  assert.deepEqual(
    ['A', 'B', 'N'].map((r) => allLines.filter((l) => l.role === r).length),
    [150, 150, 322],
  )
  const pilot = examPapers.filter((p) => p.number === 1).flatMap((p) => p.lines)
  assert.equal(pilot.length, 89)
  assert.equal(pilot.filter((l) => !l.builtIn).length, 87)
})

test('the audition script matches both pilot papers, including the roles', () => {
  const demo = readFileSync('public/mandarin-demo.txt', 'utf8')
  const lines = demo.split(/\r?\n/).filter((v) => /^(h2-)?p1-q/.test(v))
  assert.equal(lines.length, 13)
  const questions = new Set()
  for (const line of lines) {
    const [id, role, hanzi] = line.split(/\s+/)
    const item = allLines.find((l) => l.id === id)
    questions.add(item.question)
    assert.equal(item.hanzi, hanzi)
    assert.equal(item.role, role)
  }
  assert.equal(questions.size, 7)
})

test('bundled recordings, releases and withdrawals count by line, not by paper', () => {
  const credits = readFileSync('VOICES.md', 'utf8')
  assert.equal(builtIns.size, 7)
  for (const [id, url] of builtIns) {
    assert.ok(studioCatalog()[id].builtIn)
    assert.ok(statSync('public' + url).size > 1024)
    assert.ok(credits.includes(url.split('/').at(-1)), id)
  }
  const counts = Array.from(scripts.keys(), coverage)
  assert.equal(counts.filter((c) => c.ready === c.total).length, 4)
  assert.equal(counts.filter((c) => c.ready > 0 && c.ready < c.total).length, 3)
  assert.equal(counts.filter((c) => !c.ready).length, 318)
  try {
    setRecordings({ 'p1-q11-1': 'r1' })
    assert.deepEqual(coverage('p1-q11'), { ready: 1, total: 2 })
    setRecordings({ 'p1-q11-1': 'r1', 'p1-q11-2': 'r2' })
    assert.deepEqual(coverage('p1-q11'), { ready: 2, total: 2 })
  } finally {
    setRecordings({})
  }
  assert.ok(!hasTake('p1-q11-1'))
  assert.ok(hasTake('p1-q1-1'))
})
