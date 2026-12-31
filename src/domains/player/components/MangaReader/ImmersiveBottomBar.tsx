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
import { clientText } from '@shared/i18n/translate/client'
import type { ReadingDirection } from '@player/engines/manga'
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconLayoutGrid,
} from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { DirectionPill } from './DirectionPill'
import { ImmersiveSlider } from './ImmersiveSlider'
import { BOTTOM_SCRIM, ICON_BUTTON } from './immersive-styles'

/** Props of {@link ImmersiveBottomBar}. */
export interface ImmersiveBottomBarProps {
  position: number
  total: number
  /** Counter text such as `07 / 48`. */
  counter: string
  direction: ReadingDirection
  isTrayOpen: boolean
  tray: ReactNode
  onSeek: (page: number) => void
  onNext: () => void
  onPrevious: () => void
  onTray: () => void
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
      aria-label={clientText('Previous page')}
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
      aria-label={clientText('Next page')}
      className={ICON_BUTTON}
      onClick={props.onNext}
    >
      <NextIcon aria-hidden="true" className="size-5" />
    </button>
  )
  return (
    <div
      data-manga-immersive-bottom
      data-fullscreen-bar
      className={BOTTOM_SCRIM}
    >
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
          aria-label={clientText('Thumbnails')}
          aria-pressed={props.isTrayOpen}
          className={ICON_BUTTON}
          onClick={props.onTray}
        >
          <IconLayoutGrid aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  )
}
