/**
 * Whether the manga Overview has anything to show.
 *
 * @module domains/manga/utils/manga-page/overview
 */
import { MANGA_NO_SYNOPSIS } from '@manga/constants'
import { mapMangaAdaptation } from '@manga/mappers/manga-adaptation'
import type { MangaPage } from '@manga/services/manga-page'

/** Whether the synopsis is real text, not blank or the stand-in line. */
export const hasMangaSynopsis = (synopsis: string): boolean =>
  synopsis.trim() !== '' && synopsis !== MANGA_NO_SYNOPSIS

/** No Overview section has data: the page says so instead of a blank column. */
export const isBareOverview = ({
  full,
  publication,
  readingOrder,
  characters,
  staff,
  relatedAnime,
  relatedWorks,
}: MangaPage): boolean =>
  !hasMangaSynopsis(full.synopsis) &&
  !mapMangaAdaptation(publication?.animeStart, publication?.animeEnd) &&
  readingOrder.length < 2 &&
  [characters, staff, relatedAnime, relatedWorks].every(
    (list) => list.length === 0
  )
