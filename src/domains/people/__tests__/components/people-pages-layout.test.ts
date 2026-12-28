/**
 * Layout of the character, staff and artist pages against their board: section
 * order, the lead slot, the four-column grid and the card lines.
 *
 * @module domains/people/__tests__/components/people-pages-layout
 * @remarks `.astro` files are read as source: the runner does not render them.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ENTITY_CARD_GRID,
  ENTITY_CARD_GRID_WIDE,
} from '@components/entity-page/constants'
import { getWorkCardMeta } from '@people/components/work-card/helpers'
import { PEOPLE_OVERVIEW_LIMITS } from '@people/page-constants'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(resolve(process.cwd(), 'src', path), 'utf8')
const PEOPLE = 'domains/people/components'

describe('character overview order', () => {
  it('is voice actors, then appearances', () => {
    const panel = read(`${PEOPLE}/character-details/panel.astro`)
    expect(panel.indexOf('<VoiceActors')).toBeLessThan(
      panel.indexOf('id="appearances"')
    )
  })
})

describe('the section the information card follows on phones', () => {
  it.each([
    `${PEOPLE}/character-details/character-details`,
    `${PEOPLE}/person-details/person-details`,
    'domains/music/components/artist-details/artist-details',
  ])('%s gives it to the lead slot', (file) => {
    const source = read(`${file}.astro`)
    expect(source).toContain('slot="lead"')
    expect(source).toContain('hasLead={hasLead}')
  })

  it('comes before the card in the page', () => {
    const page = read('shared/components/entity-page/entity-page.astro')
    const lead = page.indexOf('<slot name="lead"')
    expect(lead).toBeGreaterThan(-1)
    expect(lead).toBeLessThan(page.indexOf('<slot name="aside"'))
  })
})

describe('card grids', () => {
  it('are four wide on people pages and five on company pages', () => {
    expect(ENTITY_CARD_GRID).toContain('@2xl:grid-cols-4')
    expect(ENTITY_CARD_GRID_WIDE).toContain('@2xl:grid-cols-5')
  })

  it.each([
    'studio-page/studio-page',
    'magazine-page/magazine-page',
    'producer-works/producer-works',
  ])('%s keeps five', (file) => {
    const source = read(`domains/producer/components/${file}.astro`)
    expect(source).toContain('ENTITY_CARD_GRID_WIDE')
  })
})

describe('overview previews', () => {
  it('fill two rows of four', () => {
    const { appearances, voices, roles } = PEOPLE_OVERVIEW_LIMITS
    expect([appearances, voices, roles]).toEqual([8, 8, 8])
  })

  it('keep four on phones where View all covers the rest', () => {
    const panel = read(`${PEOPLE}/person-details/panel.astro`)
    expect(panel).toContain('PHONE_PREVIEW_CLASS')
  })
})

describe('work card line', () => {
  it('says the medium, then the role', () => {
    expect(getWorkCardMeta({ medium: 'manga', role: 'Main' })).toBe(
      'Manga · Main'
    )
  })
})

describe('artist overview without songs', () => {
  it('draws no empty Songs section', () => {
    const source = read(
      'domains/music/components/artist-details/artist-songs.astro'
    )
    expect(source).toContain('!(tabHref && rows.length === 0)')
  })
})
