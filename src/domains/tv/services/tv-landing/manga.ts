/**
 * The sections of the manga landing, for the TV.
 *
 * @module domains/tv/services/tv-landing/manga
 */
import { MANGA_FORMATS } from '@manga/components/manga-landing/constants'
import { mangaLandingService } from '@manga/services/manga-landing'
import { loadMangaLanding } from '@manga/services/manga-landing-page'
import type { RankedManga } from '@manga/types'
import { getMagazineLogo } from '@producer/utils/magazine-logo'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { getAnimeFacts } from '@tv/utils/anime-facts'
import { exploreHref } from '@tv/utils/explore-query'
import { latestDay, mapPairs, poster } from './manga-cards'
import { filled, ranked, type TvBlock } from '@tv/utils/tv-blocks'
import { tvEntityHref } from '@tv/utils/tv-href'

/** @throws {InfraError} When the catalog cannot be read */
export const loadTvMangaLanding = async (now: number, locale?: Locale) => {
  const t = translator(locale)
  const names = catalogDictionary(locale)
  const [data, chapters] = await Promise.all([
    loadMangaLanding(),
    mangaLandingService.getTodayChapters(now),
  ])
  const { shelf } = await mangaLandingService.getLanding()
  const today = new Date(now).toISOString().slice(0, 10)
  const latest = latestDay(chapters, today)
  const count = (titles: number) => t('{count} titles', { count: titles })
  const mapRanked = (works: readonly RankedManga[]) =>
    works.map((work) => poster(work, getAnimeFacts(work, locale).join(' · ')))

  const blocks: TvBlock[] = [
    {
      kind: 'rail',
      title:
        latest[0]?.date === today
          ? t('Today’s chapters')
          : t('Latest chapters'),
      items: latest.map((work) =>
        poster(
          work,
          work.chapter === null
            ? (work.magazine ?? '')
            : t('Ch. {number}', { number: work.chapter })
        )
      ),
    },
    {
      kind: 'rail',
      title: t('Read it now'),
      items: data.readable.items.map((work) =>
        poster(work, t('{count} chapters', { count: work.chapters }))
      ),
    },
    {
      kind: 'tiles',
      title: t('By reader'),
      tiles: data.demographics.map(({ name, count: total, coverUrls }) => ({
        href: exploreHref({ catalog: 'manga', demo: name }),
        label: catalogLabel(names, name),
        meta: count(total),
        imageUrl: coverUrls[0],
      })),
    },
    {
      kind: 'tiles',
      title: t('By type'),
      tiles: data.types.map(({ name, count: total, coverUrls }) => ({
        href: exploreHref({ catalog: 'manga', format: name }),
        label: t(MANGA_FORMATS[name]?.label ?? name),
        meta: count(total),
        imageUrl: coverUrls[0],
      })),
    },
    {
      kind: 'rail',
      title: t('Finished, read it in one go'),
      items: mapRanked(data.finished.items),
    },
    {
      kind: 'rail',
      title: t('Top rated manga'),
      items: ranked(mapRanked(data.top.items)),
    },
    {
      kind: 'rail',
      title: t('From manga to anime'),
      items: mapPairs(data.pairs),
    },
    {
      kind: 'tiles',
      title: t('Magazines'),
      tiles: data.magazines.items.map(({ malId, name, count: total }) => ({
        href: tvEntityHref('magazine', malId),
        label: name,
        meta: count(total),
        imageUrl: getMagazineLogo(name)?.src,
        isLogo: getMagazineLogo(name) !== null,
      })),
    },
  ]
  return { hero: data.hero, shelf, blocks: filled(blocks) }
}
