/**
 * Bootstrap fixture for the {@link AnimeDetails} component.
 *
 * @module domains/anime/fixtures/anime-details
 * @remarks
 * Same record as {@link animeFullFixture} (Cowboy Bebop, malId 1), so the
 * detail-page composer renders a coherent page from fixtures alone.
 */
import type { AnimeDetails } from '@anime/types'

/** A detail payload with every field populated. */
export const animeDetailsFixture: AnimeDetails = {
  malId: 1,
  title: 'Cowboy Bebop',
  year: 1998,
  status: 'Finished Airing',
  genres: ['Action', 'Award Winning', 'Sci-Fi'],
  themes: ['Adult Cast', 'Space'],
  synopsis:
    'Crime is timeless. By the year 2071, humanity has expanded across the galaxy, and a ragtag crew of bounty hunters chases the system’s most wanted aboard the Bebop.',
  demographics: [],
  trailerUrl: 'https://www.youtube.com/watch?v=qig4KOK2R2g',
  imageUrl: '/placeholder.webp',
  smallImageUrl: '/placeholder.webp',
  bannerImageUrl: '/placeholder.webp',
  url: 'https://anidev.app/anime/1/cowboy-bebop',
  slug: 'cowboy-bebop',
  shareText: 'Cowboy Bebop on AniDev',
  watchUrl: '/watch/cowboy-bebop',
  altImageText: 'Poster for Cowboy Bebop',
}
