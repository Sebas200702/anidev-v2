/**
 * Pure builders of the studio page hero, tabs and information panel.
 *
 * @module domains/producer/utils/studio-page/helpers
 * @remarks Unknown values (`0`, blanks, `Unknown`) are left out, never printed.
 */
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

const formatCount = (value: number): string =>
  value > 0 ? value.toLocaleString('en-US') : ''

/** Tabs that have content: Anime with anime, Media with a stored logo. */
export const getStudioTabs = ({
  summary,
  media,
}: StudioPage): EntityTabInput[] => [
  { id: 'overview', label: 'Overview' },
  ...(summary.anime > 0
    ? [{ id: 'anime', label: 'Anime', count: summary.anime }]
    : []),
  ...(media.length > 0
    ? [{ id: 'media', label: 'Media', count: media.length }]
    : []),
]

/** Kicker: `Studio · Established Jul 12, 1985`. */
export const buildStudioKicker = ({ established }: StudioPage): string =>
  ['Studio', established && `Established ${established}`]
    .filter(Boolean)
    .join(' · ')

/** Line under the name: `サンライズ · 142 anime · 1991 – 2027`. */
export const buildStudioSubtitle = ({
  nameNative,
  summary,
}: StudioPage): string =>
  [
    nameNative,
    summary.anime > 0 && `${formatCount(summary.anime)} anime`,
    formatYearRange(summary.firstYear, summary.lastYear),
  ]
    .filter(Boolean)
    .join(' · ')

/** Hero box: the anime count with the average score as its note. */
export const buildStudioStat = ({
  summary,
}: StudioPage): EntityStat | undefined =>
  summary.anime > 0
    ? {
        label: 'Anime',
        value: formatCount(summary.anime),
        note: summary.avgScore
          ? `Avg score ★ ${summary.avgScore.toFixed(2)}`
          : undefined,
      }
    : undefined

/** Logo (or top-anime cover) and the top anime's banner for the hero. */
export const buildStudioHeroImage = (
  page: StudioPage
): Pick<
  EntityHeroProps,
  'imageUrl' | 'smallImageUrl' | 'imageAlt' | 'imageShape' | 'backdropUrl'
> => buildHeroImage({ ...page, topWork: page.popular[0] })

/** Rows of the Information panel; empty values are dropped by `EntityInfo`. */
export const buildStudioInfoRows = ({
  country,
  headquarters,
  facts,
  established,
  aliases,
  summary,
}: StudioPage): EntityInfoRow[] => [
  { label: 'Role', value: 'Studio' },
  { label: 'Established', value: established ?? '' },
  { label: 'Country', value: country ?? '' },
  { label: 'Headquarters', value: headquarters ?? '' },
  { label: 'Founders', value: listValue(facts.founder) },
  { label: 'Parent', value: listValue(facts.parent) },
  { label: 'Owner', value: listValue(facts.owner) },
  { label: 'Anime', value: formatCount(summary.anime) },
  { label: 'Avg. score', value: summary.avgScore?.toFixed(2) ?? '' },
  {
    label: 'Active',
    value: formatYearRange(summary.firstYear, summary.lastYear) ?? '',
  },
  {
    label: 'Also',
    value: listValue([...new Set([...aliases, ...(facts.alias ?? [])])]),
  },
]

/** Top genres as tags linking to that genre in a catalog. */
export const buildGenreTags = (
  genres: { name: string; count: number }[],
  scope: 'anime' | 'manga'
): EntityTagItem[] =>
  genres.map(({ name, count }) => ({
    name,
    count,
    href: getGenreHref(name, scope),
  }))
