/**
 * ThumbnailTray — strip of page thumbnails along the bottom of the reader.
 *
 * @module domains/player/components/MangaReader/ThumbnailTray
 * @remarks
 * Reuses the page images (lazy, small) and follows the reading direction.
 * Pressing a thumbnail jumps to that page.
 */
import type { ReadingDirection } from '@player/engines/manga'
import type { MangaPage } from '@player/manga-sources'

/** Props of {@link ThumbnailTray}. */
export interface ThumbnailTrayProps {
  pages: readonly MangaPage[]
  position: number
  direction: ReadingDirection
  onSeek: (page: number) => void
}

/** Thumbnail strip. */
export function ThumbnailTray({
  pages,
  position,
  direction,
  onSeek,
}: ThumbnailTrayProps) {
  return (
    <div
      data-manga-tray
      dir={direction === 'rtl' ? 'rtl' : 'ltr'}
      className="bg-surface/85 absolute inset-x-0 bottom-0 z-10 flex gap-2 overflow-x-auto p-2 backdrop-blur-sm"
    >
      {pages.map((page) => (
        <button
          key={page.index}
          type="button"
          aria-label={`Ir a la página ${page.index + 1}`}
          aria-current={page.index === position}
          onClick={() => onSeek(page.index)}
          ref={(node) =>
            page.index === position
              ? node?.scrollIntoView({ inline: 'center', block: 'nearest' })
              : undefined
          }
          className="focus-visible:outline-focus rounded-editorial relative h-20 w-14 shrink-0 cursor-pointer overflow-hidden border-2 border-transparent opacity-70 hover:opacity-100 focus-visible:outline-2 aria-[current=true]:border-neutral-50 aria-[current=true]:opacity-100"
        >
          <img
            src={page.url}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
          <span className="font-label absolute right-0.5 bottom-0.5 bg-black/70 px-1 text-[9px] text-neutral-50">
            {page.index + 1}
          </span>
        </button>
      ))}
    </div>
  )
}
