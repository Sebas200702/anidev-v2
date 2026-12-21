/**
 * Soft navigation to the results of an image search (S27).
 *
 * @module domains/search/components/search-bar/image-search/navigate-to-result
 */

/** Soft navigation (View Transitions) to `href`. */
export async function navigateToHref(href: string): Promise<void> {
  const { navigate } = await import('astro:transitions/client')
  await navigate(href)
}
