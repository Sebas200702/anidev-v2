/**
 * Grows a paged list in place, as the person chose.
 *
 * @module shared/components/list-feed/controller
 * @remarks
 * `<html data-list-loading>` is absent (page links), `more` or `scroll`. The
 * next part is the next page's own HTML, so every list works the same and
 * needs no endpoint. A failure brings the page links back.
 */
import { mergeItems } from './merge'
import { keepPlace } from './keep-place'
import { readParts, saveParts } from './memory'

/** Fired on `document` after items were appended. */
export const LIST_APPENDED_EVENT = 'list:appended'

/** How far ahead infinite scroll asks for the next part. */
const AHEAD = '600px'

export interface ListFeedDeps {
  request?: (url: string) => Promise<Response>
}

export const mountListFeed = (
  host: HTMLElement,
  { request = (url) => fetch(url) }: ListFeedDeps = {}
): (() => void) => {
  const feed = host.dataset.feed ?? ''
  const find = <T extends HTMLElement>(part: string) =>
    host.querySelector<T>(`[data-feed-${part}]`)
  const [pages, controls, button, error, skeleton] = [
    'pages',
    'controls',
    'more',
    'error',
    'skeleton',
  ].map((part) => find(part))
  const idleLabel = button?.textContent ?? ''
  let next = pages?.querySelector('a[rel="next"]')?.getAttribute('href') ?? null
  let parts = 0
  let busy = false
  let failed = false
  let observer: IntersectionObserver | undefined
  let wanted = readParts(feed)

  const mode = () => document.documentElement.dataset.listLoading
  const paint = () => {
    const isFeed = mode() === 'more' || mode() === 'scroll'
    if (pages) pages.hidden = isFeed && !failed
    if (controls) controls.hidden = !isFeed || (!next && !busy)
    if (error) error.hidden = !failed
    if (skeleton) skeleton.hidden = !busy
    if (button) {
      button.textContent = failed ? (button.dataset.retry ?? '') : idleLabel
      button.toggleAttribute('disabled', busy)
      button.setAttribute('aria-busy', String(busy))
    }
    observer?.disconnect()
    if (mode() !== 'scroll' || !button || !next || busy || failed) return
    if (typeof IntersectionObserver === 'undefined') return
    observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void load()
      },
      { root: document.getElementById('app'), rootMargin: AHEAD }
    )
    observer.observe(button)
  }

  const load = async (): Promise<boolean> => {
    if (busy || !next) return false
    busy = true
    failed = false
    paint()
    try {
      const response = await request(next)
      if (!response.ok) throw new Error(`List part ${response.status}`)
      const page = new DOMParser().parseFromString(
        await response.text(),
        'text/html'
      )
      if (!host.isConnected) return false
      for (const name of feed.split(' ')) {
        const selector = `[data-feed-list="${name}"]`
        const sources = page.querySelectorAll(selector)
        document.querySelectorAll(selector).forEach((list, index) => {
          const source = sources[index]
          if (source) mergeItems(list, source)
        })
      }
      next =
        page
          .querySelector(`list-feed[data-feed="${feed}"] a[rel="next"]`)
          ?.getAttribute('href') ?? null
      saveParts(feed, ++parts)
      document.dispatchEvent(new CustomEvent(LIST_APPENDED_EVENT))
      return true
    } catch {
      failed = true
      return false
    } finally {
      busy = false
      paint()
    }
  }

  const restore = async (wanted: number) => {
    const goBack = keepPlace()
    while (parts < wanted && (await load()));
    goBack()
  }

  // A client navigation mounts before `<html>` carries the preference.
  const apply = () => {
    paint()
    if (wanted > parts && (mode() === 'more' || mode() === 'scroll')) {
      const target = wanted
      wanted = 0
      void restore(target)
    }
  }

  const press = () => void load()
  button?.addEventListener('click', press)
  document.addEventListener('settings:applied', apply)
  apply()

  return () => {
    observer?.disconnect()
    button?.removeEventListener('click', press)
    document.removeEventListener('settings:applied', apply)
  }
}
