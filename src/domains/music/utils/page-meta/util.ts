/**
 * Head metadata of the artist page (and its tabs) and the song page.
 *
 * @module domains/music/utils/page-meta/util
 */
import { buildArtistTabHref } from '@music/utils/artist-page-tab'
import type { ArtistTab } from '@music/utils/artist-page-tab'
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildOgImageUrl } from '@seo/utils/og-image/build-url'
import { buildSongTitle, type SongTitleInput } from '@seo/utils/page-title'
import { buildEntityMeta } from '@seo/utils/tab-meta'

/** Title, description, card, canonical and `og:type` of an artist page. */
export const buildArtistPageMeta = (
  artist: { id: number; name: string },
  slug: string,
  tab: ArtistTab
) =>
  buildEntityMeta({
    section: 'artist',
    id: artist.id,
    name: artist.name,
    tab,
    description: buildMetaDescription(
      `${artist.name}: anime songs, anime and voice roles on AniDev.`,
      `${artist.name} on AniDev.`
    ),
    href: buildArtistTabHref({ id: artist.id, slug, tab }),
  })

/** Title, description, card and `og:type` (`music.song`) of a song page. */
export const buildSongPageMeta = (
  song: SongTitleInput & { id: number },
  href: string
) => ({
  title: buildSongTitle(song),
  description: buildMetaDescription(
    '',
    `Listen to ${song.title}${song.artist ? ` by ${song.artist}` : ''}${song.animeTitle ? ` from ${song.animeTitle}` : ''} on AniDev.`
  ),
  imageUrl: buildOgImageUrl('music', song.id),
  imageAlt: `${song.title} - Song on AniDev`,
  url: href,
  ogType: 'music.song' as const,
})
