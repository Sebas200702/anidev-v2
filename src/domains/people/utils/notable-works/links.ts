/**
 * Pages of the works the awards name, among the person's own credits.
 *
 * @module domains/people/utils/notable-works/links
 */
import { parseAwardDetails } from '@people/utils/awards'
import { buildCatalogHref } from '@utils/entity-route'
import type { CreditTitleRow } from './types'
import { workFinder } from './util'

/** Whether any stored award row names a work. */
export const namesWorks = (rows: { details?: unknown }[]): boolean =>
  rows.some((row) => parseAwardDetails(row.details).some((win) => win.work))

export const workHrefs = (credits: CreditTitleRow[]) => {
  const find = workFinder(credits)
  return (name: string): string | undefined => {
    const work = find(name)
    return work
      ? buildCatalogHref(work.medium, work.malId, work.title)
      : undefined
  }
}
