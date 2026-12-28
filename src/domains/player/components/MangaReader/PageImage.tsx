/**
 * PageImage — one manga page, with the visual filter and margin crop.
 *
 * @module domains/player/components/MangaReader/PageImage
 * @remarks
 * Plain `<img decoding="async">`: any browser-decodable format works. The
 * real size is reported on load (of the original only) so wide pages can be
 * found. Until it loads the slot is a paper-coloured footprint (FIG. 26); a
 * failed page keeps its place with a retry (FIG. 27). With ENHANCE on, the page swaps to its enhanced copy once ready. The engine's
 * image retry listens on the surface, so a failed page is asked again.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import type { MangaPage } from '@player/manga-sources'
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { useEnhancedSrc } from './use-enhanced-src'

/** Props of {@link PageImage}. */
export interface PageImageProps {
  page: MangaPage
  /** CSS `filter` from the visual settings. */
  filter: string
  /** Enlargement that pushes the page margin out of view; 1 = none. */
  cropScale: number
  isEager?: boolean
  className?: string
  onSize: (index: number, width: number, height: number) => void
}

/** A page image. */
export function PageImage({
  page,
  filter,
  cropScale,
  isEager = false,
  className = '',
  onSize,
}: Readonly<PageImageProps>) {
  const box = useRef<HTMLSpanElement>(null)
  const src = useEnhancedSrc(page.url, box)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading'
  )
  const [attempt, setAttempt] = useState(0)
  // An image that settled before React attached its handlers never fires again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-check per attempt
  useEffect(() => {
    const image = box.current?.querySelector('img')
    if (!image?.complete) return
    const { naturalWidth, naturalHeight } = image
    setStatus(naturalWidth > 0 ? 'ready' : 'failed')
    // A cached image never fires `load`, so its size is reported here too.
    if (naturalWidth > 0 && src === page.url)
      onSize(page.index, naturalWidth, naturalHeight)
  }, [attempt, src])
  return (
    <span
      ref={box}
      className={`bg-paper relative block overflow-hidden ${className}`}
      data-page-status={status}
      style={{ filter }}
    >
      {status === 'failed' ? (
        <span
          data-manga-page-error
          className="bg-surface-raised ring-border-strong absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 p-3 text-center ring-1 ring-inset"
        >
          <IconAlertTriangle
            aria-hidden="true"
            className="text-warning size-6"
          />
          <span className="font-label text-xs tracking-[0.1em] text-neutral-50 uppercase">
            {clientText("Couldn't load page")} {page.index + 1}
          </span>
          <button
            type="button"
            onClick={() => {
              setStatus('loading')
              setAttempt((count) => count + 1)
            }}
            className="font-label focus-visible:outline-focus rounded-editorial bg-surface/80 inline-flex h-9 cursor-pointer items-center gap-2 border-2 border-neutral-50 px-4 text-11 tracking-[0.18em] text-neutral-50 uppercase backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <IconRefresh aria-hidden="true" className="size-4" />
            {clientText('Retry')}
          </button>
        </span>
      ) : null}
      <Picture
        key={attempt}
        imageUrl={src}
        alt={clientText('Page {number}', { number: page.index + 1 })}
        loading={isEager ? 'eager' : 'lazy'}
        fetchPriority="auto"
        draggable={false}
        optimize={false}
        placeholder={false}
        sizing="none"
        imageStyles="contents"
        imgStyles={`block size-full select-none object-contain ${status === 'ready' ? '' : 'invisible'}`}
        imgAttrs={{
          'data-page-index': String(page.index),
          'data-no-blur': true,
        }}
        onError={() => setStatus('failed')}
        onLoad={(event) => {
          setStatus('ready')
          if (src !== page.url) return
          const { naturalWidth, naturalHeight } = event.currentTarget
          onSize(page.index, naturalWidth, naturalHeight)
        }}
        imgStyle={
          cropScale === 1 ? undefined : { transform: `scale(${cropScale})` }
        }
      />
    </span>
  )
}
