/**
 * Facts and links of a studio or magazine page.
 *
 * @module domains/producer/services/producer-extras/service
 */
import { type EntityFacts, groupFacts } from '@people/utils/entity-facts'
import { mergeLinks, toIdLinks } from '@people/utils/external-id-links'
import { type EntityLink, toExternalLinks } from '@people/utils/external-links'
import { producerDetailsRepository } from '@producer/repositories/producer-details'
import { producerFactsRepository } from '@producer/repositories/producer-facts'

/**
 * @param website - `producer.website`, listed first
 * @returns Facts per kind, and the official site, stored links and id links
 * @throws {InfraError} On database failure
 */
export const loadProducerExtras = async (
  malId: number,
  page: 'studio' | 'magazine',
  website: string | null
): Promise<{ facts: EntityFacts; links: EntityLink[] }> => {
  const [stored, facts, ids] = await Promise.all([
    producerDetailsRepository.getLinks(malId),
    producerFactsRepository.getFacts(malId),
    producerFactsRepository.getExternalIds(malId),
  ])
  return {
    facts: groupFacts(facts),
    links: toExternalLinks(
      mergeLinks(
        [{ site: 'Official website', url: website ?? '' }, ...stored],
        toIdLinks(ids, page)
      )
    ),
  }
}
