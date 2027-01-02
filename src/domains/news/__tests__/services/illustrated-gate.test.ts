/** Pictures and catalog lists are added after the doubts have their blocks. */
import { describe, expect, it, vi } from 'vitest'
import { material, twoOutlets } from '@news/__tests__/utils/story-material'
import { prepare } from '@news/services/composer/gate'
import type { NewsDraft } from '@news/types'
import { buildStoryInput } from '@news/utils/story-input'

const context = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/repositories/news-draft', () => ({
  newsDraftRepository: { publishedToday: async () => 0 },
}))
vi.mock('@news/services/lit-artwork', () => ({
  litArtwork: async (images: unknown) => images,
}))
vi.mock('@news/services/news-artwork', () => ({
  newsArtworkService: {
    options: async () =>
      [1, 2, 3].map((id) => ({ id, type: 'banner', url: `/${id}` })),
    context,
  },
}))

const story = {
  id: 7,
  type: 'announcement',
  shown: 'f',
  facts: 'f',
  signals: material().signals,
  links: [{ type: 'anime', id: 10, confidence: 0.9, isMain: true }],
  article: null,
}
const found = buildStoryInput(material({ signals: twoOutlets() }))
const read = {
  built: { ...found, events: ['premiere'] },
  sources: null,
  isSuspicious: false,
} as never
const paragraph = (text: string) => ({ type: 'paragraph' as const, text })
const written: NewsDraft = {
  title: 'Sousou no Frieren premieres',
  standfirst: '',
  body: [paragraph('One.'), paragraph('Two has a flag.')],
  composedBy: 'model',
  modelName: 'gemini/flash',
  checkFlags: [{ kind: 'name', text: 'flag', block: 1 }],
}

const HELD = {
  synopsis: 'An elf outlives her friends.',
  previous: [],
  announced: null,
  cast: [],
  staff: [],
  holds: { songs: [] },
}

describe('an illustrated draft', () => {
  it('keeps each doubt on its paragraph', async () => {
    context.mockResolvedValue(HELD)
    const { draft } = await prepare(story as never, read, written, 'recompose')

    expect(draft.body).toEqual([
      ...written.body,
      { type: 'catalog', section: 'synopsis' },
      { type: 'artwork', place: 'opening', mediaId: 1 },
      { type: 'artwork', place: 'inline', mediaId: 2 },
    ])
    expect(draft.checkFlags).toEqual(written.checkFlags)
  })

  it('goes without lists when the catalog cannot be read', async () => {
    context.mockRejectedValue(new Error('down'))
    const { draft } = await prepare(story as never, read, written, 'recompose')

    expect(draft.body.some((b) => b.type === 'catalog')).toBe(false)
    expect(draft.body.some((b) => b.type === 'artwork')).toBe(true)
  })

  it.each([
    ['an entry nobody confirmed', 0.85, 'Frieren sets a date'],
    ['live-action news', 1, 'Live-Action Frieren Film to Stream on Netflix'],
    ['news of a game', 1, 'Frieren Game Unveils Opening Sequence'],
  ])('has pictures but no lists for %s', async (_, confidence, title) => {
    context.mockResolvedValue(HELD)
    const now = {
      ...story,
      signals: story.signals.map((signal) => ({ ...signal, title })),
      links: [{ ...story.links[0], confidence }],
    }
    const { draft } = await prepare(now as never, read, written, 'recompose')

    expect(draft.body.some((b) => b.type === 'catalog')).toBe(false)
    expect(draft.body.some((b) => b.type === 'artwork')).toBe(true)
  })
})
