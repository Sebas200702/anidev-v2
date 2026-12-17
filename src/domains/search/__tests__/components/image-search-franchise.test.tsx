/**
 * Franchise-first display of an image search result (S25).
 *
 * @module domains/search/__tests__/components/image-search-franchise
 */
import { ImageSearchResults } from '@search/components/search-bar/image-search/image-search-results'
import {
  imageSearchCandidatesFixture,
  imageSearchConfidentFixture,
  imageSearchExactSequelFixture,
  imageSearchFranchiseEntryFixture,
  imageSearchFranchiseLikelyFixture,
  imageSearchFranchiseUnsureFixture,
} from '@search/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const render = (result: Parameters<typeof ImageSearchResults>[0]['result']) =>
  renderToStaticMarkup(<ImageSearchResults result={result} />)

describe('ImageSearchResults, franchise answer', () => {
  it('shows the primary entry as the answer and no "choose one" framing', () => {
    const html = render(imageSearchFranchiseUnsureFixture)
    expect(html).toContain('href="/anime/34572/black-clover"')
    expect(html).not.toContain('Pick the right one')
    expect(html).not.toContain('appears under several anime')
  })

  it('says the image belongs to the series when the entry is unknown', () => {
    const html = render(imageSearchFranchiseUnsureFixture)
    expect(html).toContain('This image belongs to the')
    expect(html).toContain('Black Clover')
    expect(html).not.toContain('This image is from')
  })

  it('names the image entry when it is confident', () => {
    const html = render(imageSearchFranchiseEntryFixture)
    expect(html).toContain('This image is from')
    expect(html).toContain('Black Clover 2nd Season')
    expect(html).not.toContain('This image belongs to the')
  })

  it('tags no entry when nothing points at one', () => {
    const html = render(imageSearchFranchiseUnsureFixture)
    expect(html).toContain('Watch order')
    expect(html).not.toContain('Likely this image')
  })

  it('lists the watch order chronologically with the probable entry tagged', () => {
    const html = render(imageSearchFranchiseLikelyFixture)
    expect(html).toContain('Watch order')
    const at = (t: string) => html.indexOf(`>${t}<`)
    expect(at('Black Clover')).toBeLessThan(
      at('Black Clover: Sword of the Wizard King')
    )
    expect(at('Black Clover: Sword of the Wizard King')).toBeLessThan(
      at('Black Clover 2nd Season')
    )
    expect(html.match(/Likely this image/g)).toHaveLength(1)
  })

  it('keeps the feedback actions and hides the per-row picks by default', () => {
    const html = render(imageSearchFranchiseUnsureFixture)
    expect(html).toContain('Correct')
    expect(html).toContain('Not this anime')
    expect(html).not.toContain('This one')
  })

  it('offers a collapsed "Know which one it is?" action', () => {
    const html = render(imageSearchFranchiseUnsureFixture)
    expect(html).toContain('Know which one it is?')
    expect(html).toContain('aria-expanded="false"')
  })

  it('says "Series match" instead of "Low confidence" and keeps the layer chip', () => {
    const html = render(imageSearchFranchiseUnsureFixture)
    expect(html).toContain('Series match')
    expect(html).not.toContain('Low confidence')
    expect(html).toContain('Layer:')
  })

  it('keeps "Low confidence" for answers without a franchise block', () => {
    expect(render(imageSearchCandidatesFixture)).toContain('Low confidence')
  })

  it('an exact sequel keeps its row and adds the start-with line', () => {
    const html = render(imageSearchExactSequelFixture)
    expect(html).toContain('Part of')
    expect(html).toContain('Start with')
    expect(html).toContain('href="/anime/34572/black-clover"')
    expect(html).not.toContain('Watch order')
  })

  it('without franchise the render is unchanged', () => {
    expect(render(imageSearchConfidentFixture)).not.toContain('Watch order')
    expect(render(imageSearchConfidentFixture)).not.toContain('Part of')
    expect(render(imageSearchCandidatesFixture)).toContain('Pick the right one')
  })
})
