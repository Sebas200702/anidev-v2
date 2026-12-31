/**
 * Store links of a music row folded into a "⋯" menu on phones.
 *
 * @module domains/search/components/quick-search/render/store-menu
 * @remarks
 * On a narrow row the three store buttons crowd the title, so below `sm`
 * they hide and this menu offers them instead. It is a native `popover`
 * opened with `popovertarget`, so it needs no script to open, closes on
 * Escape or an outside click, and sits in the top layer (never clipped by
 * the scrolling results list). It is placed under its button, or above it
 * near the bottom of the screen, just before it opens.
 */
import { qsText } from '@search/components/quick-search/text'
import { format } from '@shared/i18n/messages'
import { make } from '@search/components/quick-search/dom'
import {
  STORE_ICONS,
  STORE_MENU_DOTS_PATH,
  STORE_MENU_GAP,
  STORE_MENU_ROOM,
} from './constants'
import { makeIcon } from './parts'
import type {
  QuickSearchRow,
  QuickSearchStream,
} from '@search/utils/search-rows'

let menuCount = 0

const placeUnder = (menu: HTMLElement, button: HTMLElement) => {
  const rect = button.getBoundingClientRect()
  const fitsBelow = rect.bottom + STORE_MENU_ROOM < window.innerHeight
  Object.assign(menu.style, {
    position: 'fixed',
    inset: 'auto',
    right: `${window.innerWidth - rect.right}px`,
    top: fitsBelow ? `${rect.bottom + STORE_MENU_GAP}px` : 'auto',
    bottom: fitsBelow
      ? 'auto'
      : `${window.innerHeight - rect.top + STORE_MENU_GAP}px`,
  })
}

const makeItem = (title: string, url: string, provider: string) => {
  const { name, path } = STORE_ICONS[provider]
  const link = make(
    'a',
    'hover:bg-surface-overlay focus-visible:outline-focus text-on-surface rounded-editorial flex min-h-11 items-center gap-3 px-3 text-sm focus-visible:outline-2'
  )
  link.setAttribute('role', 'menuitem')
  link.setAttribute('href', url)
  link.setAttribute('target', '_blank')
  link.setAttribute('rel', 'noopener noreferrer')
  link.setAttribute(
    'aria-label',
    format(qsText().onStore, { title, store: name })
  )
  link.append(
    makeIcon(path, 'size-4.5 shrink-0'),
    format(qsText().listenOnStore, { store: name })
  )
  return link
}

/** `[button, menu]` for the known stores of a song; none for no store. */
export const makeStoreMenu = (
  title: string,
  streams: QuickSearchStream[]
): HTMLElement[] => {
  const known = streams.filter(({ provider }) => STORE_ICONS[provider])
  if (!known.length) return []
  const id = `qs-stores-${++menuCount}`
  const button = make('button', 'button-ghost size-8 p-0! sm:hidden!')
  button.setAttribute('type', 'button')
  button.setAttribute('popovertarget', id)
  button.setAttribute('aria-haspopup', 'menu')
  button.setAttribute('aria-expanded', 'false')
  button.setAttribute('aria-label', format(qsText().listenTo, { title }))
  button.append(makeIcon(STORE_MENU_DOTS_PATH, 'size-4.5'))

  const menu = make(
    'div',
    'border-border-strong bg-surface-raised rounded-editorial m-0 min-w-48 border p-1 shadow-hard'
  )
  menu.id = id
  menu.setAttribute('popover', 'auto')
  menu.setAttribute('role', 'menu')
  menu.append(
    ...known.map(({ provider, url }) => makeItem(title, url, provider))
  )
  menu.addEventListener('beforetoggle', (event) => {
    const isOpening = (event as ToggleEvent).newState === 'open'
    if (isOpening) placeUnder(menu, button)
    button.setAttribute('aria-expanded', String(isOpening))
  })
  return [button, menu]
}

/** On phones the store buttons fold into a "⋯" menu before the play button. */
export const withStoreMenu = (trail: HTMLElement, row: QuickSearchRow) => {
  for (const link of trail.querySelectorAll('a'))
    link.classList.add('max-sm:hidden!')
  const play = trail.querySelector('[data-qs-play]')
  const menu = makeStoreMenu(row.title, row.streams ?? [])
  if (play) play.before(...menu)
  else trail.append(...menu)
  return trail
}
