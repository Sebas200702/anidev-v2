/**
 * Runs a component script as soon as its markup exists, on every page.
 *
 * @module shared/utils/mount-on-page/util
 */

/**
 * Starts `init` right away and again after each client navigation.
 *
 * @remarks
 * `astro:page-load` waits for every image on a full page load. A form wired
 * only then can be submitted before its script listens, so this does not wait
 * for it; the event then finds the same element and does nothing.
 *
 * @param selector - Root element of the component
 * @param init - Wires it and returns its disposer
 */
export const mountOnPage = (
  selector: string,
  init: () => (() => void) | undefined
) => {
  let current: Element | null = null
  let dispose: (() => void) | undefined
  const mount = () => {
    const element = document.querySelector(selector)
    if (element === current) return
    dispose?.()
    current = element
    dispose = element ? init() : undefined
  }
  mount()
  document.addEventListener('astro:page-load', mount)
}
