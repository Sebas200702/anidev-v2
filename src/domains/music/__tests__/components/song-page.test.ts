/**
 * Song page sections and order (boards `Song-page-*`).
 *
 * @module domains/music/__tests__/components/song-page
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(process.cwd(), 'src')
const read = (path: string) =>
  existsSync(join(src, path)) ? readFileSync(join(src, path), 'utf8') : ''
const page = read('pages/music/[id]/[...slug].astro')
const stores = read('domains/music/components/song-page/song-stores.astro')
const sections = read('domains/music/components/song-page/song-sections.astro')
const lead = read(
  'domains/music/components/song-themes-lead/song-themes-lead.astro'
)
const layout = read(
  'domains/player/components/player-page-layout/player-page-layout.astro'
)
const context = read(
  'domains/player/components/item-context/item-context.astro'
)
const entity = read(
  'domains/player/components/parent-entity-card/parent-entity-card.astro'
)
const aside = read(
  'domains/player/components/parent-entity-card/entity-aside.astro'
)
const path = read('shared/components/order-path/order-path.astro')

describe('song page', () => {
  it('puts its sections full width under the player, in board order', () => {
    const order = ['<ItemContext', '<OrderPath', '<ParentEntityCard'].map(
      (tag) => sections.indexOf(tag)
    )
    expect(page).toContain('slot="below"')
    expect(page).toContain('<SongSections')
    expect(order).toEqual([...order].toSorted((a, b) => a - b))
    expect(order[0]).toBeGreaterThan(-1)
    expect(layout).toContain("Astro.slots.has('below')")
  })

  it('draws the themes and the artist songs with the song tile', () => {
    expect(sections).toContain('component: SearchSongTile,')
    expect(sections).toContain('<SearchSongTile row={row}')
    expect(path).toContain('card.props(entry)')
    expect(entity).toContain('<EntityAside')
    expect(aside).toContain('class="button-tertiary')
  })

  it('links the song stores inside the item block', () => {
    expect(sections).toContain('<SongStores slot="actions"')
    expect(context).toContain('<slot name="actions" />')
    expect(stores).toContain('getSongStores')
    expect(stores).toContain('rel="noopener noreferrer"')
    expect(stores).toContain('min-h-11')
  })

  it('closes the anime block with one tertiary button at every width', () => {
    expect(lead).toContain('class="button-tertiary min-h-11')
    expect(lead).toContain('max-md:w-full')
    expect(lead).not.toContain('button-rule')
    expect(lead).toContain('h-26 w-18')
    expect(sections).not.toContain('SectionViewAll')
  })

  it('has no lyrics section, information card or closing CTA', () => {
    expect(page + sections).not.toMatch(/<\w*(Lyrics|InfoCard|ClosingCta)/)
  })
})
