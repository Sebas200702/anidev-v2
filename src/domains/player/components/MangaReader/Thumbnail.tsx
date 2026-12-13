/**
 * Thumbnail — one page button of the tray, with its own loading state.
 *
 * @module domains/player/components/MangaReader/Thumbnail
 * @remarks
 * A quiet placeholder shows until the image loads; a failed image keeps its
 * slot with a warning mark and stays pressable (the page itself may load).
 */
import type { MangaPage } from '@player/manga-sources'
import { IconAlertTriangle } from '@tabler/icons-react'
import { useState } from 'react'

/** Props of {@link Thumbnail}. */
export interface ThumbnailProps {
  page: MangaPage
  isCurrent: boolean
  onSeek: (page: number) => void
}

/** A page thumbnail button. */
export function Thumbnail({
  page,
  isCurrent,
  onSeek,
}: Readonly<ThumbnailProps>) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  return (
    <button
      type="button"
      aria-label={`Go to page ${page.index + 1}`}
      aria-current={isCurrent}
      data-thumb-status={status}
      onClick={() => onSeek(page.index)}
      ref={(node) =>
        isCurrent
          ? node?.scrollIntoView({ inline: 'center', block: 'nearest' })
          : undefined
      }
      className="group font-label focus-visible:outline-focus flex w-[46px] shrink-0 cursor-pointer flex-col items-center gap-1 text-[10px] text-neutral-400 focus-visible:outline-2 aria-[current=true]:text-brand-300 max-sm:w-auto"
    >
      <span className="outline-neutral-600 group-aria-[current=true]:outline-brand-700 group-aria-[current=true]:ring-brand-300 relative block aspect-[2/3] w-full overflow-hidden bg-neutral-800 outline-1 group-aria-[current=true]:outline-2 group-aria-[current=true]:ring-2">
        {status === 'error' ? (
          <span
            data-thumb-error
            className="text-warning absolute inset-0 grid place-items-center"
          >
            <IconAlertTriangle aria-hidden="true" className="size-4" />
          </span>
        ) : (
          <img
            src={page.url}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setStatus('ready')}
            onError={() => setStatus('error')}
            className={`size-full object-cover ${status === 'ready' ? '' : 'opacity-0'}`}
          />
        )}
        {status === 'loading' ? (
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-neutral-700/60 motion-reduce:animate-none"
          />
        ) : null}
      </span>
      {String(page.index + 1).padStart(2, '0')}
    </button>
  )
}
