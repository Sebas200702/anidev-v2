/**
 * Pure builders of the magazine page hero, tabs and information panel.
 *
 * @module domains/producer/utils/magazine-page/helpers
 * @remarks Unknown values (`0`, blanks) are left out, never printed.
 */
import type {
  EntityHeroProps,
  EntityInfoRow,
  EntityStat,
} from '@components/entity-page'
import { listValue } from '@people/utils/entity-facts'
import type { StatusSegment } from '@producer/mappers/producer-page'
import type { MagazinePage } from '@producer/services/producer-magazine'
import { getMagazineLogo } from '@producer/utils/magazine-logo'
import { buildCatalogHref, type EntityTabInput } from '@utils/entity-route'

/** Status rows of the panel: what is running first, then how it ended. */
const INFO_STATUS_ORDER = [
  'publishing',
  'finished',
  'on-hiatus',
  'discontinued',
] as const

const formatCount = (value: number): string =>
  value > 0 ? value.toLocaleString('en-US') : ''

const countOf = (segments: StatusSegment[], key: StatusSegment['key']) =>
  segments.find((segment) => segment.key === key)?.count ?? 0

/** Tabs that have content: Series exists whenever the magazine has series. */
export const getMagazineTabs = ({
  series,
  media,
}: MagazinePage): EntityTabInput[] => [
  { id: 'overview', label: 'Overview' },
  ...(series > 0 ? [{ id: 'series', label: 'Series', count: series }] : []),
  ...(media.length > 0
    ? [{ id: 'media', label: 'Media', count: media.length }]
    : []),
]

/** `63 publishing now`, empty when none is. */
const formatPublishingNow = ({ segments }: MagazinePage): string => {
  const publishing = countOf(segments, 'publishing')
  return publishing > 0 ? `${formatCount(publishing)} publishing now` : ''
}

/** Line under the name: `1,131 series · 63 publishing now`. */
export const buildMagazineSubtitle = (page: MagazinePage): string =>
  [
    page.nativeName,
    `${formatCount(page.series)} series`,
    formatPublishingNow(page),
  ]
    .filter(Boolean)
    .join(' · ')

/** Hero box: the series count with the ones publishing now as its note. */
export const buildMagazineStat = (page: MagazinePage): EntityStat => ({
  label: 'Series',
  value: formatCount(page.series),
  note: formatPublishingNow(page) || undefined,
})

type HeroArt = Pick<EntityHeroProps, 'imageUrl' | 'imageShape' | 'plate'>

/** What the hero draws without a stored logo: the bundled one, else names. */
const bundledArt = (name: string, nativeName: string | null): HeroArt => {
  const imageUrl = getMagazineLogo(name)?.src
  return imageUrl
    ? { imageUrl, imageShape: 'logo' }
    : { plate: { native: nativeName, name } }
}

/**
 * The stored logo, else the bundled one (by name), else a text plate with its
 * names, over the banner. A stored logo keeps the rest as its fallback for
 * when `/media` cannot serve it.
 */
export const buildMagazineHeroImage = ({
  name,
  nativeName,
  logoUrl,
  backdropUrl,
}: MagazinePage): Pick<
  EntityHeroProps,
  | 'imageUrl'
  | 'imageAlt'
  | 'imageShape'
  | 'imageFallback'
  | 'backdropUrl'
  | 'plate'
> => {
  const bundled = bundledArt(name, nativeName)
  const art: HeroArt = logoUrl
    ? { imageUrl: logoUrl, imageShape: 'logo-art' }
    : bundled
  return {
    ...art,
    ...(art.imageUrl && { imageAlt: `${name} logo` }),
    ...(logoUrl && { imageFallback: bundled }),
    backdropUrl,
  }
}

export const buildMagazineInfoRows = (page: MagazinePage): EntityInfoRow[] => {
  const [top] = page.popular
  return [
    { label: 'Type', value: 'Manga magazine' },
    { label: 'Publisher', value: page.publisher ?? '' },
    { label: 'Demographic', value: page.demographic ?? '' },
    { label: 'Also known as', value: listValue(page.facts.alias) },
    { label: 'Established', value: page.established ?? '' },
    { label: 'Series', value: formatCount(page.series) },
    ...INFO_STATUS_ORDER.map((key) => ({
      label: page.segments.find((segment) => segment.key === key)?.label ?? '',
      value: formatCount(countOf(page.segments, key)),
    })),
    {
      label: 'Top series',
      value: top?.title ?? '',
      href: top ? buildCatalogHref('manga', top.malId, top.title) : undefined,
    },
  ]
}
