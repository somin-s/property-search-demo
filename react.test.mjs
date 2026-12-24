import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { SearchProvider, useSearch } from './.build/SearchContext.js'

function Summary() {
  const { results, filters, isLoading } = useSearch()
  return h('span', null, isLoading ? 'Loading' : (filters.suburb ?? 'All suburbs') + ': ' + (results?.total ?? 0))
}

test('initial render has empty filters and no listings', () => {
  assert.equal(renderToStaticMarkup(h(SearchProvider, null, h(Summary))), '<span>All suburbs: 0</span>')
})

test('missing provider produces a clear error', () => {
  assert.throws(() => renderToStaticMarkup(h(Summary)), /SearchProvider/)
})
