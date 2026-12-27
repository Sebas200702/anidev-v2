/**
 * Unit tests for the image fact line and the image empty-state copy (S27).
 *
 * @module domains/search/__tests__/components/search-image-fact
 */
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import {
  buildImageEmptyView,
  buildImageFact,
} from '@search/components/search-image-fact/view'
import { describe, expect, it } from 'vitest'

const card = (malId: number, title: string) =>
  ({ malId, title }) as ImageSearchResult['results'][0]

const result = (over: Partial<ImageSearchResult>): ImageSearchResult =>
  ({ results: [], confident: true, ...over }) as ImageSearchResult

describe('buildImageFact', () => {
  it('names the series when only the franchise is known', () => {
    const fact = buildImageFact(
      result({
        results: [card(1, 'Black Clover')],
        franchise: {
          name: 'Black Clover',
          primary: card(1, 'Black Clover'),
          imageEntry: null,
          watchOrder: [],
        },
      })
    )
    expect(fact).toEqual({
      lead: 'This image belongs to the Black Clover series',
    })
  })

  it('names the entry the image comes from', () => {
    const fact = buildImageFact(
      result({
        franchise: {
          name: 'F',
          primary: card(1, 'F'),
          imageEntry: { malId: 2, confident: true },
          watchOrder: [{ malId: 2, title: 'F: Movie' } as never],
        },
      })
    )
    expect(fact).toEqual({ lead: 'This image is from F: Movie' })
  })

  it('adds the episode and time of a scene match', () => {
    const fact = buildImageFact(
      result({
        results: [card(5, 'Frieren')],
        scene: { malId: 5, episode: 5, at: 754, similarity: 0.9 },
      })
    )
    expect(fact).toEqual({
      lead: 'This image is from Frieren',
      moment: 'EP 5 · 12:34',
    })
  })

  it.each([
    ['op', 'Opening'],
    ['ed', 'Ending'],
  ] as const)('tags a %s segment as %s', (segment, moment) => {
    const fact = buildImageFact(
      result({
        results: [card(5, 'Frieren')],
        scene: { malId: 5, segment, similarity: 0.9 },
      })
    )
    expect(fact?.moment).toBe(moment)
  })

  it('names the top result of a plain answer, hedged when not confident', () => {
    const results = [card(7, 'Bebop')]
    expect(buildImageFact(result({ results }))?.lead).toBe(
      'This image is from Bebop'
    )
    expect(buildImageFact(result({ results, confident: false }))?.lead).toBe(
      'Closest match for this image: Bebop'
    )
  })

  describe('an answer only a model supports', () => {
    const results = [card(7, 'Bebop')]
    const franchise = (confident: boolean) => ({
      name: 'Bebop',
      primary: card(1, 'Bebop'),
      imageEntry: { malId: 7, confident },
      watchOrder: [{ malId: 7, title: 'Bebop: Movie' } as never],
    })
    const lead = (over: Partial<ImageSearchResult>) =>
      buildImageFact(result({ layer: 'vision_llm', results, ...over }))?.lead

    it('is worded as a guess', () => {
      expect(lead({})).toBe('Closest match for this image: Bebop')
      expect(lead({ franchise: franchise(false) })).toBe(
        'Closest match for this image: Bebop: Movie'
      )
    })

    it('is stated when our cover confirmed the entry', () => {
      expect(lead({ franchise: franchise(true) })).toBe(
        'This image is from Bebop: Movie'
      )
    })
  })

  it('has nothing to say without matches', () => {
    expect(buildImageFact(result({}))).toBeNull()
  })
})

describe('buildImageEmptyView', () => {
  const id = `auto-${'d'.repeat(64)}`
  const state = {
    type: 'anime' as const,
    img: id,
    genre: [],
    status: [],
    format: [],
    page: 1,
  }

  it('tells an expired search to upload the image again', () => {
    expect(buildImageEmptyView(state, 0, true)).toMatchObject({
      title: 'This search expired',
      text: 'This search expired. Upload the image again.',
      actions: [],
    })
  })

  it('offers clearing filters and keeps the image', () => {
    const view = buildImageEmptyView({ ...state, genre: ['action'] }, 1, false)
    expect(view.actions[0]).toMatchObject({
      label: 'Clear filters',
      href: `/search/anime/img-${id}`,
    })
  })

  it('says the image matched nothing', () => {
    expect(buildImageEmptyView(state, 0, false).title).toBe(
      'No matches for this image'
    )
  })
})
