/**
 * Tests for {@link mapWatchOrderEntries}.
 *
 * @module domains/anime/__tests__/mappers/anime-watch-order-mapper
 * @remarks
 * The watch order labels each entry by its premiere (`Spring 2014`) so two
 * entries with near-identical names (Part 3 of 2014 and of 2015) stay apart.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ entity_id, size }: { entity_id: number; size: string }) =>
    `/media/anime/${entity_id}/poster/${size}`,
}))

const { mapWatchOrderEntries, getPremieredLabel } = await import(
  '@anime/mappers/anime-watch-order'
)

const row = (overrides: Record<string, unknown> = {}) => ({
  malId: 20899,
  title: 'JoJo no Kimyou na Bouken Part 3: Stardust Crusaders',
  titleEnglish: "JoJo's Bizarre Adventure: Stardust Crusaders",
  titleJapanese: 'ジョジョの奇妙な冒険 スターダストクルセイダース',
  type: 'TV',
  episodes: 24,
  status: 'Finished Airing',
  year: 2014,
  season: 'spring',
  airedFrom: new Date('2014-04-05T00:00:00Z'),
  ...overrides,
})

describe('getPremieredLabel', () => {
  it('joins the capitalized season and the year', () => {
    expect(
      getPremieredLabel({ season: 'spring', year: 2014, airedFrom: null })
    ).toBe('Spring 2014')
  })

  it('falls back to the year alone', () => {
    expect(
      getPremieredLabel({ season: null, year: 2015, airedFrom: null })
    ).toBe('2015')
  })

  it('derives the year from the air date when the year is missing', () => {
    expect(
      getPremieredLabel({
        season: null,
        year: null,
        airedFrom: '2015-01-10T00:00:00Z',
      })
    ).toBe('2015')
  })

  it('is null when nothing dates the entry', () => {
    expect(
      getPremieredLabel({ season: null, year: null, airedFrom: null })
    ).toBeNull()
  })
})

describe('mapWatchOrderEntries', () => {
  it('numbers entries in order and links each to its detail page', () => {
    const entries = mapWatchOrderEntries(
      [
        row(),
        row({
          malId: 26055,
          title:
            'JoJo no Kimyou na Bouken Part 3: Stardust Crusaders 2nd Season',
          titleEnglish: null,
          titleJapanese: null,
          season: 'winter',
          year: 2015,
          airedFrom: new Date('2015-01-10T00:00:00Z'),
        }),
      ],
      26055
    )

    expect(entries).toEqual([
      {
        position: 1,
        malId: 20899,
        title: 'JoJo no Kimyou na Bouken Part 3: Stardust Crusaders',
        titleEnglish: "JoJo's Bizarre Adventure: Stardust Crusaders",
        titleJapanese: 'ジョジョの奇妙な冒険 スターダストクルセイダース',
        type: 'TV',
        episodes: 24,
        status: 'Finished Airing',
        premiered: 'Spring 2014',
        smallImageUrl: '/media/anime/20899/poster/small',
        href: '/anime/20899/jojo-no-kimyou-na-bouken-part-3-stardust-crusaders',
        isCurrent: false,
      },
      {
        position: 2,
        malId: 26055,
        title: 'JoJo no Kimyou na Bouken Part 3: Stardust Crusaders 2nd Season',
        titleEnglish: null,
        titleJapanese: null,
        type: 'TV',
        episodes: 24,
        status: 'Finished Airing',
        premiered: 'Winter 2015',
        smallImageUrl: '/media/anime/26055/poster/small',
        href: '/anime/26055/jojo-no-kimyou-na-bouken-part-3-stardust-crusaders-2nd-season',
        isCurrent: true,
      },
    ])
  })

  it('drops a type the catalog marks Unknown and an English title equal to the main one', () => {
    const [entry] = mapWatchOrderEntries(
      [row({ type: 'Unknown', titleEnglish: row().title })],
      1
    )
    expect(entry.type).toBeNull()
    expect(entry.titleEnglish).toBeNull()
  })

  it('emits data-title-en and data-title-ja in watch-order-list.astro', () => {
    const source = readFileSync(
      resolve(
        process.cwd(),
        'src/domains/anime/components/anime-watch-order/watch-order-list.astro'
      ),
      'utf8'
    )
    expect(source).toContain('data-title-en={entry.titleEnglish || undefined}')
    expect(source).toContain('data-title-ja={entry.titleJapanese || undefined}')
  })
})
