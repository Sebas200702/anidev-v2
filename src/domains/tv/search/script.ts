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
import type { AnimeCard } from '@anime/types'
import { setPictureSource } from '@components/picture/client'
import { clientText } from '@shared/i18n/translate/client'
import { tvAnimeHref } from '@tv/utils/tv-href'

const WAIT_MS = 350
export const TV_SEARCH_LIMIT = 24

/** Asks the public catalog search for anime. */
export const searchAnime = async (
  term: string,
  signal: AbortSignal
): Promise<AnimeCard[]> => {
  const query = new URLSearchParams({
    q: term,
    type: 'anime',
    limit: String(TV_SEARCH_LIMIT),
  })
  const response = await fetch(`/api/search?${query}`, { signal })
  if (!response.ok) throw new Error(`search answered ${response.status}`)
  const body = (await response.json()) as { data?: AnimeCard[] }
  return body.data ?? []
}

const drawCard = (
  template: HTMLTemplateElement,
  anime: AnimeCard
): HTMLAnchorElement | null => {
  const card = template.content.firstElementChild?.cloneNode(true)
  if (!(card instanceof HTMLAnchorElement)) return null
  card.href = tvAnimeHref(anime.malId)
  const title = card.querySelector<HTMLElement>('[data-tv-title]')
  if (title) {
    title.textContent = anime.title
    if (anime.titleEnglish) title.dataset.titleEn = anime.titleEnglish
    if (anime.titleJapanese) title.dataset.titleJa = anime.titleJapanese
  }
  const meta = card.querySelector('[data-tv-meta]')
  if (meta)
    meta.textContent = [anime.score && `★ ${anime.score}`, anime.year || '']
      .filter(Boolean)
      .join(' · ')
  const image = card.querySelector('img')
  if (image) setPictureSource(image, anime.imageUrl)
  return card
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
  const grid = document.querySelector<HTMLElement>('[data-tv-results]')
  const status = document.querySelector<HTMLElement>('[data-tv-search-status]')
  const template = document.querySelector<HTMLTemplateElement>(
    'template[data-tv-result]'
  )
  if (!input || !grid || !status || !template || input.dataset.bound) return
  input.dataset.bound = 'true'
  let timer: ReturnType<typeof setTimeout> | undefined
  let request: AbortController | undefined

  const run = async (term: string) => {
    request?.abort()
    request = new AbortController()
    const { signal } = request
    keepInAddress(term)
    if (!term) return
    status.textContent = clientText('Searching…')
    try {
      const found = await searchAnime(term, signal)
      grid.replaceChildren(
        ...found.flatMap((anime) => drawCard(template, anime) ?? [])
      )
      applyCardTitles(grid)
      status.textContent = found.length
        ? clientText('Results for “{term}”', { term })
        : clientText('Nothing found for “{term}”', { term })
    } catch {
      if (!signal.aborted)
        status.textContent = clientText('The search did not answer. Try again.')
    }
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
