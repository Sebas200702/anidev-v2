import { describe, expect, it } from 'vitest'
import { getDetailSections } from '@anime/components/anime-details/helpers'
import {
  animeCharactersFixture,
  animeEpisodesFixture,
  animeFullFixture,
  animeMediaFixture,
  animeRelatedFixture,
  animeStaffFixture,
} from '@anime/fixtures'

const fullInput = {
  full: animeFullFixture,
  episodes: animeEpisodesFixture,
  characters: animeCharactersFixture,
  staff: animeStaffFixture,
  media: animeMediaFixture,
  related: animeRelatedFixture,
}

const ids = (input: Parameters<typeof getDetailSections>[0]) =>
  getDetailSections(input).map(({ id }) => id)

describe('getDetailSections', () => {
  it('lists every section in page order when all data is present', () => {
    expect(getDetailSections(fullInput)).toEqual([
      { id: 'overview', label: 'Overview' },
      { id: 'episodes', label: 'Episodes' },
      { id: 'characters', label: 'Characters' },
      { id: 'staff', label: 'Staff' },
      { id: 'music', label: 'Music' },
      { id: 'media', label: 'Media' },
      { id: 'related', label: 'Related' },
    ])
  })

  it('drops sections whose source failed (null)', () => {
    expect(
      ids({
        ...fullInput,
        episodes: null,
        characters: null,
        staff: null,
        media: null,
        related: null,
      })
    ).toEqual(['overview', 'music'])
  })

  it('keeps only overview when every source is empty', () => {
    const full = {
      ...animeFullFixture,
      synopsis: '  ',
      music: { openings: [], endings: [] },
    }
    expect(
      ids({
        full,
        episodes: null,
        characters: [],
        staff: [],
        media: [],
        related: [],
      })
    ).toEqual(['overview'])
  })
})
