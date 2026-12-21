/**
 * The one-sentence facts under a franchise answer (S25).
 *
 * @module domains/search/components/search-bar/image-search/image-search-franchise-lines
 */
import type { ImageSearchFranchise } from '@search/schemas/image-search-schema'
import { buildCatalogHref } from '@utils/entity-route'

const LINE = 'text-on-surface-muted px-3 pt-2 text-sm'
const STRONG = 'text-on-surface font-semibold'

/** "This image is from X" when known, else "belongs to the Y series". */
export function ImageSearchEntryLine({
  franchise,
}: {
  franchise: ImageSearchFranchise
}) {
  const { imageEntry, name, watchOrder } = franchise
  const known = imageEntry?.confident
    ? watchOrder.find((e) => e.malId === imageEntry.malId)
    : undefined
  return (
    <p className={LINE}>
      {known ? (
        <>
          This image is from <span className={STRONG}>{known.title}</span>.
        </>
      ) : (
        <>
          This image belongs to the <span className={STRONG}>{name}</span>{' '}
          series.
        </>
      )}
    </p>
  )
}

/** "Part of X · Start with Y" under an exact sequel answer. */
export function ImageSearchSequelLine({
  franchise,
}: {
  franchise: ImageSearchFranchise
}) {
  const { primary, name } = franchise
  return (
    <p className={LINE}>
      Part of <span className={STRONG}>{name}</span> · Start with{' '}
      <a
        href={buildCatalogHref('anime', primary.malId, primary.title)}
        className="text-on-surface focus-visible:outline-focus font-semibold underline underline-offset-2 focus-visible:outline-2"
      >
        {primary.title}
      </a>
    </p>
  )
}
