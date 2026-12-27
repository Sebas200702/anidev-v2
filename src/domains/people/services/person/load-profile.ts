/**
 * Uncached load of one person profile.
 *
 * @module domains/people/services/person/load-profile
 */
import { personNotFound } from '@people/errors'
import { mapPersonProfile } from '@people/mappers/person'
import { entityFactsRepository } from '@people/repositories/entity-facts'
import { personProfileRepository } from '@people/repositories/person-profile'
import type { PersonProfile } from '@people/types'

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
  return mapPersonProfile(row, counts, links, { facts, externalIds })
}
