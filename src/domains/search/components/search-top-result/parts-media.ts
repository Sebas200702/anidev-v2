/**
 * Top result parts of the title catalogs (anime, manga, music).
 *
 * @module domains/search/components/search-top-result/parts-media
 */
import { buildCatalogHref } from '@utils/entity-route'
import { mapWorks, buildSearchHref, getScoreMetric } from './parts-helpers'
import type { PartsOf } from './types'

/** Top result parts of anime, manga, music. */
export const PARTS_MEDIA: Pick<PartsOf, 'anime' | 'manga' | 'music'> = {
  anime: (row, preview) => ({
    synopsis: preview?.synopsis ?? undefined,
    tags: preview?.genres,
    metric: getScoreMetric(row),
    actions: [
      { label: 'Characters', href: buildSearchHref('characters', row.title) },
    ],
  }),
  manga: (row, preview) => ({
    synopsis: preview?.synopsis ?? undefined,
    tags: preview?.genres,
    metric: getScoreMetric(row),
    context: preview?.adaptation
      ? { label: 'Adapted as', items: mapWorks([preview.adaptation], 'anime') }
      : undefined,
    actions: preview?.adaptation
      ? [
          {
            label: 'Watch anime',
            href: buildCatalogHref(
              'anime',
              preview.adaptation.malId,
              preview.adaptation.title
            ),
          },
        ]
      : [],
  }),
  music: (row, preview) => ({
    metric: row.badge ? { value: row.badge, label: 'Theme' } : undefined,
    context: preview?.moreByArtist.length
      ? {
          label: `More by ${preview.artist?.name ?? 'the artist'}`,
          items: preview.moreByArtist.map(
            ({ title, coverUrl, animeTitle }) => ({
              title: animeTitle ? `${title} · ${animeTitle}` : title,
              imageUrl: coverUrl,
            })
          ),
        }
      : undefined,
    actions: preview?.streams[0]
      ? [
          {
            label: `Listen on ${preview.streams[0].provider}`,
            href: preview.streams[0].url,
          },
        ]
      : [],
  }),
}
