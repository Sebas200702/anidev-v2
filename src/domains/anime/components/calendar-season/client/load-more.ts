/**
 * Loads the next page of the season when "Load more" is reached or pressed.
 *
 * @module domains/anime/components/calendar-season/client/load-more
 * @remarks Any failure leaves the link, which opens the page itself.
 */

const fetchPage = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Season page ${response.status}`)
  return new DOMParser().parseFromString(await response.text(), 'text/html')
}

export const bindLoadMore = (
  root: HTMLElement,
  onAppend: () => void
): (() => void) => {
  const list = root.querySelector('[data-season-list]')
  const skeleton = root.querySelector<HTMLTemplateElement>(
    '[data-season-skeleton]'
  )
  let busy = false
  let failed = false

  const load = async () => {
    const more = root.querySelector<HTMLElement>('[data-season-more]')
    const url = more?.dataset.next
    if (!list || !more || !url || busy) return
    busy = true
    if (skeleton) list.append(skeleton.content.cloneNode(true))
    try {
      const page = await fetchPage(url)
      const next = page.querySelector<HTMLElement>('[data-season-more]')
      if (!next) throw new Error('Season page without its footer')
      for (const skeletonCard of list.querySelectorAll('[data-skeleton]')) {
        skeletonCard.remove()
      }
      list.append(...page.querySelectorAll('[data-season-page] > li'))
      more.replaceWith(next)
      onAppend()
      observe()
    } catch {
      failed = true
      for (const skeletonCard of list.querySelectorAll('[data-skeleton]')) {
        skeletonCard.remove()
      }
    } finally {
      busy = false
    }
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && !failed) void load()
    },
    { rootMargin: '600px' }
  )
  const observe = () => {
    observer.disconnect()
    const link = root.querySelector('[data-load-more]')
    if (link) observer.observe(link)
  }

  const onClick = (event: MouseEvent) => {
    const link = (event.target as HTMLElement).closest('[data-load-more]')
    if (!link || failed) return
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return
    event.preventDefault()
    void load()
  }
  // Capture: the view-transition router would navigate first.
  root.addEventListener('click', onClick, true)
  observe()

  return () => {
    observer.disconnect()
    root.removeEventListener('click', onClick, true)
  }
}
