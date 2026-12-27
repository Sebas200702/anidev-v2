/**
 * An artist with every profile field known.
 *
 * @module domains/music/fixtures/artist-detail
 * @remarks Showcase fixture and sample payload of the cache shape guard.
 */
import type { ArtistDetail } from '@music/types'

export const artistDetailFixture: ArtistDetail = {
  id: 4214,
  name: 'Nana Mizuki',
  malId: 81,
  imageUrl: '/media/staff/81/poster/large',
  backdropUrl: null,
  birthday: 'Jan 21, 1980',
  bio: 'Japanese voice actress and singer.',
  about: 'Japanese voice actress and singer.',
  aboutUrl: 'https://en.wikipedia.org/wiki/Nana_Mizuki',
  person: { malId: 81, name: 'Mizuki, Nana' },
  kind: 'person',
  country: 'Japan',
  formed: null,
  websites: [{ label: 'Official website', href: 'https://example.com/' }],
  nameNative: '水樹奈々',
  deathDate: null,
  activeYears: 'Since 1997',
  facts: { genre: ['J-pop'], label: ['King Records'], award: ['MTV Award'] },
  awards: [
    {
      name: 'MTV Award',
      wins: [{ year: 2009, work: 'Nana', href: '/anime/877/nana' }],
    },
  ],
  members: [],
  memberOf: [{ id: 9, name: 'Trinity', imageUrl: null }],
  info: [{ label: 'Hometown', value: 'Niihama, Ehime, Japan' }],
  links: [
    { label: 'X', handle: '@NM_NANAPARTY', href: 'https://x.com/NM_NANAPARTY' },
  ],
  themes: 95,
  openings: 44,
  endings: 51,
  anime: 68,
  years: [{ year: 2011, themes: 7 }],
  undatedThemes: 0,
}
