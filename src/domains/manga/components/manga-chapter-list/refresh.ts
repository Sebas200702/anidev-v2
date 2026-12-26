/**
 * Swaps the chapter section for a fresh server render.
 *
 * @module domains/manga/components/manga-chapter-list/refresh
 * @remarks
 * While chapters hydrate, the page is served uncached, so its own HTML is the
 * single source of the volume markup.
 */

/** Replaces the content and signature of `root` with those found in `html`. */
export const swapSection = (root: HTMLElement, html: string): boolean => {
  const fresh = new DOMParser()
    .parseFromString(html, 'text/html')
    .querySelector<HTMLElement>('[data-manga-chapters]')
  if (!fresh) return false
  root.innerHTML = fresh.innerHTML
  root.dataset.signature = fresh.dataset.signature ?? ''
  root.dataset.language = fresh.dataset.language ?? ''
  return true
}

/** Fetches the current page and swaps its chapter section in. */
export const refreshSection = async (root: HTMLElement): Promise<boolean> => {
  const response = await fetch(window.location.href, {
    headers: { Accept: 'text/html' },
  })
  return response.ok && swapSection(root, await response.text())
}
