/**
 * Pure builders of the magazine page hero, tabs and information panel.
 *
 * @module domains/producer/utils/magazine-page/helpers
 * @remarks Unknown values (`0`, blanks) are left out, never printed.
 */
import type { EntityInfoRow, EntityStat } from '@components/entity-page'
import { listValue } from '@people/utils/entity-facts'
import type { StatusSegment } from '@producer/mappers/producer-page'
import type { MagazinePage } from '@producer/services/producer-magazine'
import { buildCatalogHref, type EntityTabInput } from '@utils/entity-route'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { localizeDateText } from '@people/utils/partial-date'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { groupNumber } from '@shared/i18n/format/number'

export * from './hero'

/** Status rows of the panel: what is running first, then how it ended. */
const INFO_STATUS_ORDER = [
  'publishing',
  'finished',
  'on-hiatus',
  'discontinued',
] as const

const formatCount = (value: number, locale?: Locale): string =>
  value > 0 ? groupNumber(locale, value) : ''

const countOf = (segments: StatusSegment[], key: StatusSegment['key']) =>
  segments.find((segment) => segment.key === key)?.count ?? 0

/** Tabs that have content: Series exists whenever the magazine has series. */
export const getMagazineTabs = (
  { series, media }: MagazinePage,
  locale?: Locale
): EntityTabInput[] => {
  const t = translator(locale)
  return [
    { id: 'overview', label: t('Overview') },
    ...(series > 0
      ? [{ id: 'series', label: t('Series'), count: series }]
      : []),
    ...(media.length > 0
      ? [{ id: 'media', label: t('Media'), count: media.length }]
      : []),
  ]
}

/** `63 publishing now`, empty when none is. */
const formatPublishingNow = (
  { segments }: MagazinePage,
  locale?: Locale
): string => {
  const publishing = countOf(segments, 'publishing')
  return publishing > 0
    ? translator(locale)('{count} publishing now', {
        count: formatCount(publishing, locale),
      })
    : ''
}

/** Line under the name: `1,131 series · 63 publishing now`. */
export const buildMagazineSubtitle = (
  page: MagazinePage,
  locale?: Locale
): string =>
  [
    page.nativeName,
    translator(locale)('{count} series', {
      count: formatCount(page.series, locale),
    }),
    formatPublishingNow(page, locale),
  ]
    .filter(Boolean)
    .join(' · ')

/** Hero box: the series count with the ones publishing now as its note. */
export const buildMagazineStat = (
  page: MagazinePage,
  locale?: Locale
): EntityStat => ({
  label: translator(locale)('Series'),
  value: formatCount(page.series, locale),
  note: formatPublishingNow(page, locale) || undefined,
})

export const buildMagazineInfoRows = (
  page: MagazinePage,
  locale?: Locale
): EntityInfoRow[] => {
  const t = translator(locale)
  const [top] = page.popular
  return [
    { label: 'Type', value: t('Manga magazine') },
    { label: 'Publisher', value: page.publisher ?? '' },
    {
      label: 'Demographic',
      value: catalogLabel(catalogDictionary(locale), page.demographic ?? ''),
    },
    {
      label: 'Also known as',
      value: listValue(page.facts.alias, undefined, locale),
    },
    {
      label: 'Established',
      value: localizeDateText(locale, page.established ?? ''),
    },
    { label: 'Series', value: formatCount(page.series, locale) },
    ...INFO_STATUS_ORDER.map((key) => ({
      label: page.segments.find((segment) => segment.key === key)?.label ?? '',
      value: formatCount(countOf(page.segments, key), locale),
    })),
    {
      label: 'Top series',
      value: top?.title ?? '',
      href: top ? buildCatalogHref('manga', top.malId, top.title) : undefined,
    },
  ]
}
