/**
 * Head metadata of the artist page (and its tabs) and the song page.
 *
 * @module domains/music/utils/page-meta/util
 */
import {
  buildArtistTabHref,
  type ArtistTab,
} from '@music/utils/artist-page-tab'
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildOgImageUrl } from '@seo/utils/og-image/build-url'
import { buildSongTitle, type SongTitleInput } from '@seo/utils/page-title'
import { buildEntityMeta } from '@seo/utils/tab-meta'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/** Meta description of an artist. */
export const buildArtistDescription = (name: string, locale?: Locale) => {
  const t = translator(locale)
  return buildMetaDescription(
    t('{name}: anime songs, anime and voice roles on AniDev.', { name }),
    t('{name} on AniDev.', { name })
  )
}

/** Meta description of a song page. */
export const buildSongDescription = (song: SongTitleInput, locale?: Locale) => {
  const t = translator(locale)
  const byArtist = song.artist ? t(' by {artist}', { artist: song.artist }) : ''
  const fromAnime = song.animeTitle
    ? t(' from {anime}', { anime: song.animeTitle })
    : ''
  return buildMetaDescription(
    '',
    t('Listen to {song} on AniDev.', {
      song: `${song.title}${byArtist}${fromAnime}`,
    })
  )
}

/** Title, description, card, canonical and `og:type` of an artist page. */
export const buildArtistPageMeta = (
  artist: { id: number; name: string },
  slug: string,
  tab: ArtistTab,
  locale?: Locale
) =>
  buildEntityMeta({
    section: 'artist',
    id: artist.id,
    name: artist.name,
    tab,
    locale,
    description: buildArtistDescription(artist.name, locale),
    href: buildArtistTabHref({ id: artist.id, slug, tab }),
  })

/** Title, description, card and `og:type` (`music.song`) of a song page. */
export const buildSongPageMeta = (
  song: SongTitleInput & { id: number },
  href: string,
  locale?: Locale
) => ({
  title: buildSongTitle(song),
  description: buildSongDescription(song, locale),
  imageUrl: buildOgImageUrl('music', song.id),
  imageAlt: translator(locale)('{title} - Song on AniDev', {
    title: song.title,
  }),
  url: href,
  ogType: 'music.song' as const,
})
