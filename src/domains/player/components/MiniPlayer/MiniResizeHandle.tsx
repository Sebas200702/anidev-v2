/**
 * MiniResizeHandle — the bottom-right corner handle of the mini-player card.
 *
 * @module domains/player/components/MiniPlayer/MiniResizeHandle
 * @remarks
 * Pointer drag resizes the card (the media keeps 16:9); Left / Right arrows
 * resize it by 16 px for keyboard users.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { KeyboardEventHandler, PointerEventHandler } from 'react'

/** Props of {@link MiniResizeHandle}. */
export interface MiniResizeHandleProps {
  onPointerDown: PointerEventHandler<HTMLButtonElement>
  onKeyDown?: KeyboardEventHandler<HTMLButtonElement>
}

/** Corner resize control. */
export function MiniResizeHandle(props: Readonly<MiniResizeHandleProps>) {
  return (
    <button
      type="button"
      aria-label={clientText('Resize')}
      onPointerDown={props.onPointerDown}
      onKeyDown={props.onKeyDown}
      className="focus-visible:outline-focus absolute right-0.5 bottom-0.5 grid size-4 cursor-nwse-resize touch-none place-items-center text-neutral-500 hover:text-neutral-200 focus-visible:outline-2 focus-visible:-outline-offset-2"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
        <path
          d="M14 6L6 14M14 11l-3 3"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          fill="none"
        />
      </svg>
    </button>
  )
}
