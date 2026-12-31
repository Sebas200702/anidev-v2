/**
 * QueueRowActions — "play next" and "remove" of an upcoming row.
 *
 * @module domains/player/components/QueueColumn/QueueRowActions
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconPlayerTrackNext, IconX } from '@tabler/icons-react'
import type { QueueRowEditing } from './QueueRow'

/** Shown on hover, focus and touch. */
export const REVEAL =
  'opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100'
export const ICON_BUTTON =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-300 hover:bg-veil/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2'

export function QueueRowActions({
  uid,
  title,
  editing,
}: Readonly<{ uid: string; title: string; editing: QueueRowEditing }>) {
  return (
    <span
      className={`bg-surface-overlay rounded-editorial absolute inset-y-px right-px flex items-center pointer-coarse:static pointer-coarse:bg-transparent ${REVEAL}`}
    >
      {editing.onPlayNext ? (
        <button
          type="button"
          aria-label={clientText('Play {title} next', { title })}
          className={`${ICON_BUTTON} pointer-coarse:hidden`}
          onClick={() => editing.onPlayNext?.(uid)}
        >
          <IconPlayerTrackNext aria-hidden="true" className="size-4" />
        </button>
      ) : null}
      <button
        type="button"
        aria-label={clientText('Remove {title} from queue', { title })}
        className={ICON_BUTTON}
        onClick={(event) => editing.onRemove?.(uid, event.currentTarget)}
      >
        <IconX aria-hidden="true" className="size-4" />
      </button>
    </span>
  )
}
