/**
 * Career properties of a `Person` node, limited to what the tab shows.
 *
 * @module domains/people/utils/page-meta/career-json-ld
 */
import type { PersonProfile } from '@people/types'
import { FACT_LIST_LIMIT } from '@people/utils/entity-facts'
import { factLimit } from '@people/utils/fact-values'

const ISO_DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/

/**
 * The aside (death date, occupation, education) is on every tab; the awards
 * section only on the Overview.
 */
export const buildCareerJsonLd = (
  { deathDate, facts }: PersonProfile,
  tab: string
) => {
  const jobs = facts.occupation?.slice(0, factLimit('occupation'))
  const schools = facts.education?.slice(0, FACT_LIST_LIMIT)
  const awards = tab === 'overview' ? facts.award : undefined
  return {
    ...(ISO_DATE.test(deathDate ?? '') && { deathDate }),
    ...(jobs && { jobTitle: jobs }),
    ...(schools && {
      alumniOf: schools.map((name) => ({
        '@type': 'EducationalOrganization',
        name,
      })),
    }),
    ...(awards && { award: awards }),
  }
}
