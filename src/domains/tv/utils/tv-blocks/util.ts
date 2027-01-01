/**
 * Turns the sections of the site into the ones of the TV.
 *
 * @module domains/tv/utils/tv-blocks/util
 */
import type { NewsStory } from '@news/services/news-pages'
import { longDate } from '@news/utils/news-dates'
import type { TrendingEntry } from '@search/mappers/home-trending'
import type { HomeSection } from '@search/services/home-sections'
import type { Locale } from '@shared/i18n/locales'
import { localizeShelfTitle, translator } from '@shared/i18n/translate'
import { mapTvCards, type TvCardData } from '@tv/utils/card-data'
import { toTvPlace, tvNewsHref } from '@tv/utils/tv-href'
import type { TvBlock } from './types'

/** Numbers a list whose order matters. */
export const ranked = (items: readonly TvCardData[]): TvCardData[] =>
  items.map((item, index) => ({ ...item, rank: index + 1 }))

/** Leaves out the sections with nothing to show. */
export const filled = (blocks: readonly TvBlock[]): TvBlock[] =>
  blocks.filter((block) => {
    if (block.kind === 'rail') return block.items.length > 0
    return block.kind !== 'tiles' || block.tiles.length > 0
  })

/** What is being talked about: titles, people and companies. */
export const mapTrending = (
  entries: readonly TrendingEntry[],
  locale?: Locale
): TvCardData[] =>
  ranked(
    entries.flatMap((entry) => {
      const href = toTvPlace(entry.href)
      const { label, value } = entry.metric
      return href
        ? [
            {
              href,
              title: entry.title,
              titleEnglish: entry.titleEnglish,
              titleJapanese: entry.titleJapanese,
              // A logo does not fill a card: a company shows its best work.
              imageUrl: entry.imageUrl ?? entry.workUrls[0] ?? '',
              meta: `${value} · ${translator(locale)(label)}`,
              shape: 'poster' as const,
            },
          ]
        : []
    })
  )

export const mapStories = (
  stories: readonly NewsStory[],
  locale?: Locale
): TvCardData[] =>
  stories.map(({ card, subject }) => ({
    href: tvNewsHref(card.id),
    title: card.title,
    imageUrl: subject?.artUrl ?? subject?.coverUrl ?? '',
    meta: longDate(card.publishedAt, locale),
    shape: 'wide',
  }))

const shelfCards = (
  { shelf }: Extract<HomeSection, { group: 'shelf' }>,
  locale?: Locale
): TvCardData[] => {
  if (shelf.kind === 'manga') return mapTvCards('manga', shelf.items, locale)
  if (shelf.kind === 'music') return mapTvCards('music', shelf.items)
  return mapTvCards('anime', shelf.items, locale)
}

/** One section of the home of the site. */
export const mapHomeSection = (
  section: HomeSection,
  locale?: Locale
): TvBlock => {
  const t = translator(locale)
  if (section.group === 'shelf')
    return {
      kind: 'rail',
      title: localizeShelfTitle(locale, section.shelf.title),
      items: shelfCards(section, locale),
    }
  if (section.group === 'dossier')
    return {
      kind: 'rail',
      title: t('Trending now'),
      items: mapTrending(section.entries, locale),
    }
  const isWide = section.group === 'banner'
  return {
    kind: 'feature',
    title: isWide ? t('Recommended') : t('Spotlight'),
    feature: section.feature,
    isWide,
  }
}
