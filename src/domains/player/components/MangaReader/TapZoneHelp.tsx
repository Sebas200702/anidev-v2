/**
 * TapZoneHelp — overlay explaining the tap zones.
 *
 * @module domains/player/components/MangaReader/TapZoneHelp
 * @remarks
 * Mockup FIG. 16: a 30 / 40 / 30 split that flips with the reading
 * direction (top / bottom in vertical reading). Any click dismisses it.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { ReadingDirection } from '@player/engines/manga'
import {
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconLayoutGrid,
} from '@tabler/icons-react'
import { useElementKeys } from '@player/components/QueueDrawer/use-element-keys'
import { type ReactNode, useRef } from 'react'

/** Props of {@link TapZoneHelp}. */
export interface TapZoneHelpProps {
  direction: ReadingDirection
  onClose: () => void
}

const ZONE =
  'font-label flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-brand-300 bg-brand-700/35 text-center text-11 tracking-[0.16em] text-neutral-50 uppercase'
const CONTROLS = 'border-neutral-300 bg-surface/55 max-sm:border-x-0'

const icon = (node: ReactNode) => (
  <span aria-hidden="true" className="size-5">
    {node}
  </span>
)

/** Zone help overlay. */
export function TapZoneHelp({
  direction,
  onClose,
}: Readonly<TapZoneHelpProps>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useElementKeys(dialogRef, (event) => {
    if (event.key === 'Escape') onClose()
  })
  const isVertical = direction === 'vertical'
  const zones: Array<[string, string, ReactNode]> = isVertical
    ? [
        [clientText('Scroll up'), 'tap top', icon(<IconArrowUp />)],
        [clientText('Controls'), 'show / hide', icon(<IconLayoutGrid />)],
        [clientText('Scroll down'), 'tap bottom', icon(<IconArrowDown />)],
      ]
    : [
        direction === 'rtl'
          ? [clientText('Next page'), 'tap left', icon(<IconArrowLeft />)]
          : [clientText('Previous page'), 'tap left', icon(<IconArrowLeft />)],
        [clientText('Controls'), 'show / hide', icon(<IconLayoutGrid />)],
        direction === 'rtl'
          ? [clientText('Previous page'), 'tap right', icon(<IconArrowRight />)]
          : [clientText('Next page'), 'tap right', icon(<IconArrowRight />)],
      ]
  return (
    <dialog
      open
      ref={dialogRef}
      aria-label={clientText('Tap zones')}
      className={`absolute inset-0 z-30 m-0 grid h-auto max-h-none w-auto max-w-none bg-transparent text-inherit ${isVertical ? 'grid-rows-[30%_1fr_30%]' : 'grid-cols-[30%_1fr_30%]'}`}
    >
      <button
        type="button"
        data-manga-zone-help
        aria-label={clientText('Close tap zone help')}
        onClick={onClose}
        className="focus-visible:outline-focus absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2"
      />
      {zones.map(([label, hint, glyph], index) => (
        <div
          key={label}
          data-zone
          className={`${ZONE} ${index === 1 ? CONTROLS : ''}`}
        >
          {glyph}
          <b>{label}</b>
          <span className="text-neutral-300">{clientText(hint)}</span>
        </div>
      ))}
    </dialog>
  )
}
