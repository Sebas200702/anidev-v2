/**
 * Poster thumbnail of a result row, with the LQIP blur-up of `Picture`.
 *
 * @module domains/search/components/search-bar/image-search/image-search-thumb
 * @remarks
 * React twin of `makeThumb`/`makePicture` in the quick-search renderer: the
 * shared `Picture` draws the 2x sized image over its blurred plate. The frame
 * is the row pattern's `card-thumb`.
 */
import { Picture } from '@components/picture/Picture'
import { toSizedMediaUrl } from '@utils/media-variant'

/** Thumbs draw at most 40 px wide: ask `/media` for 96 px. */
const THUMB_WIDTH = 96

/** The row pattern's small poster (40x56, plain edges), blurring up to `src`. */
export function ImageSearchThumb({ src }: { src?: string }) {
  return (
    <span className="card-thumb">
      {src ? (
        <Picture
          imageUrl={toSizedMediaUrl(src, THUMB_WIDTH)}
          alt=""
          imageStyles="size-full"
        />
      ) : null}
    </span>
  )
}
