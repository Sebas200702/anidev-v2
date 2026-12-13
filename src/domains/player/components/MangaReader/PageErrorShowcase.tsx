/**
 * PageErrorShowcase — a page that fails to load, for `/showcase` (hydrated,
 * so the image error is real).
 *
 * @module domains/player/components/MangaReader/PageErrorShowcase
 */
import { PageImage } from './PageImage'

/** Page slot whose image cannot be fetched. */
export function PageErrorShowcase() {
  return (
    <div className="mx-auto h-full w-72 py-4">
      <PageImage
        page={{ index: 9, url: 'data:image/png;base64,broken' }}
        filter="none"
        cropScale={1}
        className="h-full"
        onSize={() => {}}
      />
    </div>
  )
}
