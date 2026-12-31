/**
 * MangaMiniPage — what the mini-player shows for a manga chapter.
 *
 * @module domains/player/components/MangaReader/MangaMiniPage
 * @remarks
 * The cover stays behind (the layer's artwork) and the current page sits
 * over it, contained. Previous and next page live in the mini transport.
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import { useMangaSession } from './use-manga-session'

/** Current page over the cover, for the mini-player. */
export function MangaMiniPage() {
  const page = useMangaSession((s) => s.pages[s.position])
  if (!page) return null
  return (
    <div className="bg-surface/60 absolute inset-0 grid place-items-center backdrop-blur-[2px]">
      <Picture
        imageUrl={page.url}
        alt={clientText('Page {number}', { number: page.index + 1 })}
        loading="eager"
        fetchPriority="auto"
        draggable={false}
        optimize={false}
        placeholder={false}
        sizing="none"
        imageStyles="contents"
        imgStyles="h-full max-w-full object-contain"
        imgAttrs={{ 'data-no-blur': true }}
      />
    </div>
  )
}
