/**
 * ProgressRail — the only chrome left while reading fullscreen.
 *
 * @module domains/player/components/MangaReader/ProgressRail
 * @remarks
 * Mockup FIG. 10, 33 and 34. Paged and horizontal reading get a 3px hairline
 * on the bottom edge that grows from the right in RTL. Continuous vertical
 * reading gets a 3px rail on the right edge plus a "PAGE 4 / 38" chip.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { ReadingDirection } from '@player/engines/manga'

/** Props of {@link ProgressRail}. */
export interface ProgressRailProps {
  /** Zero-based page. */
  position: number
  total: number
  direction: ReadingDirection
  isContinuous: boolean
}

/** Progress hairline or edge rail. */
export function ProgressRail(props: Readonly<ProgressRailProps>) {
  const { position, total, direction } = props
  const percent = total === 0 ? 0 : ((position + 1) / total) * 100
  if (direction === 'vertical' && props.isContinuous) {
    return (
      <>
        <div
          aria-hidden="true"
          data-manga-rail
          className="pointer-events-none absolute inset-y-[8%] right-1 z-[4] w-[3px] bg-veil/25"
        >
          <i
            style={{ height: `${percent}%` }}
            className="bg-brand-700 absolute inset-x-0 top-0"
          />
        </div>
        <span
          data-manga-rail-chip
          className="font-label bg-surface/75 rounded-editorial pointer-events-none absolute right-2.5 bottom-2.5 z-[4] px-1.5 py-0.5 text-10 tracking-[0.1em] text-neutral-50 uppercase"
        >
          {clientText('Page')} {position + 1} / {total}
        </span>
      </>
    )
  }
  return (
    <div
      aria-hidden="true"
      data-manga-rail
      dir={direction === 'rtl' ? 'rtl' : 'ltr'}
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-[3px] bg-veil/25"
    >
      <i
        style={{ width: `${percent}%` }}
        className="bg-brand-700 absolute inset-y-0 start-0"
      />
    </div>
  )
}
