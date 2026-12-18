/**
 * Types of the image search fact line and empty state.
 *
 * @module domains/search/components/search-image-fact/types
 */
/** The one-line answer above the best match. */
export interface ImageFact {
  /** `This image belongs to the <X> series`, `This image is from <entry>`. */
  lead: string
  /** `EP 5 · 12:34`, `Opening` or `Ending` (scene-index answers). */
  moment?: string
}

/** Copy and links of the image search empty state. */
export interface ImageEmptyView {
  title: string
  text: string
  actions: { label: string; href: string }[]
}
