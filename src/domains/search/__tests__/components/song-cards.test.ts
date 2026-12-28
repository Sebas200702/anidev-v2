/**
 * Song tile and row on the shared card base.
 *
 * @module domains/search/__tests__/components/song-cards
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getSongMetaLine } from '@search/components/search-song-card/helpers'

const src = join(process.cwd(), 'src')
const read = (path: string) =>
  existsSync(join(src, path)) ? readFileSync(join(src, path), 'utf8') : ''
const parts = 'domains/search/components'
const tile = read(`${parts}/search-song-tile/search-song-tile.astro`)
const row = read(`${parts}/search-song-card/search-song-card.astro`)
const styles = read('styles/song-card.css') + read('styles/song-row.css')

describe('song meta line', () => {
  it('leads with the theme line, then the artist and the anime', () => {
    expect(
      getSongMetaLine({
        subtitle: 'Linked Horizon',
        badge: 'OP',
        meta: '',
        metaLines: ['Shingeki no Kyojin', 'Opening 1'],
      })
    ).toBe('Opening 1 · Linked Horizon · Shingeki no Kyojin')
  })

  it('words the OP or ED badge when the row carries no theme line', () => {
    expect(
      getSongMetaLine({ subtitle: 'Yui', badge: 'ED', meta: 'Ending Story' })
    ).toBe('Ending · Yui · Ending Story')
  })

  it('leaves out what the row does not have', () => {
    expect(getSongMetaLine({ meta: '' })).toBe('')
  })
})

describe('song tile', () => {
  it('is the shared tile with the record behind a square cover', () => {
    expect(tile).toContain('<CardTile')
    expect(tile).toContain('shape="square"')
    expect(tile).toContain('song-tile')
    expect(tile).toContain('<CardNoImage />')
  })

  it('keeps play, preview, queue, stores and the song page link', () => {
    for (const part of [
      '<SongPlay',
      '<PreviewButton',
      '<QueueAddButton',
      '<SongStoresMenu',
      'titleHref={row.href}',
      'data-preview-card',
      'data-theme-time',
    ])
      expect(tile).toContain(part)
  })
})

describe('song row', () => {
  it('is the shared neutral row with a square cover', () => {
    expect(row).toContain('<CardRow')
    expect(row).toContain('thumb="square"')
    expect(row).toContain('titleHref={row.href}')
  })

  it('always draws the three dots, disabled without store links', () => {
    expect(row).not.toContain('stores.length > 0')
    expect(row).toContain('<SongStoresMenu')
  })

  it('has touch targets of 44px and no motion of its own', () => {
    expect(styles).toContain('44px')
    expect(styles).not.toMatch(/animation|transition|@keyframes/)
  })

  it('hides the dots without links on a narrow cover', () => {
    expect(read('styles/song-card.css')).toMatch(
      /@container[\s\S]*\[aria-label="No store links"\]\s*\{\s*display: none/
    )
  })
})
