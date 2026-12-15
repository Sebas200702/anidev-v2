/**
 * Publication rows of the manga detail aside (batch metadata catalog).
 *
 * @module domains/manga/__tests__/utils/manga-publication-rows
 */
import { buildPublicationRows } from '@manga/utils/manga-detail-view'
import { describe, expect, it } from 'vitest'

const base = {
  latestChapter: '232.00',
  latestChapterAt: '2026-03-24',
  finalVolume: 24,
  totalChapters: 232,
  licensed: true,
  scanlationCompleted: true,
  animeStart: 'Vol 1, Chap 1 (S1)',
  animeEnd: 'Vol 5, Chap 38 (S1)',
  publishers: [
    { name: 'Shueisha', type: 'Original' },
    { name: 'Viz', type: 'English' },
    { name: 'MANGA Plus', type: 'English' },
    { name: 'Norma Editorial', type: 'Other' },
  ],
  magazines: ['Shuukan Shounen Jump'],
}

describe('buildPublicationRows', () => {
  it('renders latest chapter, publishers and the anime range', () => {
    expect(buildPublicationRows(base)).toEqual([
      { label: 'Latest chapter', value: 'Ch. 232 · Mar 24, 2026' },
      { label: 'Publisher', value: 'Shueisha' },
      { label: 'English', value: 'Viz, MANGA Plus' },
      {
        label: 'Anime covers',
        value: 'Vol 1, Chap 1 (S1) → Vol 5, Chap 38 (S1)',
      },
    ])
  })

  it('leaves unknown values out', () => {
    expect(
      buildPublicationRows({
        ...base,
        latestChapterAt: null,
        publishers: [],
        animeStart: null,
        animeEnd: null,
      })
    ).toEqual([{ label: 'Latest chapter', value: 'Ch. 232' }])
    expect(buildPublicationRows(undefined)).toEqual([])
  })
})
