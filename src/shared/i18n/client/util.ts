/**
 * Language of the page, for code running in the browser.
 *
 * @module shared/i18n/client/util
 * @remarks
 * The server embeds only the page language's dictionary (`MessagesData`), so
 * client bundles carry no translations, just the English fallback.
 */
import { DEFAULT_LOCALE, type Locale, LOCALES } from '@shared/i18n/locales'
import type { Messages, Translation } from '@shared/i18n/messages'
import { localizeHref } from '@shared/i18n/path'

/** Language of the current document, from `<html lang>`. */
export const pageLocale = (): Locale =>
  LOCALES.find(({ tag }) => tag === globalThis.document?.documentElement.lang)
    ?.tag ?? DEFAULT_LOCALE

/**
 * Reads an embedded dictionary. Read it when drawing, not at import: a page
 * swap replaces the element.
 *
 * @param id - Name given to `MessagesData`
 * @param english - Source dictionary, used when the page embeds none
 */
export const readMessages = <T extends Messages>(
  id: string,
  english: T
): Translation<T> => {
  const fallback = english as unknown as Translation<T>
  const node = globalThis.document?.querySelector?.(
    `script[data-messages="${id}"]`
  )
  return node?.textContent ? JSON.parse(node.textContent) : fallback
}

const localizeLink = (event: Event): void => {
  const target = event.target as Element | null
  const link = target?.closest?.('a[href]:not([hreflang])')
  const href = link?.getAttribute('href')
  if (!link || !href) return
  const localized = localizeHref(href, pageLocale())
  if (localized !== href) link.setAttribute('href', localized)
}

interface Preparation extends Event {
  to: URL
  navigationType: string
}

// Back and forward return to the URL as it was, whatever its language.
const localizeNavigation = (event: Event): void => {
  const preparation = event as Preparation
  const { to, navigationType } = preparation
  if (navigationType === 'traverse' || to.origin !== location.origin) return
  const path = localizeHref(to.pathname, pageLocale())
  if (path === to.pathname) return
  preparation.to = new URL(`${path}${to.search}${to.hash}`, to)
}

/**
 * Keeps links drawn by scripts and islands in the page language. The server
 * rewrites its own; this catches the rest right before they are used, in the
 * capture phase so the page router sees the final URL.
 */
export const followPageLocale = (doc: Document): void => {
  for (const type of ['pointerdown', 'click', 'auxclick', 'contextmenu']) {
    doc.addEventListener(type, localizeLink, true)
  }
  doc.addEventListener('astro:before-preparation', localizeNavigation)
}
