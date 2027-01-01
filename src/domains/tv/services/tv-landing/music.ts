/**
 * The sections of the music landing, for the TV.
 *
 * @module domains/tv/services/tv-landing/music
 */
import { loadMusicLanding } from '@music/services/music-landing-page'
import { localizeValue } from '@shared/i18n/format'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { mapTvCards } from '@tv/utils/card-data'
import { exploreHref } from '@tv/utils/explore-query'
import { filled, ranked, type TvBlock } from '@tv/utils/tv-blocks'
import { tvAnimeHref, tvEntityHref } from '@tv/utils/tv-href'

/** @throws {InfraError} When the catalog cannot be read */
export const loadTvMusicLanding = async (
  season: { name: string; year: number },
  locale?: Locale
) => {
  const t = translator(locale)
  const data = await loadMusicLanding(season)
  const songs = (count: number) =>
    count === 1 ? t('1 song') : t('{count} songs', { count })
  const blocks: TvBlock[] = [
    {
      kind: 'rail',
      title: `${t('This season’s themes')} · ${localizeValue(locale, data.season.label)}`,
      items: mapTvCards('music', data.season.songs),
    },
    {
      kind: 'rail',
      title: t('Openings'),
      items: ranked(mapTvCards('music', data.versus.openings)),
    },
    {
      kind: 'rail',
      title: t('Endings'),
      items: ranked(mapTvCards('music', data.versus.endings)),
    },
    {
      kind: 'rail',
      title: t('Artists'),
      items: data.artists.artists.map((artist) => ({
        href: tvEntityHref('artist', artist.id),
        title: artist.name,
        imageUrl: artist.imageUrl ?? '',
        meta: songs(artist.songs),
        shape: 'square',
      })),
    },
    {
      kind: 'rail',
      title: t('By anime'),
      items: data.anime.map((set) => ({
        href: tvAnimeHref(set.malId),
        title: set.title,
        imageUrl: set.imageUrl,
        meta:
          set.total === 1
            ? t('1 theme')
            : t('All {count} themes', { count: set.total }),
        shape: 'poster',
      })),
    },
    {
      kind: 'tiles',
      title: t('By year'),
      tiles: data.years.map(({ year, total, lead }) => ({
        href: exploreHref({ catalog: 'music', year: String(year) }),
        label: String(year),
        meta: songs(total),
        imageUrl: lead?.coverUrl,
      })),
    },
  ]
  return {
    song: data.hero.song,
    openings: data.versus.openings,
    blocks: filled(blocks),
  }
}
