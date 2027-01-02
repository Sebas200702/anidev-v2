/**
 * TvControl — one button of the bar of a TV player.
 *
 * @module domains/tv/components/TvPlayer/TvControl
 */
import type { ComponentType } from 'react'

export interface TvControlProps {
  /** Names the button for the code that puts the focus on it. */
  name: string
  label: string
  icon: ComponentType<{ className?: string }>
  onPress: () => void
  /** Prints the label beside the icon. */
  hasText?: boolean
}

export function TvControl({
  name,
  label,
  icon: Glyph,
  onPress,
  hasText,
}: Readonly<TvControlProps>) {
  return (
    <button
      type="button"
      data-tv-control={name}
      aria-label={label}
      onClick={onPress}
      className="font-label rounded-editorial focus:text-surface flex h-10 min-w-10 cursor-pointer items-center justify-center gap-2 px-3 text-xs text-neutral-50 focus:bg-neutral-50"
    >
      <Glyph aria-hidden="true" className="size-5" />
      {hasText ? label : null}
    </button>
  )
}
