/**
 * Thumbnail — one page button of the tray, with its own loading state.
 *
 * @module domains/player/components/MangaReader/Thumbnail
 * @remarks
 * A quiet placeholder shows until the image loads; a failed image keeps its
 * slot with a warning mark and stays pressable (the page itself may load).
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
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
      aria-label={clientText('Go to page {number}', { number: page.index + 1 })}
      aria-current={isCurrent}
      data-thumb-status={status}
      onClick={() => onSeek(page.index)}
      ref={(node) =>
        isCurrent
          ? node?.scrollIntoView({ inline: 'center', block: 'nearest' })
          : undefined
      }
      className="group font-label focus-visible:outline-focus text-10 aria-[current=true]:text-brand-300 flex w-[46px] shrink-0 cursor-pointer flex-col items-center gap-1 text-neutral-400 focus-visible:outline-2 max-sm:w-auto"
    >
      <span className="group-aria-[current=true]:outline-brand-700 group-aria-[current=true]:ring-brand-300 relative block aspect-[2/3] w-full overflow-hidden bg-neutral-800 outline-1 outline-neutral-600 group-aria-[current=true]:ring-2 group-aria-[current=true]:outline-2">
        {status === 'error' ? (
          <span
            data-thumb-error
            className="text-warning absolute inset-0 grid place-items-center"
          >
            <IconAlertTriangle aria-hidden="true" className="size-4" />
          </span>
        ) : (
          <Picture
            imageUrl={page.url}
            alt=""
            optimize={false}
            placeholder={false}
            imageStyles="size-full"
            imgStyles={status === 'ready' ? '' : 'opacity-0'}
            imgAttrs={{ 'data-no-blur': true }}
            onLoad={() => setStatus('ready')}
            onError={() => setStatus('error')}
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
