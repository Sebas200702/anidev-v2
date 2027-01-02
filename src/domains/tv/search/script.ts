/**
 * Live results of the TV search.
 *
 * @module domains/tv/search/script
 * @remarks
 * Searches while typing, since a remote has no comfortable "submit". The
 * keyboard stays open because the page is not navigated; the address only
 * records the term, so Back from a result finds the same list.
 */
import { applyCardTitles } from '@anime/components/anime-card/titles'
import { setPictureSource } from '@components/picture/client'
import { SEARCH_QUERY_MIN_LENGTH } from '@search/constants/catalog'
import { pageLocale } from '@shared/i18n/client'
import { clientText } from '@shared/i18n/translate/client'
import { TV_SEARCH_LIMIT } from '@tv/search/constants'
import {
  mapTvCards,
  TV_CATALOGS,
  type TvCardData,
  type TvCatalog,
} from '@tv/utils/card-data'

const WAIT_MS = 350

/** Asks the public catalog search for one catalog. */
export const searchCatalog = async (
  catalog: TvCatalog,
  term: string,
  signal: AbortSignal
): Promise<TvCardData[]> => {
  const query = new URLSearchParams({
    q: term,
    type: catalog,
    limit: String(TV_SEARCH_LIMIT),
  })
  const response = await fetch(`/api/search?${query}`, { signal })
  if (!response.ok) throw new Error(`search answered ${response.status}`)
  const body = (await response.json()) as {
    data?: Parameters<typeof mapTvCards>[1]
  }
  return mapTvCards(catalog, body.data ?? [], pageLocale())
}

const drawCard = (data: TvCardData): HTMLAnchorElement | null => {
  const card = document
    .querySelector<HTMLTemplateElement>(
      `template[data-tv-result="${data.shape}"]`
    )
    ?.content.firstElementChild?.cloneNode(true)
  if (!(card instanceof HTMLAnchorElement)) return null
  card.href = data.href
  const title = card.querySelector<HTMLElement>('[data-tv-title]')
  if (title) {
    title.textContent = data.title
    if (data.titleEnglish) title.dataset.titleEn = data.titleEnglish
    if (data.titleJapanese) title.dataset.titleJa = data.titleJapanese
  }
  const meta = card.querySelector('[data-tv-meta]')
  if (meta) meta.textContent = data.meta
  const image = card.querySelector('img')
  if (image) setPictureSource(image, data.imageUrl)
  return card
}

/** Draws the rail of a catalog; one with nothing to show is hidden. */
const fillRail = (
  results: HTMLElement,
  catalog: TvCatalog,
  cards: readonly TvCardData[]
): void => {
  const rail = results.querySelector<HTMLElement>(`[data-tv-rail="${catalog}"]`)
  const track = rail?.querySelector('[data-tv-track]')
  if (!rail || !track) return
  track.replaceChildren(...cards.flatMap((card) => drawCard(card) ?? []))
  track.scrollLeft = 0
  rail.hidden = cards.length === 0
}

const keepInAddress = (term: string): void => {
  const url = new URL(location.href)
  if (term) url.searchParams.set('q', term)
  else url.searchParams.delete('q')
  history.replaceState(history.state, '', url)
}

/** Wires the search field of the page shown, if it has one. */
export const initTvSearch = (): void => {
  const input = document.querySelector<HTMLInputElement>('[data-tv-search]')
  const results = document.querySelector<HTMLElement>('[data-tv-results]')
  const status = document.querySelector<HTMLElement>('[data-tv-search-status]')
  if (!input || !results || !status || input.dataset.bound) return
  input.dataset.bound = 'true'
  let timer: ReturnType<typeof setTimeout> | undefined
  let request: AbortController | undefined

  const run = async (term: string) => {
    request?.abort()
    request = new AbortController()
    const { signal } = request
    keepInAddress(term)
    if (!term) return
    if (term.length < SEARCH_QUERY_MIN_LENGTH) {
      status.textContent = clientText('Type at least {count} letters', {
        count: SEARCH_QUERY_MIN_LENGTH,
      })
      return
    }
    status.textContent = clientText('Searching…')
    const found = await Promise.allSettled(
      TV_CATALOGS.map((catalog) => searchCatalog(catalog, term, signal))
    )
    if (signal.aborted) return
    // A catalog that fails is an empty rail; the others still help.
    const lists = found.map((answer) =>
      answer.status === 'fulfilled' ? answer.value : []
    )
    for (const [index, catalog] of TV_CATALOGS.entries())
      fillRail(results, catalog, lists[index])
    applyCardTitles(results)
    if (found.every((answer) => answer.status === 'rejected'))
      status.textContent = clientText('The search did not answer. Try again.')
    else
      status.textContent = lists.some((list) => list.length > 0)
        ? clientText('Results for “{term}”', { term })
        : clientText('Nothing found for “{term}”', { term })
  }
  const getTerm = () => input.value.trim()
  input.addEventListener('input', () => {
    clearTimeout(timer)
    timer = setTimeout(() => void run(getTerm()), WAIT_MS)
  })
  input.form?.addEventListener('submit', (event) => {
    event.preventDefault()
    clearTimeout(timer)
    void run(getTerm())
    // Closes the keyboard of the TV, which covers the results.
    input.blur()
    input.focus()
  })
}
