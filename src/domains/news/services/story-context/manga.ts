/**
 * @module domains/news/services/story-context/manga
 */
import { mangaPageService } from '@manga/services/manga-page'
import type { CatalogContext } from '@news/utils/story-input'

const WRITES = /story|author|original creator/i
const known = (value?: string | null) =>
  value && value !== 'Unknown' ? value : null

/** Our catalog keeps "Ukai, Yuushi"; an article writes "Yuushi Ukai". */
const written = (name: string) => name.split(', ').reverse().join(' ')

export const mangaContext = async (id: number): Promise<CatalogContext> => {
  const { value } = await mangaPageService.getMangaPage(id)
  const { full, relatedAnime } = value
  const credits = full.staff.map(({ role, name }) => ({
    role: role ?? '',
    name: written(name),
  }))
  return {
    name: full.title,
    synopsis: full.synopsis,
    format: known(full.type),
    studios: [],
    source: null,
    sourceTitle: null,
    genres: full.genres.map(({ name }) => name),
    themes: full.themes.map(({ name }) => name),
    demographics: full.demographics.map(({ name }) => name),
    previous: [],
    announced: null,
    cast: [],
    staff: [],
    print: {
      authors: [
        ...new Set(
          credits.filter((c) => WRITES.test(c.role)).map((c) => c.name)
        ),
      ].slice(0, 3),
      magazine: known(full.serialization),
      volumes: full.volumes || null,
      anime: relatedAnime
        .map(({ title, year }) => ({ title, year: year ?? null }))
        .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999)),
    },
    holds: {
      status: 'finished',
      titles: [full.title],
      cast: [],
      songs: [],
      trailerId: null,
    },
  }
}
