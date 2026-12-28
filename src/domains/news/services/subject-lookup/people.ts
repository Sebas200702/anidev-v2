/**
 * People by their whole name, and whether a second fact backs the only one.
 *
 * @module domains/news/services/subject-lookup/people
 */
import { isBacked, titleKey } from '@news/utils/story-candidates'
import { nameKey } from '@news/utils/story-input/clashes'
import { logger } from '@utils/logger-util'
import { search } from './search'
import type { SubjectMatch, SubjectQuery } from './types'

/** A title before its subtitle, if it is long enough to mean that work. */
const SUBTITLE = /^(.*?)(?::|\s[-–—])/
const MIN_MAIN = 6

const withMain = (title: string) => {
  const main = SUBTITLE.exec(title)?.[1].trim() ?? ''
  return main.length < MIN_MAIN ? [title] : [title, main]
}

/** Every work of theirs; without them a known work backs nothing. */
const worksOf = async (id: number): Promise<string[]> => {
  try {
    const { personService } = await import('@people/services/person')
    const read = async (medium: 'anime' | 'manga') => {
      const options = { medium, page: 1, limit: 100 }
      const { value } = await personService.getCredits(id, options)
      return value.list.flatMap((w) =>
        [w.title, w.titleEnglish ?? ''].flatMap(withMain)
      )
    }
    return (await Promise.all([read('manga'), read('anime')])).flat()
  } catch (error) {
    logger.warn({ reason: (error as Error).name }, 'Credits not read')
    return []
  }
}

/**
 * The search matches words as written, so a long vowel on either side is also
 * asked without it, then by each word; only a whole name is ever taken.
 */
const namesakes = async (name: string) => {
  const key = nameKey(name)
  const short = titleKey(name)
  for (const query of new Set([name, short, ...short.split(' ').reverse()])) {
    const found = (await search(query, 'staff')).filter(
      (hit) => hit.name && nameKey(hit.name) === key
    )
    if (found.length) return found
  }
  return []
}

export const findPeople = async ({
  name,
  hints = {},
}: SubjectQuery): Promise<SubjectMatch[]> => {
  const hits = await namesakes(name)
  const { died = null, age = null, knownFor = [] } = hints
  const facts = { kind: 'person' as const, names: [name], died, age, knownFor }
  return Promise.all(
    hits.map(async ({ id, name: found, birthday }) => {
      const birth = birthday ?? null
      const isSure =
        hits.length === 1 &&
        isBacked(facts, { birth, works: await worksOf(id) })
      return {
        type: 'staff' as const,
        id,
        name: found as string,
        year: birth ? Number(birth.slice(0, 4)) : null,
        match: isSure ? ('sure' as const) : ('possible' as const),
      }
    })
  )
}
