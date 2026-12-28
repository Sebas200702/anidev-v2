/**
 * Uncached load of one person profile.
 *
 * @module domains/people/services/person/load-profile
 */
import { findPictureCredit } from '@media/services/picture-credit'
import { personNotFound } from '@people/errors'
import { mapPersonProfile } from '@people/mappers/person'
import { entityFactsRepository } from '@people/repositories/entity-facts'
import { notableWorksRepository } from '@people/repositories/notable-works'
import { personProfileRepository } from '@people/repositories/person-profile'
import type { PersonProfile } from '@people/types'
import { toAwards } from '@people/utils/awards'
import {
  matchNotableWorks,
  namesWorks,
  workHrefs,
} from '@people/utils/notable-works'

/**
 * @throws {DomainError} `PERSON_NOT_FOUND`
 * @throws {InfraError} On database failure
 */
export const loadPersonProfile = async (
  malId: number
): Promise<PersonProfile> => {
  const row = await personProfileRepository.getPerson(malId)
  if (!row) throw personNotFound(malId)
  const [counts, links, facts, externalIds] = await Promise.all([
    personProfileRepository.getCounts(malId),
    personProfileRepository.getLinks(malId),
    entityFactsRepository.getStaffFacts(malId),
    entityFactsRepository.getStaffIds(malId),
  ])
  const profile = mapPersonProfile(row, counts, links, { facts, externalIds })
  const names = profile.facts.notable_work ?? []
  const awards = facts.filter((fact) => fact.kind === 'award')
  const credits =
    names.length > 0 || namesWorks(awards)
      ? await notableWorksRepository.getCreditTitles(malId)
      : []
  return {
    ...profile,
    pictureCredit: await findPictureCredit(profile.imageUrl, profile.links),
    notableWorks: matchNotableWorks(names, credits),
    awards: toAwards(profile.facts.award ?? [], awards, workHrefs(credits)),
  }
}
