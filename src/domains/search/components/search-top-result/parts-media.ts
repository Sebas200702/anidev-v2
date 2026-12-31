/**
 * Top result parts of the title catalogs (anime, manga, music).
 *
 * @module domains/search/components/search-top-result/parts-media
 */
import { PLAIN_WORDS } from '@search/utils/localize-row'
import { buildCatalogHref } from '@utils/entity-route'
import {
  mapSongs,
  mapWorks,
  buildSearchHref,
  getScoreMetric,
} from './parts-helpers'
import type { PartsOf } from './types'

/** Top result parts of anime, manga, music. */
export const PARTS_MEDIA: Pick<PartsOf, 'anime' | 'manga' | 'music'> = {
  anime: (row, preview, _card, words = PLAIN_WORDS) => ({
    synopsis: preview?.synopsis ?? undefined,
    tags: preview?.genres,
    metric: getScoreMetric(row),
    actions: [
      {
        label: words.text('Characters'),
        href: buildSearchHref('characters', row.title),
      },
    ],
  }),
  manga: (row, preview, _card, words = PLAIN_WORDS) => ({
    synopsis: preview?.synopsis ?? undefined,
    tags: preview?.genres,
    metric: getScoreMetric(row),
    context: preview?.adaptation
      ? {
          label: words.text('Adapted as'),
          items: mapWorks([preview.adaptation], 'anime'),
        }
      : undefined,
    actions: preview?.adaptation
      ? [
          {
            label: words.text('Watch anime'),
            href: buildCatalogHref(
              'anime',
              preview.adaptation.malId,
              preview.adaptation.title
            ),
          },
        ]
      : [],
  }),
  music: (row, preview, _card, words = PLAIN_WORDS) => ({
    metric: row.badge ? { value: row.badge, label: 'Theme' } : undefined,
    context: preview?.moreByArtist.length
      ? {
          label: words.text('More by {name}', {
            name: preview.artist?.name ?? words.text('the artist'),
          }),
          items: mapSongs(preview.moreByArtist),
        }
      : undefined,
    actions: preview?.streams[0]
      ? [
          {
            label: words.text('Listen on {store}', {
              store: preview.streams[0].provider,
            }),
            href: preview.streams[0].url,
          },
        ]
      : [],
  }),
}
