/**
 * Showcase entries for the image search.
 *
 * @module domains/search/showcase/entries-image-search
 * @remarks
 * The search bar's inline image panel (closed, open, dragging, error, and the
 * query chip of the results page). Nothing is fetched: a result depends on an uploaded image.
 *
 * @see {@link module:pages/showcase}
 */
import ImageSearchPanelView from '@search/components/search-bar/image-search/image-search-panel-view.astro'
import type { ShowcaseEntry } from '@components/showcase'

/** Search bar image panel and the image result page. */
export const searchImageShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'image-search-panel',
    title: 'ImageSearchPanel',
    owner: 'search',
    summary:
      'Compact popover under the camera button: a small drop area, browse and a pasted image link. Dropping a file on the bar searches; the bar shows a small chip (thumbnail, spinner, clear) instead of covering the page. Esc, a click outside or the camera closes it.',
    component: ImageSearchPanelView,
    fixture: { state: 'closed' },
    controls: [
      {
        name: 'state',
        label: 'State',
        kind: 'select',
        options: ['closed', 'open', 'dragging', 'error', 'query chip'],
      },
      { name: 'error', label: 'Error message', kind: 'text' },
    ],
    presets: [
      { label: 'closed', values: { state: 'closed' } },
      { label: 'open', values: { state: 'open' } },
      { label: 'dragging', values: { state: 'dragging' } },
      { label: 'error', values: { state: 'error' } },
      { label: 'query chip', values: { state: 'query chip' } },
    ],
    stageClass: 'max-w-3xl',
  },
]
