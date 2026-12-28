import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(process.cwd(), 'src')
const read = (path: string) =>
  existsSync(join(src, path)) ? readFileSync(join(src, path), 'utf8') : ''
const styles = read('styles/card-patterns.css') + read('styles/card-row.css')
const rule = (selector: string) =>
  styles.match(new RegExp(`\\n\\${selector} \\{([^}]*)\\}`))?.[1] ?? ''
const animeCard = read('domains/anime/components/anime-card/anime-card.astro')
const bookCard = read(
  'domains/search/components/search-book-card/search-book-card.astro'
)
const listRow = read(
  'domains/search/components/search-list-row/search-list-row.astro'
)
const mediaRow = read('shared/components/media-row/media-row.astro')

describe('card base', () => {
  it('is loaded by the global style sheet', () => {
    for (const sheet of ['card-patterns', 'card-row'])
      expect(read('styles/global.css')).toContain(`"./${sheet}.css"`)
  })

  it('cuts pixel corners on large art and leaves small art plain', () => {
    expect(rule('.card-art')).toContain('clip-path: var(--card-pixels)')
    expect(rule('.card-thumb')).toContain('border-radius')
    expect(rule('.card-thumb')).not.toContain('clip-path')
  })

  it('has no motion', () => {
    expect(styles).not.toMatch(/animation|transition|@keyframes/)
  })
})

describe('catalog cards on the base', () => {
  it('draws anime and manga posters as tiles', () => {
    for (const card of [animeCard, bookCard]) {
      expect(card).toContain('<CardTile')
      expect(card).toContain('shape="chip"')
      expect(card).not.toContain('bg-editorial-accent')
    }
    expect(animeCard).toContain('anime-card')
    expect(bookCard).toContain('volume')
  })

  it('says "No image" on a tile without one, as the board draws it', () => {
    const noImage = read('shared/components/card-tile/card-no-image.astro')

    expect(noImage).toContain('<PixelEmblem name="tv"')
    expect(noImage).toContain('No image')
    for (const card of [animeCard, bookCard]) {
      expect(card).toContain('<CardNoImage />')
      expect(card).not.toContain('MediaPlaceholder')
    }
  })

  it('draws the list views as neutral rows', () => {
    for (const row of [listRow, mediaRow]) {
      expect(row).toContain('<CardRow')
      expect(row).not.toContain('bg-editorial-accent')
    }
  })
})
