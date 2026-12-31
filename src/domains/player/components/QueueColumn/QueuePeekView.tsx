/**
 * QueuePeekView — the phone queue card: next item, count, opens the drawer.
 *
 * @module domains/player/components/QueueColumn/QueuePeekView
 * @remarks Rendered statically by the page and live by the shell. The button
 * carries `data-queue-peek-open`: one delegated listener in the base layout
 * opens the drawer, so the server card works before hydration too.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import { getPeekKicker, getPeekThumbClass, type QueuePeekData } from './peek'

export function QueuePeekView({ next, count }: Readonly<QueuePeekData>) {
  return (
    <button
      type="button"
      data-queue-peek-open
      aria-label={clientText('Open the queue')}
      className="focus-visible:outline-focus rounded-editorial border-border-strong flex w-full cursor-pointer items-center gap-3 border-2 p-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {next ? (
        <span
          className={`rounded-editorial relative shrink-0 overflow-hidden bg-neutral-900 ${getPeekThumbClass(next.kind)}`}
        >
          {next.artworkUrl ? (
            <Picture
              imageUrl={next.artworkUrl}
              alt=""
              loading="eager"
              fetchPriority="auto"
              imageStyles="size-full"
            />
          ) : null}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-col">
        <span className="font-label text-10 tracking-[0.18em] text-neutral-400 uppercase">
          {getPeekKicker(count)}
        </span>
        <span className="truncate text-sm font-semibold text-neutral-100">
          {next
            ? `${next.label} · ${next.title}`
            : clientText('Nothing up next')}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="font-label rounded-editorial text-11 text-surface ml-auto grid h-6 min-w-6 shrink-0 place-items-center bg-neutral-50 px-1.5"
      >
        {count}
      </span>
    </button>
  )
}
