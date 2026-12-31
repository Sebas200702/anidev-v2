/**
 * ShellCrashNotice — what the viewer sees when the player crashed.
 *
 * @module domains/player/components/MediaShell/ShellCrashNotice
 * @remarks Presentational: Retry remounts the player, Reload page is the
 * hard fallback.
 */

import { clientText } from '@shared/i18n/translate/client'

const button =
  'focus-visible:outline-focus tap-target cursor-pointer rounded-editorial border-2 px-4 py-2 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2'

/** Props of {@link ShellCrashNotice}. */
export interface ShellCrashNoticeProps {
  /** Remounts the player. */
  onRetry: () => void
  /** Reloads the page. */
  onReload: () => void
}

/** Fixed alert with the two ways out of a crashed player. */
export function ShellCrashNotice({
  onRetry,
  onReload,
}: Readonly<ShellCrashNoticeProps>) {
  return (
    <div
      role="alert"
      className="border-border-strong bg-surface-raised shadow-hard text-on-surface rounded-editorial fixed inset-x-0 bottom-4 z-50 mx-auto flex w-[min(92vw,420px)] flex-col gap-3 border-2 p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-base font-bold text-neutral-50">
          {clientText('The player stopped working')}
        </h2>
        <p className="text-sm text-neutral-300">
          {clientText('Retry to start it again, or reload the page.')}
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onReload}
          className={`${button} border-border hover:bg-veil/10 text-neutral-300`}
        >
          {clientText('Reload page')}
        </button>
        <button
          type="button"
          onClick={onRetry}
          className={`${button} border-brand-500 bg-brand-600 hover:bg-brand-500 text-neutral-50`}
        >
          {clientText('Retry')}
        </button>
      </div>
    </div>
  )
}
