/**
 * What to continue on the TV pages: the rail of the home and the resume
 * button of an anime.
 *
 * @module domains/tv/continue/script
 * @remarks
 * Filled in the browser, as on the site: guests keep their progress on the
 * device and the server does not know it.
 */
import { applyCardTitles } from '@anime/components/anime-card/titles'
import { setPictureSource } from '@components/picture/client'
import { loadContinue } from '@search/components/continue-shelf/load'
import { toCardView } from '@search/components/continue-shelf/view-model'
import type { ContinueAnimeItem } from '@search/components/continue-shelf/types'
import { clientText } from '@shared/i18n/translate/client'
import { toTvHref } from '@tv/utils/tv-href'

const loadAnime = async (): Promise<ContinueAnimeItem[]> => {
  const { items } = await loadContinue(new Set(['anime'] as const))
  return items.filter(
    (item): item is ContinueAnimeItem => item.kind === 'anime'
  )
}

const drawCard = (
  template: HTMLTemplateElement,
  item: ContinueAnimeItem
): HTMLElement | null => {
  const card = template.content.firstElementChild?.cloneNode(true)
  const view = toCardView(item)
  const href = toTvHref(view.href)
  if (!(card instanceof HTMLAnchorElement) || !href) return null
  card.href = href
  const title = card.querySelector<HTMLElement>('[data-tv-title]')
  if (title) {
    title.textContent = view.title
    if (view.titleEnglish) title.dataset.titleEn = view.titleEnglish
    if (view.titleJapanese) title.dataset.titleJa = view.titleJapanese
  }
  const meta = card.querySelector('[data-tv-meta]')
  if (meta)
    meta.textContent = [view.label, view.detail].filter(Boolean).join(' · ')
  const image = card.querySelector('img')
  if (image) {
    image.addEventListener(
      'error',
      () => setPictureSource(image, view.fallbackUrl),
      { once: true }
    )
    setPictureSource(image, view.imageUrl)
  }
  card
    .querySelector('[data-progress-bar]')
    ?.setAttribute('aria-valuenow', String(view.percent))
  const fill = card.querySelector<HTMLElement>('[data-progress-fill]')
  if (fill) fill.style.width = `${view.percent}%`
  return card
}

const fillRail = async (rail: HTMLElement): Promise<void> => {
  const template = document.querySelector<HTMLTemplateElement>(
    'template[data-tv-continue]'
  )
  if (!template) return
  const cards = (await loadAnime())
    .map((item) => drawCard(template, item))
    .filter((card): card is HTMLElement => card !== null)
  rail.querySelector('[data-tv-track]')?.replaceChildren(...cards)
  rail.hidden = cards.length === 0
  applyCardTitles(rail)
}

const fillResume = async (link: HTMLAnchorElement): Promise<void> => {
  const malId = Number(link.dataset.tvResume)
  const item = (await loadAnime()).find(({ animeId }) => animeId === malId)
  const href = item && toTvHref(item.href)
  if (!href) return
  link.href = href
  const label = link.querySelector('[data-tv-label]')
  if (label)
    label.textContent = clientText('Continue episode {number}', {
      number: item.episodeNumber,
    })
}

/** Fills whatever the page shown has of it. */
export const hydrateTvContinue = async (): Promise<void> => {
  const rail = document.querySelector<HTMLElement>('[data-tv-rail="continue"]')
  const link = document.querySelector<HTMLAnchorElement>('[data-tv-resume]')
  await Promise.all([rail && fillRail(rail), link && fillResume(link)])
}

/** Runs on every TV page; safe to call again. */
export const bindTvContinue = (): void => {
  const root = document.documentElement
  if (root.dataset.tvContinue !== undefined) return
  root.dataset.tvContinue = ''
  document.addEventListener('astro:page-load', () => {
    void hydrateTvContinue().catch(() => undefined)
  })
}
