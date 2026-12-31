/**
 * Anime and manga by their whole title or synonym.
 *
 * @module domains/news/services/subject-lookup/works
 */
import { newsDraftRepository } from '@news/repositories/news-draft'
import { titleKey } from '@news/utils/story-candidates'
import { search } from './search'
import type { SubjectMatch, SubjectQuery } from './types'

/** The search finds them; their titles and synonyms decide. */
export const findWorks = async ({
  name,
  kind,
  hints,
}: SubjectQuery): Promise<SubjectMatch[]> => {
  const names = [name, ...(hints?.names ?? [])]
  const types =
    kind === 'anime' || kind === 'manga'
      ? [kind]
      : (['anime', 'manga'] as const)
  const refs = await Promise.all(
    types.map(async (type) => {
      const hits = await Promise.all(names.map((one) => search(one, type)))
      const ids = new Set(hits.flat().map((hit) => hit.id))
      return [...ids].map((id) => ({ type, id }))
    })
  )
  if (refs.flat().length === 0) return []
  const { found } = await newsDraftRepository.readCandidates(refs.flat())
  const keys = new Set(names.map(titleKey))
  return found
    .filter(({ title, titles = [] }) =>
      [title, ...titles].some((one) => keys.has(titleKey(one)))
    )
    .map(({ type, id, title, start }) => ({
      type,
      id,
      name: title,
      year: start ? Number(start.slice(0, 4)) : null,
      match: 'possible' as const,
    }))
}
