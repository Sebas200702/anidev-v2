/**
 * Characters by their whole name, sure only when the sources give the work of
 * the single one.
 *
 * @module domains/news/services/subject-lookup/characters
 */
import { titleKey } from '@news/utils/story-candidates'
import { nameKey } from '@news/utils/story-input/clashes'
import { search } from './search'
import type { CharacterMatch, CharacterQuery } from './types'

export const findCharacters = async ({
  name,
  hints,
}: CharacterQuery): Promise<CharacterMatch[]> => {
  const key = nameKey(name)
  const hits = (await search(name, 'characters')).filter(
    (hit) => hit.name && nameKey(hit.name) === key
  )
  const works = new Set((hints?.knownFor ?? []).map(titleKey))
  return hits.map(({ id, name: found, work }) => ({
    type: 'character',
    id,
    name: found as string,
    year: null,
    match:
      hits.length === 1 && work && works.has(titleKey(work))
        ? 'sure'
        : 'possible',
  }))
}
