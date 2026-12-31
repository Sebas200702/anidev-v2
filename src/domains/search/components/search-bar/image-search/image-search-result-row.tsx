/**
 * One anime hit of an image search, drawn as a quick-search result row.
 *
 * @module domains/search/components/search-bar/image-search/image-search-result-row
 * @remarks
 * Maps the card with the same `toQuickRows('anime', …)` the quick-search modal
 * uses, then lays it out on the neutral row (`card-row.css`): small poster,
 * title / romaji / facts, status chip and score. `action` sits beside the link (the
 * candidates' "This one" button) so it never navigates.
 */
import { localizeRowMeta } from '@search/utils/localize-row'
import { qsCatalog, qsWords } from '@search/components/quick-search/text'
import type {
  ImageSearchResult,
  ImageSearchSceneMeta,
} from '@search/schemas/image-search-schema'
import { IconChevronRight, IconStarFilled } from '@tabler/icons-react'
import { toQuickRows } from '@search/utils/search-rows'
import {
  getStatusChipParts,
  getStatusMarkClass,
  STATUS_CHIP_CLASSES,
  STATUS_CROSS_GLYPH,
} from '@utils/status'
import type { ReactNode } from 'react'
import { formatSceneMoment } from './format'
import { ImageSearchThumb } from './image-search-thumb'

type Card = ImageSearchResult['results'][number]

function StatusChip({ status }: { status?: string }) {
  const parts = getStatusChipParts(status)
  if (!parts) return null
  return (
    <span className={STATUS_CHIP_CLASSES.root} data-status={parts.status}>
      <span aria-hidden="true" className={getStatusMarkClass(parts)}>
        {parts.mark === 'cross' ? STATUS_CROSS_GLYPH : null}
      </span>
      <span className={STATUS_CHIP_CLASSES.label}>
        {qsCatalog(parts.label)}
      </span>
    </span>
  )
}

/**
 * `<li>` with the row link and an optional trailing `action`. `scene` adds
 * the episode and time of a scene-index answer as an accent tag (S21).
 */
export function ImageSearchResultRow({
  card,
  action,
  scene,
}: {
  card: Card
  action?: ReactNode
  scene?: ImageSearchSceneMeta
}) {
  const row = toQuickRows('anime', [card])[0]
  if (!row) return null
  return (
    <li className="card-row group/row border-border border-b pr-2">
      <a
        href={row.href}
        className="focus-visible:outline-focus rounded-editorial flex min-h-18 min-w-0 flex-1 items-center gap-3 p-2 focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <ImageSearchThumb src={row.imageUrl} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="card-title truncate">{row.title}</span>
          {row.subtitle ? (
            <span className="text-on-surface-muted truncate text-13">
              {row.subtitle}
            </span>
          ) : null}
          <span className="font-label text-on-surface-muted flex min-w-0 items-center gap-2 text-11 tracking-[0.08em] uppercase">
            {scene ? (
              <span
                className={`${STATUS_CHIP_CLASSES.root} border-editorial-accent text-editorial-ink`}
              >
                {formatSceneMoment(scene)}
              </span>
            ) : null}
            <StatusChip status={row.status} />
            {row.meta ? (
              <span className="truncate">
                {localizeRowMeta(qsWords(), row.meta, 'anime')}
              </span>
            ) : null}
          </span>
        </span>
        {row.score ? (
          <span className="font-label text-on-surface flex shrink-0 items-center gap-1 text-sm">
            <IconStarFilled
              aria-hidden="true"
              className="text-editorial-ink size-3.5"
            />
            {qsWords().number(row.score)}
          </span>
        ) : null}
        {!(row.score || action) && (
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
