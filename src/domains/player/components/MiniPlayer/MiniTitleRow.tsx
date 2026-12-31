/**
 * MiniTitleRow — drag grip, title lines and window actions of the mini player.
 *
 * @module domains/player/components/MiniPlayer/MiniTitleRow
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  IconArrowsDiagonal,
  IconGripVertical,
  IconX,
} from '@tabler/icons-react'
import { MINI_BUTTON, NO_PAGE_HINT } from './MiniTransport'

/** Props of {@link MiniTitleRow}. */
export interface MiniTitleRowProps {
  title: string
  subtitle?: string
  /** Line being sung; replaces the subtitle while a synced song plays. */
  lyricLine?: string
  onClose?: (anchor: HTMLElement) => void
  /** What closing does, when it does more than that. */
  closeLabel?: string
  /** Present when the item has a page to go back to. */
  onExpand?: () => void
}

/** Title row: grip, texts, expand and close. */
export function MiniTitleRow({
  title,
  subtitle,
  lyricLine,
  onClose,
  closeLabel = clientText('Close player'),
  onExpand,
}: Readonly<MiniTitleRowProps>) {
  return (
    <div className="flex items-center gap-0.5 pt-1 pr-0.5">
      <span
        data-mini-drag
        aria-hidden="true"
        className="grid h-9 w-6 shrink-0 cursor-grab place-items-center text-neutral-500 hover:text-neutral-200"
      >
        <IconGripVertical className="size-4" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-heading text-on-surface text-13 truncate font-bold">
          {title}
        </p>
        {lyricLine || subtitle ? (
          <p
            data-lyric-line={lyricLine ? '' : undefined}
            className="text-on-surface-muted data-lyric-line:text-brand-300 truncate text-xs"
          >
            {lyricLine ?? subtitle}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={clientText('Expand player')}
        title={
          onExpand ? clientText('Expand player') : clientText(NO_PAGE_HINT)
        }
        disabled={!onExpand}
        className={MINI_BUTTON}
        onClick={onExpand}
      >
        <IconArrowsDiagonal
          aria-hidden="true"
          className="size-5"
          strokeWidth={2}
        />
      </button>
      {onClose ? (
        <button
          type="button"
          aria-label={closeLabel}
          title={closeLabel}
          className={MINI_BUTTON}
          onClick={(event) => onClose(event.currentTarget)}
        >
          <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
        </button>
      ) : null}
    </div>
  )
}
