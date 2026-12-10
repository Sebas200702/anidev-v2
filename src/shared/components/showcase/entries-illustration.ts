/**
 * Showcase entry for the shared no-results illustration.
 *
 * @module shared/components/showcase/entries-illustration
 */
import { NoResultsIllustration } from '@components/no-results-illustration'
import type { ShowcaseEntry } from './types'

/** The empty-search plate shared by the modal and the search page. */
export const illustrationShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'no-results-illustration',
    title: 'NoResultsIllustration',
    owner: 'shared',
    summary:
      'Hairline plate for a search with no hits (QuickSearch and SearchEmpty).',
    component: NoResultsIllustration,
    fixture: { patternId: 'showcase-no-results-hatch' },
    controls: [{ name: 'patternId', label: 'Hatch pattern id', kind: 'text' }],
    stageClass: 'max-w-xs',
  },
]
