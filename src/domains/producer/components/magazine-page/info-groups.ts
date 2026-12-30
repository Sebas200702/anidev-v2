/**
 * The information card of a magazine.
 *
 * @module domains/producer/components/magazine-page/info-groups
 * @remarks The hero and the status section count the series.
 */
import { pruneGroups } from '@components/info-card/helpers'
import type { InfoGroup } from '@components/info-card/types'
import { buildLinksGroup } from '@people/components/entity-links'
import type { MagazinePage } from '@producer/services/producer-magazine'
import { buildMagazineInfoRows } from '@producer/utils/magazine-page'
import { buildGenreTags } from '@producer/utils/studio-page'
import { buildCatalogHref } from '@utils/entity-route'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'

const DETAILS = new Set([
  'Publisher',
  'Demographic',
  'Also known as',
  'Established',
])

/** Top series, facts, top genres and links. */
export const buildMagazineInfoGroups = (
  page: MagazinePage,
  locale?: Locale
): InfoGroup[] => {
  const [top] = page.popular
  const rows = buildMagazineInfoRows(page, locale)
  return pruneGroups([
    {
      title: 'Top series',
      blocks: [
        {
          kind: 'cards',
          cards: top
            ? [
                {
                  title: top.title,
                  meta: [
                    catalogLabel(catalogDictionary(locale), top.type),
                    top.year > 0 ? String(top.year) : '',
                  ]
                    .filter(Boolean)
                    .join(' · '),
                  href: buildCatalogHref('manga', top.malId, top.title),
                  imageUrl: top.smallImageUrl || top.imageUrl,
                },
              ]
            : [],
        },
      ],
    },
    {
      title: 'Details',
      blocks: [
        {
          kind: 'facts',
          facts: rows.filter(({ label }) => DETAILS.has(label)),
        },
      ],
    },
    {
      title: 'Genres',
      blocks: [
        {
          kind: 'words',
          words: buildGenreTags(page.topGenres, 'manga', locale),
        },
      ],
    },
    buildLinksGroup(page.links, locale),
  ])
}
