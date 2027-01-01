/**
 * Loads the TV home: the sections of the home of the site, in its order.
 *
 * @module domains/tv/services/tv-home/service
 */
import { animeCarouselService } from '@anime/services/anime-carousel'
import { DISCORD_INVITE } from '@components/discord-invite/constants'
import { newsPageService } from '@news/services/news-pages'
import { homeSectionsService } from '@search/services/home-sections'
import { getDiscordSlot } from '@search/utils/home-order'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { type TvHomeDraw, tvHomeCache } from '@tv/cache/tv-home'
import { filled, mapHomeSection, mapStories } from '@tv/utils/tv-blocks'
import { logger } from '@utils/logger-util'
import type { TvHome } from './types'

/** A part that fails is left out: the others are still worth showing. */
const quietly = async <T>(load: Promise<T>, fallback: T): Promise<T> =>
  load.catch((error: unknown) => {
    logger.warn({ err: error }, 'tv home: a part did not load')
    return fallback
  })

const draw = async (): Promise<TvHomeDraw> => {
  const slides = quietly(
    animeCarouselService.getCarousel().then(({ items }) => items),
    []
  )
  const sections = quietly(
    homeSectionsService.getSections(
      slides.then((items) => items.map(({ malId }) => malId))
    ),
    []
  )
  return { slides: await slides, sections: await sections }
}

export const tvHomeService = {
  /**
   * Everything the TV home shows, except what to continue: that belongs to the
   * viewer and is filled in the browser.
   *
   * @returns Never throws for a catalog failure, so an empty result means
   * that nothing could be loaded
   */
  async getHome(locale?: Locale): Promise<TvHome> {
    const t = translator(locale)
    const [{ slides, sections }, stories] = await Promise.all([
      tvHomeCache
        .with({
          shouldCache: (home) =>
            home.slides.length > 0 && home.sections.length > 0,
        })
        .wrap('draw', draw),
      newsPageService.getLatest(),
    ])
    const blocks = sections.map((section) => mapHomeSection(section, locale))
    if (DISCORD_INVITE && blocks.length > 0)
      blocks.splice(getDiscordSlot(sections), 0, { kind: 'discord' })
    return {
      slides,
      blocks: filled([
        ...blocks,
        {
          kind: 'rail',
          title: t('Latest news'),
          items: mapStories(stories, locale),
        },
      ]),
    }
  },
}
