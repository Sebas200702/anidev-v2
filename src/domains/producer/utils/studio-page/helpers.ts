/**
 * Pure builders of the studio page hero, tabs and information panel.
 *
 * @module domains/producer/utils/studio-page/helpers
 * @remarks Unknown values (`0`, blanks, `Unknown`) are left out, never printed.
 */
import { localizeCountry } from '@shared/i18n/format'
import type {
  EntityHeroProps,
  EntityInfoRow,
  EntityStat,
  EntityTagItem,
} from '@components/entity-page'
import { listValue } from '@people/utils/entity-facts'
import { getGenreHref } from '@components/genre-tag/helpers'
import {
  buildHeroImage,
  formatYearRange,
} from '@producer/mappers/producer-page'
import type { StudioPage } from '@producer/services/producer-studio'
import type { EntityTabInput } from '@utils/entity-route'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { localizeDateText } from '@people/utils/partial-date'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { localizeNumber, groupNumber } from '@shared/i18n/format/number'

const formatCount = (value: number, locale?: Locale): string =>
  value > 0 ? groupNumber(locale, value) : ''

/** Tabs that have content: Anime with anime, Media with a stored logo. */
export const getStudioTabs = (
  { summary, media }: StudioPage,
  locale?: Locale
): EntityTabInput[] => {
  const t = translator(locale)
  return [
    { id: 'overview', label: t('Overview') },
    ...(summary.anime > 0
      ? [{ id: 'anime', label: t('Anime'), count: summary.anime }]
      : []),
    ...(media.length > 0
      ? [{ id: 'media', label: t('Media'), count: media.length }]
      : []),
  ]
}

/** Kicker: `Studio · Established Jul 12, 1985`. */
export const buildStudioKicker = (
  { established }: StudioPage,
  locale?: Locale
): string => {
  const t = translator(locale)
  return [
    t('Studio'),
    established &&
      t('Established {date}', {
        date: localizeDateText(locale, established),
      }),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Line under the name: `サンライズ · 142 anime · 1991 – 2027`. */
export const buildStudioSubtitle = (
  { nameNative, summary }: StudioPage,
  locale?: Locale
): string =>
  [
    nameNative,
    summary.anime > 0 && `${formatCount(summary.anime, locale)} anime`,
    formatYearRange(summary.firstYear, summary.lastYear),
  ]
    .filter(Boolean)
    .join(' · ')

/** Hero box: the anime count with the average score as its note. */
export const buildStudioStat = (
  { summary }: StudioPage,
  locale?: Locale
): EntityStat | undefined =>
  summary.anime > 0
    ? {
        label: translator(locale)('Anime'),
        value: formatCount(summary.anime, locale),
        note: summary.avgScore
          ? translator(locale)('Avg score ★ {score}', {
              score: localizeNumber(locale, summary.avgScore.toFixed(2)),
            })
          : undefined,
      }
    : undefined

/** Logo (or top-anime cover) and the top anime's banner for the hero. */
export const buildStudioHeroImage = (
  page: StudioPage,
  locale?: Locale
): Pick<
  EntityHeroProps,
  'imageUrl' | 'smallImageUrl' | 'imageAlt' | 'imageShape' | 'backdropUrl'
> => buildHeroImage({ ...page, topWork: page.popular[0], locale })

/** Rows of the Information panel; empty values are dropped by `EntityInfo`. */
export const buildStudioInfoRows = (
  { country, headquarters, facts, established, aliases, summary }: StudioPage,
  locale?: Locale
): EntityInfoRow[] => [
  { label: 'Role', value: translator(locale)('Studio') },
  {
    label: 'Established',
    value: localizeDateText(locale, established ?? ''),
  },
  { label: 'Country', value: localizeCountry(locale, country ?? '') },
  { label: 'Headquarters', value: headquarters ?? '' },
  { label: 'Founders', value: listValue(facts.founder, undefined, locale) },
  { label: 'Parent', value: listValue(facts.parent, undefined, locale) },
  { label: 'Owner', value: listValue(facts.owner, undefined, locale) },
  { label: 'Anime', value: formatCount(summary.anime, locale) },
  {
    label: 'Avg. score',
    value: localizeNumber(locale, summary.avgScore?.toFixed(2) ?? ''),
  },
  {
    label: 'Active',
    value: formatYearRange(summary.firstYear, summary.lastYear) ?? '',
  },
  {
    label: 'Also',
    value: listValue(
      [...new Set([...aliases, ...(facts.alias ?? [])])],
      undefined,
      locale
    ),
  },
]

/** Top genres as tags linking to that genre in a catalog. */
export const buildGenreTags = (
  genres: { name: string; count: number }[],
  scope: 'anime' | 'manga',
  locale?: Locale
): EntityTagItem[] =>
  genres.map(({ name, count }) => ({
    name: catalogLabel(catalogDictionary(locale), name),
    count,
    href: getGenreHref(name, scope),
  }))
