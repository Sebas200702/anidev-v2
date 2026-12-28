/**
 * ImageSearchChip — the query image inside the search bar (S27, T37).
 *
 * @module domains/search/components/search-bar/image-search/image-search-chip
 * @remarks
 * A small chip at the left of the bar, never an overlay. While files are
 * dragged over the bar it is a short "Drop image to search" hint; while a
 * search runs it is the picked image's thumbnail with a tiny spinner; on the
 * results page (`imageId`) it is the thumbnail kept in `sessionStorage` (a
 * camera icon labelled "Image" for a shared link) with an "×" that clears
 * the image. Text search renders nothing.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import { IconCamera, IconLoader2, IconX } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import {
  IMAGE_CLEAR_HREF,
  IMAGE_STATE_EVENT,
  type ImageStateDetail,
} from './chip-logic'
import { readThumbnail } from './thumbnail-store'

type Props = {
  /** Result id of the image query on the page, when there is one. */
  imageId?: string
}

const CHIP =
  'border-border-strong bg-surface rounded-editorial flex h-8 shrink-0 items-center gap-1.5 border pr-1.5 pl-1 text-xs text-on-surface'

/** Hint, searching or query-image chip; `null` when nothing applies. */
export function ImageSearchChip({ imageId }: Props) {
  const [live, setLive] = useState<ImageStateDetail | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  useEffect(() => {
    setSaved(imageId ? readThumbnail(imageId) : null)
  }, [imageId])

  useEffect(() => {
    const onState = (event: Event) =>
      setLive((event as CustomEvent<ImageStateDetail>).detail)
    window.addEventListener(IMAGE_STATE_EVENT, onState)
    return () => window.removeEventListener(IMAGE_STATE_EVENT, onState)
  }, [])

  if (live?.dropping) {
    return (
      <span role="status" className={`${CHIP} border-brand-700 pl-1.5`}>
        <IconCamera aria-hidden="true" className="size-4" />
        {clientText('Drop image to search')}
      </span>
    )
  }
  if (live?.loading) {
    return (
      <span
        role="status"
        className={CHIP}
        aria-label={clientText('Searching by image')}
      >
        {live.previewUrl ? (
          <Picture
            imageUrl={live.previewUrl}
            alt=""
            optimize={false}
            placeholder={false}
            loading="eager"
            imageStyles="size-6 rounded-sm"
          />
        ) : (
          <IconCamera aria-hidden="true" className="size-5" />
        )}
        <IconLoader2
          aria-hidden="true"
          className="size-3.5 motion-safe:animate-spin"
        />
      </span>
    )
  }
  if (!imageId) return null
  return (
    <span className={CHIP}>
      {saved ? (
        <Picture
          imageUrl={saved}
          alt={clientText('Your search')}
          optimize={false}
          placeholder={false}
          loading="eager"
          imageStyles="size-6 rounded-sm"
        />
      ) : (
        <>
          <IconCamera aria-hidden="true" className="size-4" />
          {clientText('Image')}
        </>
      )}
      <a
        href={IMAGE_CLEAR_HREF}
        aria-label={clientText('Clear image')}
        title={clientText('Clear image')}
        className="text-on-surface-muted hover:text-on-surface focus-visible:outline-focus grid size-5 place-items-center focus-visible:outline-2"
      >
        <IconX aria-hidden="true" className="size-3.5" />
      </a>
    </span>
  )
}
