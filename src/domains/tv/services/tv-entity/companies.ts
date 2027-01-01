/**
 * Studios, magazines and the artists of the songs.
 *
 * @module domains/tv/services/tv-entity/companies
 */
import { artistDetailService } from '@music/services/artist-detail'
import { producerMagazineService } from '@producer/services/producer-magazine'
import { producerStudioService } from '@producer/services/producer-studio'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { mapTvCards, TV_RELATED_LIMIT } from '@tv/utils/card-data'
import type { TvEntity } from './service'

const FIRST = { page: 1, limit: TV_RELATED_LIMIT }
const isText = (fact: string | null): fact is string => Boolean(fact)

export const loadStudio = async (
  malId: number,
  locale?: Locale
): Promise<TvEntity> => {
  const t = translator(locale)
  const [{ value: studio }, newest] = await Promise.all([
    producerStudioService.getStudioPage(malId),
    producerStudioService.getAnimePage(malId, 1, TV_RELATED_LIMIT),
  ])
  return {
    name: studio.name,
    backdropUrl: studio.backdropUrl ?? undefined,
    about: studio.about,
    facts: [studio.country, studio.nameNative ?? null].filter(isText),
    rails: [
      {
        title: t('Most popular'),
        items: mapTvCards('anime', studio.popular, locale),
      },
      { title: t('Newest'), items: mapTvCards('anime', newest.list, locale) },
    ],
  }
}

export const loadArtist = async (
  id: number,
  locale?: Locale
): Promise<TvEntity> => {
  const t = translator(locale)
  const [{ value: artist }, songs, anime] = await Promise.all([
    artistDetailService.getDetail(id),
    artistDetailService.getSongs(id, FIRST),
    artistDetailService.getAnime(id, FIRST),
  ])
  return {
    name: artist.name,
    imageUrl: artist.imageUrl ?? undefined,
    backdropUrl: artist.backdropUrl ?? undefined,
    about: artist.about,
    facts: [artist.nameNative, artist.activeYears].filter(isText),
    rails: [
      { title: t('Songs'), items: mapTvCards('music', songs.value.list) },
      {
        title: t('Anime'),
        items: mapTvCards('anime', anime.value.list, locale),
      },
    ],
  }
}

export const loadMagazine = async (
  malId: number,
  locale?: Locale
): Promise<TvEntity> => {
  const t = translator(locale)
  const [{ value: magazine }, series] = await Promise.all([
    producerMagazineService.getMagazinePage(malId),
    producerMagazineService.getSeriesPage(malId, 1, TV_RELATED_LIMIT),
  ])
  return {
    name: magazine.name,
    backdropUrl: magazine.backdropUrl,
    about: null,
    facts: [
      magazine.nativeName,
      magazine.publisher,
      magazine.demographic,
    ].filter(isText),
    rails: [
      {
        title: t('Most popular'),
        items: mapTvCards('manga', series.list, locale),
      },
    ],
  }
}
