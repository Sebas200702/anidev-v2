/**
 * Poster thumbnail of a result row, with the LQIP blur-up of `Picture`.
 *
 * @module domains/search/components/search-bar/image-search/image-search-thumb
 * @remarks
 * React twin of `makeThumb`/`makePicture` in the quick-search renderer: a
 * 16px blurred copy sits under the 2x sized image and fades out once it
 * loads. The frame classes are the quick-search `poster` ones.
 */
import { toLqipUrl, toSizedMediaUrl } from '@utils/media-variant'
import { useState } from 'react'

/** Thumbs draw at most 40 px wide: ask `/media` for 96 px. */
const THUMB_WIDTH = 96

/** Poster frame (`h-14 w-10`) that blurs up to `src`. */
export function ImageSearchThumb({ src }: { src?: string }) {
  const [loaded, setLoaded] = useState(false)
  const lqip = src ? toLqipUrl(src) : null
  return (
    <span className="border-border-strong bg-surface relative block h-14 w-10 shrink-0 overflow-hidden rounded-lg border">
      {src ? (
        <>
          {lqip && lqip !== src ? (
            <img
              src={lqip}
              alt=""
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 size-full scale-110 object-cover blur-md transition-opacity duration-300 motion-reduce:transition-none ${
                loaded ? 'opacity-0' : ''
              }`}
            />
          ) : null}
          <img
            src={toSizedMediaUrl(src, THUMB_WIDTH)}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            className="relative size-full object-cover"
          />
        </>
      ) : null}
    </span>
  )
}
