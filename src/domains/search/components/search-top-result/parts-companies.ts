/**
 * Top result parts of studios and magazines.
 *
 * @module domains/search/components/search-top-result/parts-companies
 */
import { mapWorks, getRowRecordId } from './parts-helpers'
import type { PartsOf } from './types'

/** Four-digit year inside a free-text `established`, if any. */
const establishedYear = (established: string | null | undefined) =>
  established ? /\d{4}/.exec(established)?.[0] : undefined

/** Top result parts of studios, magazines. */
export const PARTS_COMPANIES: Pick<PartsOf, 'studios' | 'magazines'> = {
  studios: (row, preview) => ({
    backdropUrl: preview?.notableWorks[0]?.imageUrl,
    metric: establishedYear(preview?.established)
      ? {
          value: establishedYear(preview?.established) ?? '',
          label: 'Established',
        }
      : undefined,
    context: preview?.notableWorks.length
      ? {
          label: 'Notable works',
          items: mapWorks(preview.notableWorks, '/anime'),
        }
      : undefined,
    actions: preview
      ? [{ label: `All ${preview.studioWorks} titles`, href: row.href }]
      : [],
  }),
  magazines: (row, preview) => ({
    backdropUrl: preview?.topManga[0]?.imageUrl,
    metric: preview?.firstYear
      ? { value: String(preview.firstYear), label: 'Since' }
      : undefined,
    context: preview?.topManga.length
      ? {
          label: 'Top serialized',
          items: preview.topManga.map(({ title, imageUrl }) => ({
            title,
            imageUrl,
          })),
        }
      : undefined,
    actions: [
      {
        label: preview ? `Browse ${preview.works} manga` : 'Browse manga',
        href: `/search/manga/magazine-${getRowRecordId(row)}`,
      },
    ],
  }),
}
