/**
 * Image search rows on the shared row pattern (board `Cards-final-3`).
 *
 * @module domains/search/__tests__/components/image-search-rows
 */
import { ImageSearchWatchRow } from '@search/components/search-bar/image-search/image-search-watch-row'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const entry = {
  malId: 52991,
  title: 'Sousou no Frieren',
  type: 'TV',
  year: 2023,
  season: null,
  episodes: 28,
  probable: false,
}

const row = (probable: boolean) =>
  renderToStaticMarkup(
    <ImageSearchWatchRow entry={{ ...entry, probable }} position={1} />
  )

describe('ImageSearchWatchRow', () => {
  it('is a neutral row that marks the likely entry', () => {
    expect(row(false)).toContain('card-row')
    expect(row(false)).not.toContain('data-state="current"')
    expect(row(true)).toContain('data-state="current"')
    expect(row(true)).toContain('Likely this image')
  })
})
