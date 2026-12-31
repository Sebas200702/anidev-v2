/**
 * Tabs and search of the favourites step.
 *
 * @module domains/user/components/onboarding-favorites/browser
 */
import { clientText } from '@shared/i18n/translate/client'
import { applyCardTitles } from '@anime/components/anime-card/titles'
import type { FavoriteType } from '@user/mappers/favorite-item'
import { createCards } from './cards'
import { searchFavorites } from './search'

const SEARCH_DELAY_MS = 250
const SEARCH_FAILED = 'Search is not available. Try again in a moment.'

/**
 * Wires the tabs and the search.
 *
 * @param onCards - Runs when new cards are on screen, to mark the picked ones
 */
export const bindBrowser = (
  root: HTMLElement,
  onCards: () => void,
  signal: AbortSignal
) => {
  const find = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-${name}]`)
  const input = find<HTMLInputElement>('favorite-search')
  const clear = find('search-clear')
  const results = find('search-results')
  const status = find('search-status')
  const list = find('search-list')
  const tabs = [...root.querySelectorAll<HTMLElement>('[data-favorite-tab]')]
  const shelves = [
    ...root.querySelectorAll<HTMLElement>('[data-favorite-shelves]'),
  ]
  if (!input || !clear || !results || !status || !list) return

  let timer: ReturnType<typeof setTimeout> | undefined
  let request: AbortController | undefined
  const getType = () =>
    tabs.find((tab) => tab.getAttribute('aria-pressed') === 'true')?.dataset
      .favoriteTab as FavoriteType

  const show = (isSearching: boolean) => {
    results.hidden = !isSearching
    for (const shelf of shelves) {
      shelf.hidden = isSearching || shelf.dataset.favoriteShelves !== getType()
    }
  }

  const runSearch = async (query: string) => {
    const type = getType()
    request = new AbortController()
    const { signal: stale } = request
    try {
      const items = await searchFavorites(type, query, stale)
      if (stale.aborted) return
      list.replaceChildren(...createCards(root, items, type === 'music'))
      applyCardTitles(list)
      status.textContent = items.length
        ? clientText('Results for “{query}”', { query })
        : clientText(
            'Nothing found for “{query}”. Check the spelling or try another title.',
            { query }
          )
      onCards()
    } catch {
      if (stale.aborted) return
      list.replaceChildren()
      status.textContent = clientText(SEARCH_FAILED)
    }
    show(true)
  }

  const update = (delay = 0) => {
    clearTimeout(timer)
    request?.abort()
    const query = input.value.trim()
    clear.hidden = input.value === ''
    if (query) timer = setTimeout(() => runSearch(query), delay)
    else show(false)
  }

  const openTab = (tab: HTMLElement) => {
    for (const other of tabs) {
      other.setAttribute('aria-pressed', String(other === tab))
    }
    const label = tab.dataset.searchLabel ?? ''
    input.placeholder = label
    input.setAttribute('aria-label', label)
    // The old results belong to the other catalog.
    list.replaceChildren()
    status.textContent = clientText('Searching')
    update()
  }

  input.addEventListener('input', () => update(SEARCH_DELAY_MS), { signal })
  const onKeydown = (event: KeyboardEvent) => {
    // Enter would send the whole step.
    if (event.key !== 'Enter') return
    event.preventDefault()
    update()
  }
  input.addEventListener('keydown', onKeydown, { signal })
  const onClear = () => {
    input.value = ''
    update()
    input.focus()
  }
  clear.addEventListener('click', onClear, { signal })
  for (const tab of tabs) {
    tab.addEventListener('click', () => openTab(tab), { signal })
  }
  signal.addEventListener('abort', () => {
    clearTimeout(timer)
    request?.abort()
  })
  // The browser may restore what was typed before leaving.
  if (input.value) update()
}
