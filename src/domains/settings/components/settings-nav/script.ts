/**
 * Filters the categories while the visitor writes.
 *
 * @module domains/settings/components/settings-nav/script
 */

/** Wires the search of the navigation on the page. */
export const initSettingsNav = (): (() => void) | undefined => {
  const nav = document.querySelector<HTMLElement>('[data-settings-nav]')
  const search = nav?.querySelector<HTMLInputElement>('[data-settings-search]')
  if (!nav || !search) return
  const controller = new AbortController()

  const filter = () => {
    const text = search.value.trim().toLowerCase()
    let isFound = false
    for (const category of nav.querySelectorAll<HTMLElement>(
      '[data-settings-category]'
    )) {
      const links = [...category.querySelectorAll<HTMLElement>('[data-terms]')]
      for (const link of links) {
        link.hidden = !link.dataset.terms?.includes(text)
      }
      category.hidden = links.every(({ hidden }) => hidden)
      isFound ||= !category.hidden
      const details = category.querySelector('details')
      if (details) {
        details.open =
          text !== '' || category.dataset.settingsCategory === 'open'
      }
    }
    nav
      .querySelector('[data-settings-none]')
      ?.toggleAttribute('hidden', isFound)
  }

  search.addEventListener('input', filter, { signal: controller.signal })
  return () => controller.abort()
}
