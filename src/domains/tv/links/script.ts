/**
 * Keeps the viewer in TV mode: the sections shared with the site link to its
 * pages, and here they open the ones of the TV.
 *
 * @module domains/tv/links/script
 */
import { pageLocale } from '@shared/i18n/client'
import { localizeHref, splitLocalePath } from '@shared/i18n/path'
import { reveal } from '@tv/focus/dom'
import { toTvPage } from './util'

/** The link behind a click, when TV mode has a page for it. */
const readTarget = ({ target }: Event): string | undefined => {
  const link = (target as Element | null)?.closest<HTMLAnchorElement>('a[href]')
  // A choice drawn over a link: its own script answers.
  if (!link || link.getAttribute('role') === 'button') return undefined
  const url = new URL(link.href, location.href)
  if (url.origin !== location.origin) return undefined
  return toTvPage(splitLocalePath(url.pathname).path + url.search)
}

const onClick = (event: MouseEvent): void => {
  const page = readTarget(event)
  if (!page) return
  event.preventDefault()
  // The player of the site would take the songs, and it is not here.
  event.stopImmediatePropagation()
  void import('astro:transitions/client').then((router) =>
    router.navigate(localizeHref(page, pageLocale()))
  )
}

/** An answered choice shows its button: the focus goes there. */
const followChoice = ({ target }: Event): void => {
  const choice = (target as Element).closest(
    'input[type="radio"],[data-quiz-choice]'
  )
  const next = [
    ...(choice
      ?.closest('[data-closing-cta]')
      ?.querySelectorAll<HTMLElement>('a.button-primary') ?? []),
  ].find((link) => link.getClientRects().length > 0)
  if (!next) return
  next.focus({ preventScroll: true })
  reveal(next)
}

/** Runs on every TV page; safe to call again. */
export const bindTvLinks = (): void => {
  const root = document.documentElement
  if (root.dataset.tvLinks !== undefined) return
  root.dataset.tvLinks = ''
  // Before every listener of the document: the songs have one of their own.
  window.addEventListener('click', onClick, { capture: true })
  document.addEventListener('change', followChoice)
  document.addEventListener('click', followChoice)
}
