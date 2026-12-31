/**
 * ThumbnailTray — strip of page thumbnails along the bottom of the reader.
 *
 * @module domains/player/components/MangaReader/ThumbnailTray
 * @remarks
 * Reuses the page images (lazy, small) and follows the reading direction.
 * Pressing a thumbnail jumps to that page. On a phone it becomes the
 * "Pages" bottom sheet with a four-column grid (mockup FIG. 37). Inline, it
 * sits inside the fullscreen bottom scrim instead of floating by itself.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { ReadingDirection } from '@player/engines/manga'
import type { MangaPage } from '@player/manga-sources'
import { Thumbnail } from './Thumbnail'

/** Props of {@link ThumbnailTray}. */
export interface ThumbnailTrayProps {
  pages: readonly MangaPage[]
  position: number
  direction: ReadingDirection
  onSeek: (page: number) => void
  /** Lays the strip out inside its parent instead of over the reader. */
  isInline?: boolean
}

const FLOATING =
  'absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-shade/90 via-shade/90 via-85% to-transparent px-4 pt-8 pb-2.5 max-sm:bg-surface-raised max-sm:border-border-strong max-sm:rounded-t-editorial max-sm:max-h-[70%] max-sm:border-t-2 max-sm:bg-none max-sm:px-3.5 max-sm:pt-2.5 max-sm:pb-3'

/** Thumbnail strip. */
export function ThumbnailTray({
  pages,
  position,
  direction,
  onSeek,
  isInline = false,
}: Readonly<ThumbnailTrayProps>) {
  return (
    <div
      data-manga-tray
      className={isInline ? 'pb-2.5 max-sm:hidden' : FLOATING}
    >
      <div className="mx-auto mb-2.5 h-[3px] w-8 bg-neutral-600 sm:hidden" />
      <div className="border-border mb-2.5 flex items-center justify-between border-b pb-2.5 sm:hidden">
        <h3 className="font-label text-sm font-bold tracking-[0.14em] text-neutral-50 uppercase">
          {clientText('Pages')}
        </h3>
        <span className="font-label text-10 tracking-[0.2em] text-neutral-400 uppercase">
          {position + 1} / {pages.length}
        </span>
      </div>
      <div
        dir={direction === 'rtl' ? 'rtl' : 'ltr'}
        className="flex gap-2 overflow-x-auto max-sm:grid max-sm:max-h-[50dvh] max-sm:grid-cols-4 max-sm:overflow-y-auto"
      >
        {pages.map((page) => (
          <Thumbnail
            key={page.index}
            page={page}
            isCurrent={page.index === position}
            onSeek={onSeek}
          />
        ))}
      </div>
    </div>
  )
}
