/**
 * Showcase entries for the image search.
 *
 * @module domains/search/showcase/entries-image-search
 * @remarks
 * The search bar's inline image panel (closed, open, dragging, searching,
 * error). Nothing is fetched: a result depends on an uploaded image.
 *
 * @see {@link module:pages/showcase}
 */
import ImageSearchPanelView from '@search/components/search-bar/image-search/image-search-panel-view.astro'
import {
  imageSearchCandidatesFixture,
  imageSearchFranchiseUnsureFixture,
  imageSearchSceneIndexFixture,
} from '@search/fixtures'
import type { ShowcaseEntry } from '@components/showcase'

const json = (value: unknown) => JSON.stringify(value)

/** Search bar image panel and the image result page. */
export const searchImageShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'image-search-panel',
    title: 'ImageSearchPanel',
    owner: 'search',
    summary:
      'Inline panel under the search bar (Google Lens style): drop zone, browse files and a pasted image link. Opens from the camera button or when an image file is dragged over the page; Esc, a click outside or the camera closes it.',
    component: ImageSearchPanelView,
    fixture: { state: 'closed' },
    controls: [
      {
        name: 'state',
        label: 'State',
        kind: 'select',
        options: ['closed', 'open', 'dragging', 'searching', 'error'],
      },
      { name: 'error', label: 'Error message', kind: 'text' },
    ],
    presets: [
      { label: 'closed', values: { state: 'closed' } },
      { label: 'open', values: { state: 'open' } },
      { label: 'dragging', values: { state: 'dragging' } },
      { label: 'searching', values: { state: 'searching' } },
      { label: 'error', values: { state: 'error' } },
    ],
    stageClass: 'max-w-3xl',
  },
]
