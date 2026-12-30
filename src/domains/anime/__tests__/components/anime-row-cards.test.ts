/**
 * Episode, related and gallery cards on the shared card patterns.
 *
 * @module domains/anime/__tests__/components/anime-row-cards
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(
    join(process.cwd(), 'src/domains/anime/components', path),
    'utf8'
  )

describe('episode card', () => {
  const card = read('anime-episodes/episode-card.astro')

  it('takes the shared tile art, title and meta', () => {
    for (const name of ['card-tile', 'card-frame', 'card-art', 'card-title'])
      expect(card).toContain(name)
    expect(card).toContain('card-meta')
    expect(card).toContain('card-chip card-chip-end')
  })

  it('keeps a neutral progress line and the hooks scripts read', () => {
    expect(card).not.toContain('bg-editorial-accent')
    for (const hook of ['data-continue-bar', 'data-continue-fill'])
      expect(card).toContain(hook)
    expect(card).toContain('data-spoiler="thumb"')
    expect(card).toContain('data-spoiler="title"')
    expect(card).toContain('data-episode=')
    expect(card).toContain('<ComingSoon')
  })
})

describe('related rows', () => {
  it('lead the meta line with the relation', () => {
    const rows = read('anime-related/related-rows.astro')

    expect(rows).toContain('<SearchListRow')
    expect(rows).not.toContain('subtitle')
  })

  it('files the relation as the one line under each poster', () => {
    const grid = read('anime-related/anime-related.astro')

    expect(grid).toContain(
      '<p class="card-meta">{catalogLabel(catalog, relation)}</p>'
    )
    expect(grid).toContain('[&_[data-card-part=meta]]:hidden')
  })
})

describe('gallery tile', () => {
  const tile = read('anime-media-gallery/media-tile.astro')

  it('cuts pixel corners and puts the label below the art', () => {
    expect(tile).toContain('var(--card-pixels)')
    expect(tile).toContain('card-meta')
    expect(tile).not.toContain('plate-label')
    expect(tile).not.toContain('from-scrim')
  })
})
