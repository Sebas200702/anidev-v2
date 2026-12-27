/**
 * Facts and links of a studio or magazine page.
 *
 * @module domains/producer/services/producer-extras/service
 */
import {
  type EntityFacts,
  type FactRow,
  groupFacts,
} from '@people/utils/entity-facts'
import {
  type ExternalIdRow,
  mergeLinks,
  toIdLinks,
} from '@people/utils/external-id-links'
import {
  type EntityLink,
  type StoredLink,
  toExternalLinks,
} from '@people/utils/external-links'
import { magazineDetailsRepository } from '@producer/repositories/magazine-details'
import { producerDetailsRepository } from '@producer/repositories/producer-details'
import { producerFactsRepository } from '@producer/repositories/producer-facts'

type Extras = { facts: EntityFacts; links: EntityLink[] }

const toExtras = (
  page: 'studio' | 'magazine',
  website: string | null,
  stored: StoredLink[],
  facts: FactRow[],
  ids: ExternalIdRow[]
): Extras => ({
  facts: groupFacts(facts),
  links: toExternalLinks(
    mergeLinks(
      [{ site: 'Official website', url: website ?? '' }, ...stored],
      toIdLinks(ids, page)
    )
  ),
})

/**
 * @param website - `producer.website`, listed first
 * @returns Facts per kind, and the official site, stored links and id links
 * @throws {InfraError} On database failure
 */
export const loadProducerExtras = async (
  malId: number,
  website: string | null
): Promise<Extras> => {
  const [stored, facts, ids] = await Promise.all([
    producerDetailsRepository.getLinks(malId),
    producerFactsRepository.getFacts(malId),
    producerFactsRepository.getExternalIds(malId),
  ])
  return toExtras('studio', website, stored, facts, ids)
}

/** The same extras from the magazine's own tables. */
export const loadMagazineExtras = async (
  malId: number,
  website: string | null
): Promise<Extras> => {
  const [stored, facts, ids] = await Promise.all([
    magazineDetailsRepository.getLinks(malId),
    magazineDetailsRepository.getFacts(malId),
    magazineDetailsRepository.getExternalIds(malId),
  ])
  return toExtras('magazine', website, stored, facts, ids)
}
