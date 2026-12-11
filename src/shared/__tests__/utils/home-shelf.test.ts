/**
 * Tests for the home shelf theme description.
 *
 * @module shared/__tests__/utils/home-shelf
 */
import { describeShelfTheme } from '@utils/home-shelf'
import { describe, expect, it } from 'vitest'

describe('describeShelfTheme', () => {
  it('names a genre shelf with its kanji and era', () => {
    expect(
      describeShelfTheme('anime', {
        genre: 'Romance',
        yearFrom: 2013,
        yearTo: 2019,
      })
    ).toEqual({
      title: 'Popular Romance anime',
      detail: '2013–2019',
      kanji: '恋愛',
    })
  })

  it('names a theme-type shelf with an open era', () => {
    expect(
      describeShelfTheme('music', { format: 'OP', yearFrom: 2020 })
    ).toEqual({
      title: 'Popular anime openings',
      detail: '2020–Now',
      kanji: 'オープニング',
    })
  })

  it('falls back to the catalog name and the generic kanji', () => {
    expect(describeShelfTheme('manga', {})).toEqual({
      title: 'Popular manga',
      detail: undefined,
      kanji: '人気',
    })
  })
})
