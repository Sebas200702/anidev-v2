import { describe, expect, it } from 'vitest'
import { getDetailSections } from '@anime/components/anime-details/helpers'
import {
  animeCharactersFixture,
  animeFullFixture,
  animeMediaFixture,
  animeStaffFixture,
} from '@anime/fixtures'

const fullInput = {
  full: animeFullFixture,
  characters: animeCharactersFixture,
  staff: animeStaffFixture,
  media: animeMediaFixture,
}

const ids = (input: Parameters<typeof getDetailSections>[0]) =>
  getDetailSections(input).map(({ id }) => id)

describe('getDetailSections', () => {
  it('lists every section in page order when all data is present', () => {
    expect(getDetailSections(fullInput)).toEqual([
      { id: 'overview', label: 'Overview' },
      { id: 'characters', label: 'Characters' },
      { id: 'staff', label: 'Staff' },
      { id: 'music', label: 'Music' },
      { id: 'media', label: 'Media' },
      { id: 'related', label: 'Related' },
    ])
  })

  it('drops sections whose source failed (null)', () => {
    expect(
      ids({ ...fullInput, characters: null, staff: null, media: null })
    ).toEqual(['overview', 'music', 'related'])
  })

  it('drops sections whose data is empty', () => {
    const full = {
      ...animeFullFixture,
      synopsis: '  ',
      relations: [{ relation: 'Sequel', entry: [] }],
      music: { openings: [], endings: [] },
    }
    expect(ids({ full, characters: [], staff: [], media: [] })).toEqual([])
  })

  it('drops related when every entry lacks a title', () => {
    const full = {
      ...animeFullFixture,
      relations: [
        {
          relation: 'Sequel',
          entry: [
            { relatedId: 9, title: '', url: 'https://anidev.app/anime/9' },
          ],
        },
      ],
    }
    expect(ids({ ...fullInput, full })).not.toContain('related')
  })
})
