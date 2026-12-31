/**
 * Top result parts of studios and magazines.
 *
 * @module domains/search/components/search-top-result/parts-companies
 */
import { PLAIN_WORDS } from '@search/utils/localize-row'
import { mapWorks, getRowRecordId } from './parts-helpers'
import type { PartsOf } from './types'

/** Four-digit year inside a free-text `established`, if any. */
const establishedYear = (established: string | null | undefined) =>
  established ? /\d{4}/.exec(established)?.[0] : undefined

/** Top result parts of studios, magazines. */
export const PARTS_COMPANIES: Pick<PartsOf, 'studios' | 'magazines'> = {
  studios: (row, preview, _card, words = PLAIN_WORDS) => ({
    backdropUrl: preview?.notableWorks[0]?.imageUrl,
    metric: establishedYear(preview?.established)
      ? {
          value: establishedYear(preview?.established) ?? '',
          label: 'Established',
        }
      : undefined,
    context: preview?.notableWorks.length
      ? {
          label: words.text('Notable works'),
          items: mapWorks(preview.notableWorks, 'anime'),
        }
      : undefined,
    actions: preview
      ? [
          {
            label: words.text('All {count} titles', {
              count: preview.studioWorks,
            }),
            href: row.href,
          },
        ]
      : [],
  }),
  magazines: (row, preview, _card, words = PLAIN_WORDS) => ({
    backdropUrl: preview?.topManga[0]?.imageUrl,
    metric: preview?.firstYear
      ? { value: String(preview.firstYear), label: 'Since' }
      : undefined,
    context: preview?.topManga.length
      ? {
          label: words.text('Top serialized'),
          items: mapWorks(preview.topManga, 'manga'),
        }
      : undefined,
    actions: [
      {
        label: preview
          ? words.text('Browse {count} manga', { count: preview.works })
          : words.text('Browse manga'),
        href: `/search/manga/magazine-${getRowRecordId(row)}`,
      },
    ],
  }),
}
