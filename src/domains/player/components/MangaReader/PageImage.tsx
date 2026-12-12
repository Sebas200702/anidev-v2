/**
 * PageImage — one manga page, with the visual filter and margin crop.
 *
 * @module domains/player/components/MangaReader/PageImage
 * @remarks
 * Plain `<img decoding="async">`: any browser-decodable format works. The
 * real size is reported on load so wide pages can be found. The engine's
 * image retry listens on the surface, so a failed page is asked again.
 */
import type { MangaPage } from '@player/manga-sources'

/** Props of {@link PageImage}. */
export interface PageImageProps {
  page: MangaPage
  /** CSS `filter` from the visual settings. */
  filter: string
  isCropped: boolean
  isEager?: boolean
  className?: string
  onSize: (index: number, width: number, height: number) => void
}

/** A page image. */
export function PageImage({
  page,
  filter,
  isCropped,
  isEager = false,
  className = '',
  onSize,
}: PageImageProps) {
  return (
    <span
      className={`block overflow-hidden ${className}`}
      style={{ filter } as never}
    >
      <img
        src={page.url}
        alt={`Página ${page.index + 1}`}
        loading={isEager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        data-page-index={page.index}
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget
          onSize(page.index, naturalWidth, naturalHeight)
        }}
        className={`block size-full select-none ${isCropped ? 'scale-[1.08]' : ''}`}
      />
    </span>
  )
}
