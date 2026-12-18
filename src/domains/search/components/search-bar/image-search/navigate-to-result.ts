/**
 * Navigation to the result page of an image search (S26).
 *
 * @module domains/search/components/search-bar/image-search/navigate-to-result
 */

/** Path of the result page of a cached search. */
export const resultPagePath = (id: string) =>
  `/search/image/${encodeURIComponent(id)}`

/** Soft navigation (View Transitions) to the result page of `id`. */
export async function navigateToResult(id: string): Promise<void> {
  const { navigate } = await import('astro:transitions/client')
  await navigate(resultPagePath(id))
}
