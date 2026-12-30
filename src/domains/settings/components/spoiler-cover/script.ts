/**
 * Uncovers a spoiler when it is pressed.
 *
 * @module domains/settings/components/spoiler-cover/script
 * @remarks
 * What to cover is decided by `data-spoilers` on `<html>`, a list of the
 * kinds (`thumb`, `title`, `synopsis`, `cast`); every `[data-spoiler]` of a
 * listed kind is covered by CSS until it has `data-revealed`. While covered,
 * the part becomes a button with a label, so screen readers say what is there
 * without reading it; pressing it (click, Enter or Space) uncovers it for the
 * rest of the page and does not follow the link around it; the next press
 * goes on to the link. Only a part with nothing interactive in or around it
 * (and that is not a heading) becomes a button; the rest keeps its own
 * semantics and stays readable for screen readers, since the cover is visual.
 */
import { clientText } from '@shared/i18n/translate/client'
export const SPOILER_LABEL = 'Hidden to avoid spoilers, press to show'

const SELECTOR = '[data-spoiler]'
const REVEAL_ALL = '[data-spoiler-reveal-all]'

/** Parts of the page that are covered right now. */
const getCovered = () => {
  const kinds = getCoveredKinds(document.documentElement)
  return [...document.querySelectorAll<HTMLElement>(SELECTOR)].filter(
    (element) => isCovered(element, kinds)
  )
}

/** Shows the "Show spoilers" button only while something is covered. */
const syncRevealAll = () => {
  const covered = getCovered().length > 0
  for (const button of document.querySelectorAll<HTMLElement>(REVEAL_ALL)) {
    button.hidden = !covered
  }
}

/** Uncovers every covered part of the page; focus goes to the first one. */
export const revealAllSpoilers = () => {
  const covered = getCovered()
  for (const element of covered) element.dataset.revealed = ''
  markSpoilers()
  const first = covered[0]
  if (first && !first.hasAttribute('tabindex')) first.tabIndex = -1
  first?.focus({ preventScroll: true })
}

/** Kinds the person covers. */
export const getCoveredKinds = (root: HTMLElement): string[] =>
  (root.dataset.spoilers ?? '').split(' ').filter(Boolean)

/** Whether the part is covered right now. */
export const isCovered = (element: HTMLElement, kinds: readonly string[]) =>
  kinds.includes(element.dataset.spoiler ?? '') &&
  element.dataset.revealed === undefined

/** Whether the part can be a button without nesting interactive content. */
const canBeButton = (element: HTMLElement) =>
  !element.closest('a, button, h1, h2, h3, h4, h5, h6') &&
  !element.querySelector('a, button')

/** Makes the covered parts pressable and gives the rest back as they were. */
export const markSpoilers = (scope: ParentNode = document) => {
  const kinds = getCoveredKinds(document.documentElement)
  for (const element of scope.querySelectorAll<HTMLElement>(SELECTOR)) {
    if (isCovered(element, kinds) && canBeButton(element)) {
      element.setAttribute('role', 'button')
      element.tabIndex = 0
      element.setAttribute('aria-label', clientText(SPOILER_LABEL))
      element.title = clientText(SPOILER_LABEL)
      element.dataset.spoilerArmed = ''
    } else if (element.dataset.spoilerArmed !== undefined) {
      element.removeAttribute('role')
      element.removeAttribute('tabindex')
      element.removeAttribute('aria-label')
      element.removeAttribute('title')
      delete element.dataset.spoilerArmed
    }
  }
  syncRevealAll()
}

/** Uncovers a part and tells screen readers it is the content now. */
export const revealSpoiler = (element: HTMLElement) => {
  element.dataset.revealed = ''
  markSpoilers(element.parentElement ?? document)
}

const findCovered = (target: EventTarget | null) => {
  const element = (target as Element | null)?.closest<HTMLElement>(SELECTOR)
  return element &&
    isCovered(element, getCoveredKinds(document.documentElement))
    ? element
    : undefined
}

let ready = false

/** Listens once for the whole document; safe to call from every page. */
export const initSpoilerCover = () => {
  markSpoilers()
  if (ready) return
  ready = true
  // Capture, so the link around a covered part is not followed.
  document.addEventListener(
    'click',
    (event) => {
      if ((event.target as Element | null)?.closest(REVEAL_ALL)) {
        revealAllSpoilers()
        return
      }
      const element = findCovered(event.target)
      if (!element) return
      event.preventDefault()
      event.stopPropagation()
      revealSpoiler(element)
    },
    true
  )
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      const element = findCovered(event.target)
      if (!element) return
      event.preventDefault()
      event.stopPropagation()
      revealSpoiler(element)
    },
    true
  )
  document.addEventListener('settings:applied', () => markSpoilers())
  document.addEventListener('astro:page-load', () => markSpoilers())
}
