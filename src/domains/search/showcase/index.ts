/**
 * Public exports of the search domain's showcase entries.
 *
 * @module domains/search/showcase
 */
import { searchCardShowcaseEntries } from './entries-cards'
import { searchShowcaseEntries as searchViewEntries } from './entries'
import { searchHomeShowcaseEntries } from './entries-home'
import { searchImageShowcaseEntries } from './entries-image-search'
import { searchPageShowcaseEntries } from './entries-page'
import { searchResultsShowcaseEntries } from './entries-results'
import { searchRowShowcaseEntries } from './entries-rows'
import { searchWelcomeShowcaseEntries } from './entries-welcome'

/** Every search entry: page views first, then the result cards. */
export const searchShowcaseEntries = [
  ...searchViewEntries,
  ...searchResultsShowcaseEntries,
  ...searchPageShowcaseEntries,
  ...searchCardShowcaseEntries,
  ...searchRowShowcaseEntries,
  ...searchHomeShowcaseEntries,
  ...searchImageShowcaseEntries,
  ...searchWelcomeShowcaseEntries,
]
