/**
 * The sections of the anime landing, for the TV.
 *
 * @module domains/tv/services/tv-landing/anime
 */
import { animeLandingService } from '@anime/services/anime-landing'
import {
  type AnimeLandingRequest,
  loadAnimeLanding,
} from '@anime/services/anime-landing-page'
import type { RecentEpisode } from '@anime/types'
import { humanize } from '@search/utils/search-labels'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { localizeValue } from '@shared/i18n/format'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { airTime } from '@tv/calendar/air-time'
import { mapTvCards, type TvCardData } from '@tv/utils/card-data'
import { exploreHref } from '@tv/utils/explore-query'
import { filled, ranked, type TvBlock } from '@tv/utils/tv-blocks'
import {
  TV_ANIME,
  tvAnimeHref,
  tvEntityHref,
  tvEpisodeHref,
} from '@tv/utils/tv-href'

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000

/** What came out in the last day, and how long ago. */
const mapRecent = (
  episodes: readonly RecentEpisode[],
  now: number,
  locale?: Locale
): TvCardData[] => {
  const t = translator(locale)
  const ago = (elapsed: number) =>
    elapsed < HOUR_MS
      ? t('{count} min ago', { count: Math.floor(elapsed / 60_000) })
      : t('{count} h ago', { count: Math.floor(elapsed / HOUR_MS) })
  return episodes
    .filter(({ at }) => at <= now && now - at < DAY_MS)
    .map((episode) => ({
      href: tvEpisodeHref(episode.malId, episode.number),
      title: episode.title,
      imageUrl: episode.imageUrl,
      meta: `${t('Episode {number}', { number: episode.number })} · ${ago(now - episode.at)}`,
      shape: 'wide',
    }))
}

/** `90s` is `1990s` for the filters. */
const fullDecade = (label: string): string =>
  `${Number.parseInt(label, 10) >= 50 ? '19' : '20'}${label}`

/** @throws {InfraError} When the catalog cannot be read */
export const loadTvAnimeLanding = async (
  request: AnimeLandingRequest,
  locale?: Locale
) => {
  const t = translator(locale)
  const names = catalogDictionary(locale)
  const now = request.now.getTime()
  const data = await loadAnimeLanding(request)
  // Second read of the payload the loader just cached.
  const { recent } = await animeLandingService.getLanding()
  const count = (titles: number) => t('{count} titles', { count: titles })
  const blocks: TvBlock[] = [
    {
      kind: 'rail',
      title: t('Recent episodes'),
      items: mapRecent(recent, now, locale),
    },
    {
      kind: 'rail',
      title: t('Airing next'),
      items: data.airing.slots.map(({ malId, title, imageUrl, at }) => ({
        href: tvAnimeHref(malId),
        title,
        imageUrl,
        meta: airTime(at, locale),
        shape: 'poster',
        attrs: { 'data-tv-air': at },
      })),
    },
    {
      kind: 'chips',
      label: t('Season'),
      chips: data.shelf.tabs.map(({ label, href, isSelected }) => ({
        label: localizeValue(locale, label),
        href: `${TV_ANIME}${new URL(href, 'http://tv').search}`,
        isCurrent: isSelected,
      })),
    },
    {
      kind: 'rail',
      title: t('This season'),
      items: mapTvCards('anime', data.shelf.items, locale),
    },
    {
      kind: 'rail',
      title: t('Top rated of all time'),
      items: ranked(mapTvCards('anime', data.top.items, locale)),
    },
    {
      kind: 'tiles',
      title: t('By genre'),
      tiles: data.browse.genres.map((genre) => ({
        href: exploreHref({ catalog: 'anime', genre: genre.name }),
        label: catalogLabel(names, genre.name),
        meta: count(genre.count),
        imageUrl: genre.artUrl,
      })),
    },
    {
      kind: 'tiles',
      title: t('By format'),
      tiles: data.browse.formats.map((format) => ({
        href: exploreHref({ catalog: 'anime', format: format.name }),
        label: catalogLabel(names, humanize(format.name)),
        meta: count(format.count),
      })),
    },
    {
      kind: 'tiles',
      title: t('Studios'),
      tiles: data.studios.studios.map(({ malId, name, logoUrl }) => ({
        href: tvEntityHref('studio', malId),
        label: name,
        imageUrl: logoUrl,
        isLogo: Boolean(logoUrl),
      })),
    },
    {
      kind: 'tiles',
      title: t('Browse by decade'),
      tiles: data.decades.map(({ label, anime }) => ({
        href: exploreHref({ catalog: 'anime', year: fullDecade(label) }),
        label: t('{decade}s', { decade: fullDecade(label).slice(0, -1) }),
        meta: anime.title,
        imageUrl: anime.imageUrl,
      })),
    },
  ]
  return { hero: data.hero, pool: data.shelf.items, blocks: filled(blocks) }
}
