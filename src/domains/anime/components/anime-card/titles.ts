/**
 * Title of a card in the language the person chose.
 *
 * @module domains/anime/components/anime-card/titles
 * @remarks
 * The HTML of a card is the same for everybody (Romaji, with the other titles
 * in `data-title-en` / `data-title-ja`), so the edge cache stays shared. The
 * boot script of the settings sets `data-title-lang` on `<html>`; this swaps
 * the text in the browser.
 */

import { ANIME_TAB_SWAPPED_EVENT } from '@anime/utils/anime-detail-tab'
import { LIST_APPENDED_EVENT } from '@components/list-feed/controller'

export type TitleLang = 'romaji' | 'en' | 'ja'

interface Titles {
  main: string
  en?: string | null
  ja?: string | null
}

/** The title in `lang`, or the main one when that one is missing. */
export const pickTitle = (
  lang: TitleLang,
  { main, en, ja }: Titles
): string => {
  const chosen = { romaji: null, en, ja }[lang]
  return chosen?.trim() ? chosen : main
}

const MAIN = 'titleMain'
const RELOADED = 'anidev:title-reload'

/**
 * The server wrote these titles, so the Romaji ones are not here to swap back:
 * the page is asked for again, once.
 */
const isDrawnInAnotherLanguage = (lang: TitleLang) => {
  const served = document.documentElement.dataset.servedTitle
  if (!served || served === lang) {
    sessionStorage.removeItem(RELOADED)
    return false
  }
  if (sessionStorage.getItem(RELOADED) === lang) return false
  sessionStorage.setItem(RELOADED, lang)
  location.reload()
  return true
}

/** Puts the chosen title on every marked element under `root`. */
export const applyCardTitles = (root: ParentNode = document) => {
  const lang = (document.documentElement.dataset.titleLang ??
    'romaji') as TitleLang
  if (isDrawnInAnotherLanguage(lang)) return
  for (const element of root.querySelectorAll<HTMLElement>(
    '[data-title-en], [data-title-ja]'
  )) {
    element.dataset[MAIN] ??= element.textContent ?? ''
    element.textContent = pickTitle(lang, {
      main: element.dataset[MAIN] ?? '',
      en: element.dataset.titleEn,
      ja: element.dataset.titleJa,
    })
  }
}

let isWatching = false

/** Applies the titles now, after each navigation and after each change. */
export const watchCardTitles = () => {
  applyCardTitles()
  if (isWatching) return
  isWatching = true
  document.addEventListener('astro:page-load', () => applyCardTitles())
  document.addEventListener('settings:applied', () => applyCardTitles())
  document.addEventListener(ANIME_TAB_SWAPPED_EVENT, () => applyCardTitles())
  document.addEventListener(LIST_APPENDED_EVENT, () => applyCardTitles())
}
