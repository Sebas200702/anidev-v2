/**
 * The works of a person the site itself may show: the catalog's notable ones,
 * then the best scored credits, then the voice roles.
 *
 * @module domains/news/tools/person-dossier/works
 */
import { personService } from '@people/services/person'
import type { PersonCredit, PersonProfile, PersonVoice } from '@people/types'
import { written } from '@news/tools/shared'
import type { PersonWork } from './types'

const page = { page: 1, limit: 100 }

const credit = (c: PersonCredit): PersonWork => ({
  type: c.medium,
  id: c.malId,
  title: c.title,
  year: c.year,
  role: c.positions.slice(0, 2).join(', '),
})

const voice = ({ character, anime }: PersonVoice): PersonWork[] =>
  anime.slice(0, 1).map((a) => ({
    type: 'anime',
    id: a.malId,
    title: a.title,
    year: null,
    role: `voice of ${written(character.name)}`,
  }))

/** Every credit and voice role, the best first, one line per work. */
export const personWorks = async (
  id: number,
  { notableWorks }: PersonProfile
): Promise<PersonWork[]> => {
  const [manga, anime, voices] = await Promise.all([
    personService.getCredits(id, { ...page, medium: 'manga' }),
    personService.getCredits(id, { ...page, medium: 'anime' }),
    personService.getVoices(id, { page: 1, limit: 20, language: 'Japanese' }),
  ])
  const credits = [...manga.value.list, ...anime.value.list].sort(
    (a, b) => (b.score ?? 0) - (a.score ?? 0)
  )
  const all = [
    ...notableWorks.cards.map(credit),
    ...credits.map(credit),
    ...voices.value.list.flatMap(voice),
  ]
  const byWork = new Map<string, PersonWork>()
  for (const work of all) {
    const key = `${work.type}:${work.id}`
    if (!byWork.has(key)) byWork.set(key, work)
  }
  return [...byWork.values()]
}
