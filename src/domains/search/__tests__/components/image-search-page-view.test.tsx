/**
 * Result page view of the image search (S26).
 *
 * @module domains/search/__tests__/components/image-search-page-view
 */
import { ImageSearchPageView } from '@search/components/image-search-page'
import {
  imageSearchConfidentFixture,
  imageSearchManyEntriesFixture,
  imageSearchSceneIndexFixture,
} from '@search/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

describe('ImageSearchPageView', () => {
  it('shows the expired state with the uploader when the result is gone', () => {
    const html = renderToStaticMarkup(
      <ImageSearchPageView result={null} id="abc" />
    )
    expect(html).toContain('This search expired. Upload the image again.')
    expect(html).toContain('type="file"')
  })

  it('summarizes the watch order behind a disclosure', () => {
    const html = renderToStaticMarkup(
      <ImageSearchPageView result={imageSearchManyEntriesFixture} id="abc" />
    )
    expect(html).toContain('+11 movies &amp; OVAs')
    expect(html).toContain('<details')
    expect(html).not.toMatch(/truncate[^"]*">One Piece: Special/)
    expect(html).toContain(
      'One Piece: Special Feature Number 11, With a Long Title'
    )
  })

  it('shows the scene moment on the answer', () => {
    const html = renderToStaticMarkup(
      <ImageSearchPageView result={imageSearchSceneIndexFixture} id="abc" />
    )
    expect(html).toMatch(/EP \d+ · /)
  })

  it('links the answer to its entry page', () => {
    const html = renderToStaticMarkup(
      <ImageSearchPageView result={imageSearchConfidentFixture} id="abc" />
    )
    expect(html).toContain('href="/anime/52991/')
  })
})
