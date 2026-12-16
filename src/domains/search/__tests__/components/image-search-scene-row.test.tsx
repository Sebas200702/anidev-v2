/**
 * The scene-index answer (S21) shows episode and timestamp on its result row.
 *
 * @module domains/search/__tests__/components/image-search-scene-row
 */
import { ImageSearchResults } from '@search/components/search-bar/image-search/image-search-results'
import { formatSceneMoment } from '@search/components/search-bar/image-search/format'
import {
  imageSearchConfidentFixture,
  imageSearchSceneIndexFixture,
} from '@search/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

describe('formatSceneMoment', () => {
  it('writes the episode and the m:ss time', () => {
    expect(formatSceneMoment({ episode: 5, at: 754 })).toBe('EP 5 · 12:34')
  })

  it('pads the seconds', () => {
    expect(formatSceneMoment({ episode: 12, at: 61 })).toBe('EP 12 · 1:01')
  })
})

describe('ImageSearchResults, scene answer', () => {
  it('shows episode + time on the answering anime row', () => {
    const html = renderToStaticMarkup(
      <ImageSearchResults result={imageSearchSceneIndexFixture} />
    )
    expect(html).toContain('EP 5 · 12:34')
    expect(html).toContain('Scene index')
  })

  it('shows no episode chip on a result without scene metadata', () => {
    const html = renderToStaticMarkup(
      <ImageSearchResults result={imageSearchConfidentFixture} />
    )
    expect(html).not.toMatch(/EP \d+ · /)
  })
})
