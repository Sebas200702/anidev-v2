/**
 * ChapterArtwork — a page of the chapter in its artwork slot.
 *
 * @module domains/player/components/MangaReader/ChapterArtwork
 * @remarks Portalled by the shell into the chapter page's
 * `[data-item-artwork]` frame. Chapter pages are signed and resolved by the
 * reader, so the page reuses that load instead of asking the scraper again;
 * until it lands the frame keeps its server placeholder.
 */
import { Picture } from '@components/picture/Picture'
import { useMangaSession } from './use-manga-session'

export function ChapterArtwork() {
  // The first page is usually the scanlators' credits: show the second one.
  const page = useMangaSession((state) => state.pages[1] ?? state.pages[0])
  if (!page) return null
  return (
    <Picture
      imageUrl={page.url}
      alt=""
      loading="eager"
      fetchPriority="auto"
      optimize={false}
      placeholder={false}
      imageStyles="absolute inset-0 size-full"
      fit="object-cover object-top"
    />
  )
}
