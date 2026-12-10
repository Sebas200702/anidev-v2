/**
 * Top result parts of the title catalogs (anime, manga, music).
 *
 * @module domains/search/components/search-top-result/parts-media
 */
import { type PartsOf, works, searchHref, scoreMetric } from './parts-helpers'

/** Top result parts of anime, manga, music. */
export const PARTS_MEDIA: Pick<PartsOf, 'anime' | 'manga' | 'music'> = {
  anime: (row, preview) => ({
    synopsis: preview?.synopsis ?? undefined,
    tags: preview?.genres,
    metric: scoreMetric(row),
    actions: [
      { label: 'Characters', href: searchHref('characters', row.title) },
    ],
  }),
  manga: (row, preview) => ({
    synopsis: preview?.synopsis ?? undefined,
    tags: preview?.genres,
    metric: scoreMetric(row),
    context: preview?.adaptation
      ? { label: 'Adapted as', items: works([preview.adaptation], '/anime') }
      : undefined,
    actions: preview?.adaptation
      ? [{ label: 'Watch anime', href: `/anime/${preview.adaptation.malId}` }]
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
