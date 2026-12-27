/** Who confirms the main claim, and what the catalog shows to be old. */
import { describe, expect, it } from 'vitest'
import { buildStoryInput, type CatalogContext } from '@news/utils/story-input'
import { material, signal } from './story-material'

const context = (over: Partial<CatalogContext['holds']>): CatalogContext => ({
  name: 'Foo',
  format: 'TV',
  studios: [],
  source: null,
  sourceTitle: null,
  genres: [],
  themes: [],
  demographics: [],
  previous: [],
  announced: null,
  cast: [],
  staff: [],
  holds: {
    status: 'upcoming',
    titles: ['Foo Season 2'],
    cast: ['Vera: Oka, Emi'],
    songs: [{ artist: 'Mei', song: 'Sky', slot: 'opening' }],
    trailerId: null,
    ...over,
  },
})
const built = (
  facts: object[],
  holds: Partial<CatalogContext['holds']> | null = null
) => {
  const base = material({
    signals: facts.map((over, index) =>
      signal({
        sourceName: `Outlet ${index}`,
        facts: { labelled: true, eventWork: 'Foo', eventSeason: '2', ...over },
      })
    ),
  })
  const [entry] = base.entries
  return buildStoryInput({
    ...base,
    entries: [{ ...entry, context: holds && context(holds) }],
  })
}
const cast = { events: ['cast'], cast: ['Vera: Emi Oka'] }

describe('the main claim', () => {
  it('waits when one outlet alone says it', () => {
    const { main } = built([cast])

    expect(main).toMatchObject({ isFound: true, isConfirmed: false })
    expect(main.why).toBe('Only Outlet 0 says it: cast: Emi Oka as Vera')
  })

  it('stands with a second outlet or with our entry of that season', () => {
    expect(built([cast, cast]).main.isConfirmed).toBe(true)
    expect(built([cast], {}).main.isConfirmed).toBe(true)
  })

  it.each<[string, Partial<CatalogContext['holds']>]>([
    ['a finished entry', { status: 'finished' }],
    ['the entry of another season', { titles: ['Foo Season 1'] }],
  ])('is old news when %s holds it', (_name, holds) => {
    const { main, claims } = built([cast], holds)

    expect(claims[0].novelty).toBe('background')
    expect(main.isFound).toBe(false)
    expect(main.why).toMatch(/only what is old.*Emi Oka/)
  })

  it('is not confirmed by the same song in another slot', () => {
    const songs = { events: ['music'], songs: ['Mei|Sky|ending'] }
    expect(built([songs], {}).main.isConfirmed).toBe(false)
  })

  it('is old for all once one outlet calls it known', () => {
    const known = { events: ['cast'], background: ['cast|Vera: Emi Oka'] }
    expect(built([cast, known]).main.isFound).toBe(false)
  })

  it('needs the same relation from both outlets', () => {
    const spinOff = { events: ['new-anime'], eventRelation: 'spin-off' }
    const story = built([spinOff, { events: ['new-anime'] }])
    expect(story.main.isConfirmed).toBe(false)
  })

  it('is not confirmed by a signal without labels', () => {
    const event = { events: ['new-season'] }
    const old = { ...event, labelled: undefined }
    expect(built([event, old]).main.isConfirmed).toBe(false)
    expect(built([event, event]).main.isConfirmed).toBe(true)
  })

  it('keeps what is unknown from the writer', () => {
    const open = { ...cast, unknown: ['cast|Otto: Jiro Abe'] }
    const { input } = built([open, cast])
    expect(JSON.stringify(input)).not.toContain('Jiro Abe')
  })
})
