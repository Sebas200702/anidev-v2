/**
 * Uncached load of one character profile.
 *
 * @module domains/people/services/character/load-profile
 */
import { characterNotFound } from '@people/errors'
import { mapCharacterProfile } from '@people/mappers/character'
import { characterProfileRepository } from '@people/repositories/character-profile'
import { entityFactsRepository } from '@people/repositories/entity-facts'
import type { CharacterProfile } from '@people/types'

/**
 * @throws {DomainError} `CHARACTER_NOT_FOUND` (missing or provisional)
 * @throws {InfraError} On database failure
 */
export const loadCharacterProfile = async (
  malId: number
): Promise<CharacterProfile> => {
  const row = await characterProfileRepository.getCharacter(malId)
  if (!row) throw characterNotFound(malId)
  const [voices, facts, externalIds] = await Promise.all([
    characterProfileRepository.getVoiceActors(malId),
    entityFactsRepository.getCharacterFacts(malId),
    entityFactsRepository.getCharacterIds(malId),
  ])
  return mapCharacterProfile(row, voices, { facts, externalIds })
}
