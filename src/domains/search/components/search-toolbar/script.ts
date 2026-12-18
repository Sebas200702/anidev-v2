/**
 * Applies the search preferences of the browser to the results toolbar.
 *
 * @module domains/search/components/search-toolbar/script
 * @remarks
 * The page is the same for everybody. `SettingsBoot` puts the choices on
 * `<html>` (`data-search-view`, `data-search-sort`) and this reads them: it
 * checks the grid or list radio, and moves a search without an explicit order
 * to the URL of the preferred one. The sort menu keeps working: choosing
 * "Default" marks that URL so it is not moved again.
 */

/** `sessionStorage` key of the URL the person chose to leave in its default order. */
export const KEPT_DEFAULT_KEY = 'anidev:search-kept-default'

const currentUrl = () => location.pathname + location.search

/** Checks the radio of the view that was chosen. */
const applyView = (view: string | undefined) => {
  const radio = document.getElementById(`search-view-${view}`)
  if (radio instanceof HTMLInputElement) radio.checked = true
}

/** The link of the preferred order, when this page may be moved to it. */
export const findPreferredSortHref = (
  toolbar: Element,
  sort: string | undefined
): string | undefined => {
  if (
    !sort ||
    sort === 'default' ||
    (toolbar as HTMLElement).dataset.hasQuery !== undefined
  )
    return
  const links = [
    ...toolbar.querySelectorAll<HTMLAnchorElement>('[data-sort-key]'),
  ]
  if (links[0]?.getAttribute('aria-current') !== 'true') return
  if (sessionStorage.getItem(KEPT_DEFAULT_KEY) === currentUrl()) return
  return (
    links.find((link) => link.dataset.sortKey === sort)?.getAttribute('href') ??
    undefined
  )
}

/** Applies the preferences to the toolbar on the page, if it has one. */
export const applySearchPreferences = (
  go: (href: string) => void = (href) => location.replace(href)
) => {
  const toolbar = document.querySelector('[data-search-toolbar]')
  if (!toolbar) return
  const { searchView, searchSort } = document.documentElement.dataset
  applyView(searchView)
  const href = findPreferredSortHref(toolbar, searchSort)
  if (href) go(href)
}

let isWatching = false

/** Applies the preferences now and after each navigation. */
export const initSearchPreferences = () => {
  try {
    applySearchPreferences()
  } catch {
    // Blocked storage: the page stays as it came.
  }
  if (isWatching) return
  isWatching = true
  document.addEventListener('astro:page-load', () => applySearchPreferences())
  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest?.(
      '[data-sort-key="default"]'
    )
    const href = link?.getAttribute('href')
    if (href) sessionStorage.setItem(KEPT_DEFAULT_KEY, href)
  })
}
