/**
 * Places the store menu of a song beside its ⋮ button.
 *
 * @module domains/search/components/song-parts/stores-menu-script
 * @remarks
 * The menu is a native `popover` (as in quick search): it opens, closes on
 * Escape or an outside click and sits in the top layer, so no cover or shelf
 * clips it. This only places it: above the button, or below without room,
 * right edges aligned and always inside the viewport. It is measured once
 * shown, hidden until placed.
 */

const GAP = 6
const MARGIN = 8
const MENU = '[data-song-stores-menu]'

interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

interface Size {
  width: number
  height: number
}

/** Viewport position of a menu of `size` beside the `button` box. */
export const placeStoreMenu = (button: Box, size: Size, viewport: Size) => {
  const above = button.top - GAP - size.height
  const widest = viewport.width - MARGIN - size.width
  return {
    left: Math.max(MARGIN, Math.min(button.right - size.width, widest)),
    top: above >= MARGIN ? above : button.bottom + GAP,
  }
}

const findButton = (menu: HTMLElement) =>
  document.querySelector<HTMLElement>(`[popovertarget="${menu.id}"]`)

const place = (menu: HTMLElement) => {
  const button = findButton(menu)
  if (!button) return
  const { left, top } = placeStoreMenu(
    button.getBoundingClientRect(),
    { width: menu.offsetWidth, height: menu.offsetHeight },
    { width: document.documentElement.clientWidth, height: innerHeight }
  )
  Object.assign(menu.style, {
    inset: 'auto',
    left: `${left}px`,
    top: `${top}px`,
    visibility: '',
  })
}

const asMenu = ({ target }: Event) =>
  target instanceof HTMLElement && target.matches(MENU) ? target : null

const isOpening = (event: Event) =>
  (event as Event & { newState?: string }).newState === 'open'

const onBeforeToggle = (event: Event) => {
  const menu = asMenu(event)
  if (menu && isOpening(event)) menu.style.visibility = 'hidden'
}

const onToggle = (event: Event) => {
  const menu = asMenu(event)
  if (!menu) return
  findButton(menu)?.setAttribute('aria-expanded', String(isOpening(event)))
  if (isOpening(event)) place(menu)
}

/** Keeps an open menu beside its button while the page or a shelf scrolls. */
const onMove = () => {
  for (const menu of document.querySelectorAll<HTMLElement>(MENU))
    if (isShown(menu)) place(menu)
}

const isShown = (menu: HTMLElement) =>
  findButton(menu)?.getAttribute('aria-expanded') === 'true'

/**
 * Listens for every store menu of the page. `toggle` events do not bubble, so
 * they are caught on their way down.
 *
 * @returns A disposer that removes the listeners
 */
export const initStoreMenus = (): (() => void) => {
  document.addEventListener('beforetoggle', onBeforeToggle, true)
  document.addEventListener('toggle', onToggle, true)
  window.addEventListener('scroll', onMove, true)
  window.addEventListener('resize', onMove)
  return () => {
    document.removeEventListener('beforetoggle', onBeforeToggle, true)
    document.removeEventListener('toggle', onToggle, true)
    window.removeEventListener('scroll', onMove, true)
    window.removeEventListener('resize', onMove)
  }
}
