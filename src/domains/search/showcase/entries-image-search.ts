/**
 * Showcase entries for the image search.
 *
 * @module domains/search/showcase/entries-image-search
 * @remarks
 * The results column of the "Search by image" dialog, with presets for each
 * state it can be in: a confident match, a scene-index answer with episode and
 * time (S21), hash candidates grouped by franchise
 * (S19), franchise-first answers (S25: franchise unsure, known entry, exact
 * sequel), no match and a request error. The fixtures are the props: nothing is
 * fetched, since a result depends on an uploaded image.
 *
 * @see {@link module:pages/showcase}
 */
import ImageSearchPage from '@search/components/image-search-page/ImageSearchPage.astro'
import ImageSearchResultsView from '@search/components/search-bar/image-search/image-search-results-view.astro'
import {
  imageSearchCandidatesFixture,
  imageSearchConfidentFixture,
  imageSearchExactSequelFixture,
  imageSearchFranchiseEntryFixture,
  imageSearchFranchiseLikelyFixture,
  imageSearchFranchiseUnsureFixture,
  imageSearchManyEntriesFixture,
  imageSearchNoMatchFixture,
  imageSearchSceneFixture,
  imageSearchSceneIndexFixture,
  imageSearchSceneOpeningFixture,
} from '@search/fixtures'
import type { ShowcaseEntry } from '@components/showcase'

const json = (value: unknown) => JSON.stringify(value)

/** Result views of the image-search dialog. */
export const searchImageShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'image-search-results',
    title: 'ImageSearchResults',
    owner: 'search',
    summary:
      'Results column of the Search by Image dialog: quick-search rows, franchise groups with a "This one" pick, franchise-first answers, no-match plate and error alert.',
    component: ImageSearchResultsView,
    fixture: { result: imageSearchConfidentFixture, error: null },
    controls: [
      { name: 'result', label: 'Result (JSON, empty for idle)', kind: 'json' },
      { name: 'error', label: 'Error', kind: 'text' },
    ],
    presets: [
      {
        label: 'confident',
        values: { result: json(imageSearchConfidentFixture) },
      },
      { label: 'scene', values: { result: json(imageSearchSceneFixture) } },
      {
        label: 'scene index',
        values: { result: json(imageSearchSceneIndexFixture) },
      },
      {
        label: 'scene opening',
        values: { result: json(imageSearchSceneOpeningFixture) },
      },
      {
        label: 'candidates',
        values: { result: json(imageSearchCandidatesFixture) },
      },
      {
        label: 'franchise unsure',
        values: { result: json(imageSearchFranchiseUnsureFixture) },
      },
      {
        label: 'franchise likely',
        values: { result: json(imageSearchFranchiseLikelyFixture) },
      },
      {
        label: 'franchise entry',
        values: { result: json(imageSearchFranchiseEntryFixture) },
      },
      {
        label: 'exact sequel',
        values: { result: json(imageSearchExactSequelFixture) },
      },
      {
        label: 'no match',
        values: { result: json(imageSearchNoMatchFixture) },
      },
      {
        label: 'error',
        values: {
          result: 'null',
          error: 'Network error while searching by image. Please try again.',
        },
      },
      { label: 'idle', values: { result: 'null', error: '' } },
    ],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'image-search-page',
    title: 'ImageSearchPage',
    owner: 'search',
    summary:
      'Result page of the image search (/search/image/:id): the answer first, a summarized watch order with movies and OVAs collapsed, quieter other matches, the expired state and the uploader with whole-page drag and drop.',
    component: ImageSearchPage,
    fixture: { result: imageSearchSceneIndexFixture, id: 'preview' },
    controls: [
      { name: 'result', label: 'Result (JSON, null = expired)', kind: 'json' },
      { name: 'id', label: 'Result id', kind: 'text' },
    ],
    presets: [
      {
        label: 'exact scene',
        values: { result: json(imageSearchSceneIndexFixture) },
      },
      {
        label: 'franchise, many movies',
        values: { result: json(imageSearchManyEntriesFixture) },
      },
      {
        label: 'franchise unsure',
        values: { result: json(imageSearchFranchiseUnsureFixture) },
      },
      {
        label: 'multi-match',
        values: { result: json(imageSearchCandidatesFixture) },
      },
      { label: 'expired', values: { result: 'null' } },
    ],
    stageClass: 'max-w-6xl',
  },
]
