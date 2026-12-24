import test from 'node:test'
import assert from 'node:assert/strict'
import * as model from './model.ts'

test('the first budget band accepts index zero', () => {
  assert.equal(model.paramsToFilters({ priceRangeIdx: '0' }).priceMax, 500000)
})

test('a boundary price belongs to only one band', () => {
  const homes = [{ id: 'A', suburb: 'Harbour', beds: 3, price: 500000 }]
  assert.equal(model.findHomes(homes, new URLSearchParams('priceRangeIdx=0')).length, 0)
  assert.equal(model.findHomes(homes, new URLSearchParams('priceRangeIdx=1&bedsMin=3')).length, 1)
})

test('listing IDs are trimmed and empty entries discarded', () => {
  assert.deepEqual(model.paramsToFilters({ ids: 'A, , B' }).ids, ['A', 'B'])
})
