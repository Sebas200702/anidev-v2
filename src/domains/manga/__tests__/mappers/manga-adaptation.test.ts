import { mapMangaAdaptation } from '@manga/mappers/manga-adaptation'
import { describe, expect, it } from 'vitest'

describe('mapMangaAdaptation', () => {
  it('pairs several adaptations into ranges over the volumes', () => {
    const view = mapMangaAdaptation(
      'Vol 1, Chap 0-1 (1997)\nSkips Chap 0-2 to 0-8\nVol 16, Chap 119 (2016 EP2)',
      'Vol 13, Chap 87 Page 15 (1997)\nVol 29, Chap 249 (2017)\nAll change/skip material'
    )
    expect(view).toEqual({
      kind: 'ranges',
      volumes: 29,
      footnote: 'All change/skip material',
      ranges: [
        {
          label: '1997',
          start: { volume: 1, chapter: 'Chap 0-1' },
          end: { volume: 13, chapter: 'Chap 87 Page 15' },
          note: 'Skips Chap 0-2 to 0-8',
          left: 0,
          width: 44.8,
        },
        {
          label: '2016 EP2 → 2017',
          start: { volume: 16, chapter: 'Chap 119' },
          end: { volume: 29, chapter: 'Chap 249' },
          left: 51.7,
          width: 48.3,
        },
      ],
    })
  })

  it('keeps a single adaptation as published', () => {
    expect(
      mapMangaAdaptation(
        'Vol 1, Chap 1',
        'Vol 7, Chap 33 Page 30 (As of 3rd Stage)'
      )
    ).toEqual({
      kind: 'raw',
      starts: ['Vol 1, Chap 1'],
      ends: ['Vol 7, Chap 33 Page 30 (As of 3rd Stage)'],
    })
  })

  it('keeps lines that do not pair up', () => {
    expect(
      mapMangaAdaptation('Chapter 1 / Chapter 4', 'Vol 2, Chap 9')?.kind
    ).toBe('raw')
  })

  it('is absent without either text', () => {
    expect(mapMangaAdaptation(null, '  ')).toBeUndefined()
  })
})
