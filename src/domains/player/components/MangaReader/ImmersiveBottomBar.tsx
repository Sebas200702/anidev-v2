/**
 * ImmersiveBottomBar — thumbnails toggle, page slider, paging, counter,
 * direction pill and fit menu of the fullscreen reader (mockup FIG. 09).
 *
 * @module domains/player/components/MangaReader/ImmersiveBottomBar
 * @remarks
 * Presentational. The previous/next arrows follow the reading direction:
 * in RTL the left arrow turns forward. The thumbnail tray, when open, sits
 * above the slider inside the same scrim.
 */
import type { ReadingDirection } from '@player/engines/manga'
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconLayoutGrid,
  IconZoomIn,
} from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { DirectionPill } from './DirectionPill'
import { ImmersiveSlider } from './ImmersiveSlider'
import { BOTTOM_SCRIM, ICON_BUTTON, LABEL_BUTTON } from './immersive-styles'

/** Props of {@link ImmersiveBottomBar}. */
export interface ImmersiveBottomBarProps {
  position: number
  total: number
  /** Counter text such as `07 / 48`. */
  counter: string
  direction: ReadingDirection
  fitLabel: string
  isTrayOpen: boolean
  isFitOpen: boolean
  tray: ReactNode
  fitMenu: ReactNode
  onSeek: (page: number) => void
  onNext: () => void
  onPrevious: () => void
  onTray: () => void
  onFit: () => void
}

/** Bottom chrome of the fullscreen reader. */
export function ImmersiveBottomBar(props: Readonly<ImmersiveBottomBarProps>) {
  const { direction } = props
  const isVertical = direction === 'vertical'
  const isRtl = direction === 'rtl'
  const [shown, total] = props.counter.split(' / ')
  const horizontalPrevious = isRtl ? IconChevronRight : IconChevronLeft
  const horizontalNext = isRtl ? IconChevronLeft : IconChevronRight
  const previousIcon = isVertical ? IconChevronUp : horizontalPrevious
  const nextIcon = isVertical ? IconChevronDown : horizontalNext
  const PreviousIcon = previousIcon
  const NextIcon = nextIcon
  const previous = (
    <button
      key="previous"
      type="button"
      aria-label="Previous page"
      className={ICON_BUTTON}
      onClick={props.onPrevious}
    >
      <PreviousIcon aria-hidden="true" className="size-5" />
    </button>
  )
  const next = (
    <button
      key="next"
      type="button"
      aria-label="Next page"
      className={ICON_BUTTON}
      onClick={props.onNext}
    >
      <NextIcon aria-hidden="true" className="size-5" />
    </button>
  )
  return (
    <div data-manga-immersive-bottom className={BOTTOM_SCRIM}>
      {props.tray}
      <ImmersiveSlider
        position={props.position}
        total={props.total}
        direction={direction}
        onSeek={props.onSeek}
      />
      <div className="mt-1 flex items-center gap-0.5">
        {isRtl ? [next, previous] : [previous, next]}
        <span
          data-manga-counter
          className="font-label px-2.5 text-xs whitespace-nowrap text-neutral-200 tabular-nums"
        >
          {shown} <i className="text-neutral-400 not-italic">/ {total}</i>
        </span>
        <DirectionPill direction={direction} />
        <span className="flex-1" />
        <button
          type="button"
          aria-label="Thumbnails"
          aria-pressed={props.isTrayOpen}
          className={ICON_BUTTON}
          onClick={props.onTray}
        >
          <IconLayoutGrid aria-hidden="true" className="size-5" />
        </button>
        <div className="relative max-sm:hidden">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={props.isFitOpen}
            aria-label="Fit"
            className={LABEL_BUTTON}
            onClick={props.onFit}
          >
            <IconZoomIn aria-hidden="true" className="size-4" />
            Fit <b className="font-normal text-neutral-50">{props.fitLabel}</b>
          </button>
          {props.fitMenu}
        </div>
      </div>
    </div>
  )
}
