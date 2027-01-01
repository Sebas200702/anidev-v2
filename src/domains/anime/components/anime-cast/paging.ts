/**
 * Server paging of the full cast (`?page=`, `?lang=`): one page and one dub
 * language are rendered, everything else is a link away.
 *
 * @module domains/anime/components/anime-cast/paging
 */
import { parsePageParam } from '@producer/utils/producer-pagination'
import type { AnimeCharacter } from '@anime/types'
import { getCastLanguages } from './helpers'

/** Cards of one page: divides into every column count of the cast grid. */
export const CAST_PAGE_SIZE = 24

/**
 * The page and dub language a request asks for.
 *
 * @param characters - The whole cast
 * @param params - Query of the page URL; unknown values fall back
 * @returns The cards of the page, its position and the languages of the whole
 * cast (`language` is `undefined` when nobody is voiced)
 */
export const getCastPage = (
  characters: AnimeCharacter[],
  params: URLSearchParams,
  size: number = CAST_PAGE_SIZE
) => {
  const languages = getCastLanguages(characters)
  const requested = params.get('lang')
  const language = languages.find(({ id }) => id === requested) ?? languages[0]
  const pageCount = Math.max(1, Math.ceil(characters.length / size))
  const page = Math.min(parsePageParam(params.get('page')), pageCount)
  const start = (page - 1) * size
  const shown = characters.slice(start, start + size)
  return { shown, page, pageCount, languages, language }
}

/**
 * Link to a page of the cast, relative to the Characters tab.
 *
 * @remarks Page 1 keeps its `?page=1`: the tab bar script swaps in links
 * without a query instead of navigating.
 */
export const buildCastHref = (page: number, language?: string): string => {
  const lang = language ? `&lang=${language}` : ''
  return `?page=${page}${lang}#characters`
}
