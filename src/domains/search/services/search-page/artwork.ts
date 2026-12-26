/**
 * Image of a catalog card, whatever the catalog calls it.
 *
 * @module domains/search/services/search-page/artwork
 */

interface ArtCard {
  smallImageUrl?: string | null
  imageUrl?: string | null
  coverUrl?: string | null
}

/** The images of the cards that have one, in order. */
export const pickArtwork = (cards: readonly unknown[] = []): string[] =>
  cards.flatMap((card) => {
    const { smallImageUrl, imageUrl, coverUrl } = card as ArtCard
    const url = smallImageUrl || imageUrl || coverUrl
    return url ? [url] : []
  })
