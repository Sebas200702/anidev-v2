/**
 * PictureAwayView — what the picture area shows while the video plays in
 * another place (a TV, a floating window).
 *
 * @module domains/player/components/PictureAway/PictureAwayView
 * @remarks
 * FIG. 18 of the mockups: the artwork stays behind a dark scrim (the media
 * layer draws it) and the copy says where the video is. The mini-player has
 * no room for the button, so there the scrim lets clicks through.
 */
import { IconX } from '@tabler/icons-react'
import type { ComponentType } from 'react'

/** Props of {@link PictureAwayView}. */
export interface PictureAwayViewProps {
  /** Which stage it is, written as `data-picture-away`. */
  kind: 'cast' | 'pip'
  icon: ComponentType<{ className?: string; strokeWidth?: number }>
  /** Where the video plays. */
  label: string
  hint: string
  /** The way back. */
  actionLabel: string
  onAction: () => void
}

/** Scrim with the destination and the way back. */
export function PictureAwayView({
  kind,
  icon: Glyph,
  label,
  hint,
  actionLabel,
  onAction,
}: Readonly<PictureAwayViewProps>) {
  return (
    <div
      data-picture-away={kind}
      className="bg-surface/85 pointer-events-auto absolute inset-0 grid place-items-center backdrop-blur-sm group-data-[mode=mini]/layer:pointer-events-none"
    >
      <div className="flex max-w-sm flex-col items-center gap-3 px-4 text-center group-data-[mode=mini]/layer:gap-1.5">
        <span aria-hidden="true">
          <Glyph
            strokeWidth={1.75}
            className="text-editorial-ink size-14 group-data-[mode=mini]/layer:size-7"
          />
        </span>
        <output className="font-label group-data-[mode=mini]/layer:text-11 block text-lg tracking-[0.12em] text-neutral-50 uppercase">
          {label}
        </output>
        <p className="text-sm text-neutral-300 group-data-[mode=mini]/layer:hidden">
          {hint}
        </p>
        <button
          type="button"
          onClick={onAction}
          className="font-label focus-visible:outline-focus rounded-editorial text-11 inline-flex h-9 cursor-pointer items-center gap-2 border-2 border-neutral-500 px-3 tracking-[0.16em] text-neutral-50 uppercase transition-colors group-data-[mode=mini]/layer:hidden hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <IconX aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {actionLabel}
        </button>
      </div>
    </div>
  )
}
