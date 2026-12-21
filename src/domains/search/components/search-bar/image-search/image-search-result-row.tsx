/**
 * One anime hit of an image search, drawn as a quick-search result row.
 *
 * @module domains/search/components/search-bar/image-search/image-search-result-row
 * @remarks
 * Maps the card with the same `toQuickRows('anime', …)` the quick-search modal
 * uses, then lays it out like `makeOption` there: poster thumb, title /
 * romaji / facts, status chip and score. `action` sits beside the link (the
 * candidates' "This one" button) so it never navigates.
 */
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
      <span className={STATUS_CHIP_CLASSES.label}>{parts.label}</span>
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
    <li className="group/row rounded-editorial hover:bg-surface-overlay flex items-center gap-2 pr-2 transition-colors">
      <a
        href={row.href}
        className="focus-visible:outline-focus rounded-editorial flex min-w-0 flex-1 items-center gap-4 px-3 py-2.5 focus-visible:outline-2"
      >
        <ImageSearchThumb src={row.imageUrl} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-heading text-on-surface truncate text-base font-bold">
            {row.title}
          </span>
          {row.subtitle ? (
            <span className="text-on-surface-muted truncate text-[13px]">
              {row.subtitle}
            </span>
          ) : null}
          <span className="font-label text-on-surface-muted flex min-w-0 items-center gap-2 text-[11px] tracking-[0.08em] uppercase">
            {scene ? (
              <span
                className={`${STATUS_CHIP_CLASSES.root} border-editorial-accent text-editorial-ink`}
              >
                {formatSceneMoment(scene)}
              </span>
            ) : null}
            <StatusChip status={row.status} />
            {row.meta ? <span className="truncate">{row.meta}</span> : null}
          </span>
        </span>
        {row.score ? (
          <span className="font-label text-on-surface flex shrink-0 items-center gap-1 text-sm">
            <IconStarFilled
              aria-hidden="true"
              className="text-editorial-ink size-3.5"
            />
            {row.score}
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
