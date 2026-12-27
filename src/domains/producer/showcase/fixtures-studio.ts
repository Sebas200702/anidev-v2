/**
 * A studio page with every profile field known.
 *
 * @module domains/producer/showcase/fixtures-studio
 * @remarks Showcase fixture and sample payload of the cache shape guard.
 */
import { animeCardFixture } from '@anime/fixtures'
import { MediaSize } from '@media/types/media-types'
import type { StudioPage } from '@producer/services/producer-studio'

export const studioPageFixture: StudioPage = {
  malId: 14,
  name: 'Sunrise',
  slug: 'sunrise',
  aliases: ['サンライズ'],
  established: 'Sep 1972',
  about: 'Sunrise is a Japanese animation studio founded in 1972.',
  logoUrl: null,
  media: [1, 2].map((index) => ({
    id: index,
    mediaType: 'logo',
    size: MediaSize.DEFAULT,
    source: 'myanimelist',
    url: `/media/studio/247/logo/default/${index}?source=myanimelist`,
  })),
  country: 'Japan',
  nameNative: 'サンライズ',
  headquarters: 'Suginami, Tokyo',
  facts: { founder: ['Masao Iwasaki'], parent: ['Bandai Namco Filmworks'] },
  links: [{ label: 'Official website', href: 'https://example.com/' }],
  summary: { anime: 500, avgScore: 7.2, firstYear: 1977, lastYear: 2026 },
  perYear: [{ year: 2025, count: 9 }],
  topGenres: [{ name: 'Action', count: 320 }],
  popular: [animeCardFixture],
  backdropUrl: '/media/anime/1/banner/large',
}
