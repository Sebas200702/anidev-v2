/**
 * One entry of a franchise watch order, drawn like an image-search result row.
 *
 * @module domains/search/components/search-bar/image-search/image-search-watch-row
 * @remarks
 * Same row and tag classes as {@link ImageSearchResultRow}, the likely entry
 * marked as current; the watch
 * order has no posters, so the poster slot holds the position (`plate-label`).
 * `action` is the optional "This one" pick.
 */
import { clientText } from '@shared/i18n/translate/client'
import { localizeRowMeta } from '@search/utils/localize-row'
import { qsWords } from '@search/components/quick-search/text'
import type { ImageSearchWatchEntry } from '@search/schemas/image-search-schema'
import { IconChevronRight } from '@tabler/icons-react'
import { buildCatalogHref } from '@utils/entity-route'
import type { ReactNode } from 'react'
import { TAG_ACCENT_CLASS } from './constants'
import { formatWatchMeta } from './format'

/** `<li>` with the entry link, its facts, the probable tag and `action`. */
export function ImageSearchWatchRow({
  entry,
  position,
  action,
  wrap = false,
}: {
  entry: ImageSearchWatchEntry
  position: number
  action?: ReactNode
  /** Let the title wrap instead of truncating (the result page). */
  wrap?: boolean
}) {
  const meta = localizeRowMeta(qsWords(), formatWatchMeta(entry), 'anime')
  return (
    <li
      data-state={entry.probable ? 'current' : undefined}
      className="card-row group/row border-border border-b pr-2"
    >
      <a
        href={buildCatalogHref('anime', entry.malId, entry.title)}
        className="focus-visible:outline-focus rounded-editorial flex min-h-18 min-w-0 flex-1 items-center gap-3 p-2 focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <span
          aria-hidden="true"
          className="plate-label w-10 shrink-0 text-center"
        >
          {String(position).padStart(2, '0')}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={`card-title ${wrap ? '' : 'truncate'}`}>
            {entry.title}
          </span>
          <span className="font-label text-on-surface-muted flex min-w-0 items-center gap-2 text-11 tracking-[0.08em] uppercase">
            {entry.probable ? (
              <span className={TAG_ACCENT_CLASS}>
                {clientText('Likely this image')}
              </span>
            ) : null}
            {meta ? (
              <span className={wrap ? undefined : 'truncate'}>{meta}</span>
            ) : null}
          </span>
        </span>
        {action ? null : (
          <IconChevronRight
            aria-hidden="true"
            className="text-on-surface-subtle size-4.5 shrink-0"
            strokeWidth={1.75}
          />
        )}
      </a>
      {action}
    </li>
  )
}
