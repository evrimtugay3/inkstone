import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  defaults,
  groups,
  favorites,
  moveFavorite,
  toggleFavorite,
  validQuickAccess,
  studyWeek,
} from '../public/home.js'
import { mergeNotebook } from '../public/merge.js'

test('an empty Quick access list stays empty and old notebooks receive their own copy', () => {
  assert.deepEqual(favorites([]), [])
  const items = favorites(undefined)
  items.pop()
  assert.deepEqual(favorites(undefined), ['cards', 'tones', 'write', 'dictation'])
  assert.equal(validQuickAccess(undefined), true)
  for (const bad of [
    null,
    {},
    'cards',
    ['cards', 'cards'],
    ['__proto__'],
    ['javascript:alert(1)'],
    ['#notebook'],
    [123],
  ]) {
    assert.equal(validQuickAccess(bad), false)
    assert.deepEqual(favorites(bad), defaults)
  }
  const ids = groups.flatMap(([, ...ids]) => ids)
  assert.equal(new Set(ids).size, ids.length)
  for (const id of ids) assert.ok(validQuickAccess([id]))
})

test('pinning and reordering preserve the other shortcuts and respect the six item limit', () => {
  const list = [...defaults, 'tests', 'classes']
  assert.deepEqual(toggleFavorite(list, 'reading'), list)
  assert.equal(validQuickAccess([...list, 'reading']), false)
  assert.deepEqual(toggleFavorite(list, 'classes'), [...defaults, 'tests'])
  assert.deepEqual(moveFavorite(list, 'cards', -1), list)
  assert.deepEqual(moveFavorite(list, 'classes', 1), list)
  assert.deepEqual(moveFavorite(list, 'cards', 1), [
    'tones',
    'cards',
    'write',
    'dictation',
    'tests',
    'classes',
  ])
  assert.deepEqual(toggleFavorite([], 'unknown'), [])
  assert.equal(list[0], 'cards')
})

test('ordering syncs alongside independent changes and concurrent reorders require conflict resolution', () => {
  const base = { log: [], saved: [], extra: [], reviews: {} }
  const local = { ...base, quickAccess: ['classes', 'cards'] }
  const remote = { ...base, saved: ['你'] }
  const both = mergeNotebook(base, local, remote)
  assert.deepEqual(both.saved, remote.saved)
  assert.deepEqual(both.quickAccess, local.quickAccess)
  assert.equal(mergeNotebook(base, local, { ...remote, quickAccess: ['cards', 'classes'] }), null)
  assert.deepEqual(mergeNotebook(local, local, { ...local, quickAccess: [] }).quickAccess, [])
})

test('activity counts attempts or completed readings once each day across leap days and month boundaries', () => {
  const totals = {
    '2028-02-28': { attempts: 1 },
    '2028-02-29': { attempts: 4 },
    '2028-03-01': { attempts: 0 },
  }
  const reads = { '2028-02-28': { a: 12000 }, '2028-03-01': { a: 0 }, '2028-03-04': { a: 12400 } }
  const { week, streak } = studyWeek('2028-03-02', totals, reads)
  assert.deepEqual(
    week.filter((x) => x.studied).map((x) => x.key),
    ['2028-02-28', '2028-02-29', '2028-03-01'],
  )
  assert.equal(week.length, 7)
  assert.equal(streak, 3)
  assert.equal(studyWeek('2028-03-03', totals, reads).streak, 0)
  assert.equal(studyWeek('2028-03-02', {}, {}).streak, 0)
  assert.equal(
    studyWeek('2029-01-01', { '2028-12-31': { attempts: 2 }, '2029-01-01': { attempts: 3 } })
      .streak,
    2,
  )
})
