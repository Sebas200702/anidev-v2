/** What the writer reads of a story read on its pages. */
import { describe, expect, it } from 'vitest'
import {
  buildStoryInput,
  type CatalogContext,
  mergeFacts,
  type ReportedFacts,
  type StoryEntry,
} from '@news/utils/story-input'
import { withinBudget } from '@news/utils/story-input/budget'
import { animeEntry, material, signal } from './story-material'

const animeContext = (over: Partial<CatalogContext>): CatalogContext => ({
  name: 'Sousou no Frieren',
  format: 'TV',
  studios: ['Madhouse'],
  source: 'Manga',
  sourceTitle: null,
  genres: ['Adventure'],
  themes: [],
  demographics: [],
  previous: [],
  announced: null,
  cast: [{ character: 'Frieren', actor: 'Atsumi Tanezaki' }],
  staff: [{ role: 'Director', name: 'Somebody Else' }],
  holds: {
    status: 'airing',
    titles: ['Sousou no Frieren'],
    cast: [],
    songs: [],
    trailerId: null,
  },
  ...over,
})

const read = (over: Partial<ReportedFacts> = {}): ReportedFacts => ({
  ...mergeFacts([signal()]),
  ...over,
})
const entry = (context: Partial<CatalogContext> = {}): StoryEntry =>
  animeEntry({ isMain: true, context: animeContext(context) })
const built = (facts: ReportedFacts, context = {}) =>
  buildStoryInput(material({ entries: [entry(context)] }), facts)
const catalog = (facts: ReportedFacts, context = {}) =>
  built(facts, context).input.catalog.map(({ text }) => text)
const premise = (facts: ReportedFacts, context = {}) =>
  catalog(facts, context).find((line) => line.startsWith('Premise of'))

const SYNOPSIS = 'An elf outlives her party. She sets out again.'

describe('the catalog lines of a story read on its pages', () => {
  it('bring the catalog back, without its cast or staff', () => {
    const lines = catalog(read())
    expect(lines).toContain('Type of Sousou no Frieren: TV.')
    expect(lines.join('\n')).toContain('Adapted from: manga.')
    expect(lines.join('\n')).not.toMatch(/Cast of|Director:/)
  })

  it('add the premise without its credits', () => {
    const synopsis = `${SYNOPSIS}\n\n[Written by MAL Rewrite]`
    expect(premise(read(), { synopsis })).toBe(
      `Premise of Sousou no Frieren: ${SYNOPSIS}`
    )
    expect(premise(read(), { synopsis: `${SYNOPSIS} (Source: ANN)` })).toBe(
      `Premise of Sousou no Frieren: ${SYNOPSIS}`
    )
  })

  it('cut the premise at a sentence end within 400 characters', () => {
    const synopsis = `${SYNOPSIS} ${'and '.repeat(120)}on.`
    expect(premise(read(), { synopsis })).toBe(
      `Premise of Sousou no Frieren: ${SYNOPSIS}`
    )
    expect(
      premise(read(), { synopsis: `${'a '.repeat(300)}.` })
    ).toBeUndefined()
  })

  it.each([
    'No synopsis available.',
    'No synopsis information has been added to this title.',
    'Unknown',
  ])('leave out the placeholder %s', (synopsis) => {
    expect(premise(read(), { synopsis })).toBeUndefined()
  })

  it.each([
    ['another work', { work: 'Other Show' }],
    ['a spin-off', { relation: 'spin-off' }],
  ])('give no premise for %s', (_, facts) => {
    expect(premise(read(facts), { synopsis: SYNOPSIS })).toBeUndefined()
  })

  it('leave out a catalog line that a fact already says', () => {
    const facts = read({ nativeTitle: 'Adapted from the manga of 2020' })
    expect(catalog(facts).join()).not.toContain('Adapted from')
  })

  it('give no premise to a story not read on its pages', () => {
    const { input } = buildStoryInput(
      material({ entries: [entry({ synopsis: SYNOPSIS })] })
    )
    expect(JSON.stringify(input.catalog)).not.toContain('Premise of')
  })
})

describe('the writer input', () => {
  it('holds up to 6,000 bytes, news first', () => {
    const lines = Array.from({ length: 40 }, () => 'word '.repeat(44))
    const { facts, catalog: context } = withinBudget(lines, ['Type: TV.'])
    const bytes = facts.map(({ id, text }) => `${id} ${text}\n`).join('')
    expect(bytes.length).toBeGreaterThan(5700)
    expect(bytes.length).toBeLessThanOrEqual(6000)
    expect(context.length).toBeLessThanOrEqual(1)
  })
})
