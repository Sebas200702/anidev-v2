/**
 * Props of the home trending dossier and its parts.
 *
 * @module domains/search/components/home-dossier/types
 */
import type { TrendingEntry } from '@search/services/home-trending'

/** Props of `HomeDossier`. */
export interface HomeDossierProps {
  entries: TrendingEntry[]
  /** Id of the heading; unique on the page. */
  headingId: string
}

/** Props of one entry's panel or illustration. */
export interface DossierEntryProps {
  entry: TrendingEntry
}
