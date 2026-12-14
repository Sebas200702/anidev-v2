/**
 * QueueAddToast — the line that confirms an add, presentational.
 *
 * @module domains/player/components/QueueAddPicker/QueueAddToast
 * @remarks
 * A polite live region, always in the DOM so screen readers announce each
 * new line. The visible chip sits bottom-center above the mobile bar and
 * the mini player, and fades in without motion when reduced motion is on.
 */
import { IconPlaylistAdd } from '@tabler/icons-react'

/** Props of {@link QueueAddToast}. */
export interface QueueAddToastProps {
  /** Line to show; empty hides the chip. */
  message: string
  /** Changes on every add, so a repeated line animates again. */
  id?: number
  /** Static render for `/showcase`. */
  isStatic?: boolean
}

export function QueueAddToast({
  message,
  id = 0,
  isStatic = false,
}: Readonly<QueueAddToastProps>) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${isStatic ? 'flex' : 'pointer-events-none fixed inset-x-0 bottom-24 z-50 flex md:bottom-8'} justify-center px-4`}
    >
      {message ? (
        <p
          key={id}
          className="border-border-strong bg-surface-raised shadow-hard-sm rounded-editorial flex max-w-md items-center gap-2.5 border-2 px-4 py-2.5 text-sm font-semibold text-neutral-50 motion-safe:animate-scrim-in"
        >
          <IconPlaylistAdd
            aria-hidden="true"
            className="text-brand-300 size-5 shrink-0"
            strokeWidth={2}
          />
          <span className="min-w-0 truncate">{message}</span>
        </p>
      ) : null}
    </div>
  )
}
