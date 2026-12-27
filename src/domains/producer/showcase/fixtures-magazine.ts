/**
 * Sample magazine page with two stored logos, one of them credited.
 *
 * @module domains/producer/showcase/fixtures-magazine
 * @remarks Showcase fixture and sample payload of the cache shape guard.
 */
import { MediaSize } from '@media/types/media-types'
import type { MagazinePage } from '@producer/services/producer-magazine'

const logo = (index: number) => ({
  id: index,
  mediaType: 'logo',
  size: MediaSize.DEFAULT,
  source: 'custom',
  url: `/media/magazine/83/logo/default/${index}?source=custom`,
})

export const magazinePageFixture: MagazinePage = {
  malId: 83,
  name: 'Shounen Jump (Weekly)',
  slug: 'shounen-jump-weekly',
  nativeName: '週刊少年ジャンプ',
  publisher: 'Shueisha',
  demographic: 'Shounen',
  established: 'Jul 1968',
  facts: { alias: ['Weekly Shounen Jump'] },
  links: [{ label: 'Official website', href: 'https://example.com/' }],
  logoUrl: '/media/magazine/83/logo',
  media: [
    logo(1),
    {
      ...logo(2),
      credit: {
        author: 'Jane Doe',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
        fileUrl: 'https://commons.wikimedia.org/wiki/File:Example.svg',
      },
    },
  ],
  series: 830,
  segments: [{ key: 'publishing', label: 'Publishing', count: 20 }],
  topGenres: [{ name: 'Action', count: 320 }],
  popular: [],
}
