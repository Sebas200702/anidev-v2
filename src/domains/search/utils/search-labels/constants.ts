/**
 * Display labels of the search sorts and filter options.
 *
 * @module domains/search/utils/search-labels/constants
 */

/** Label of each `sort-<field>`. */
export const SORT_LABELS: Readonly<Record<string, string>> = {
  relevance: 'Best match',
  score: 'Highest score',
  popularity: 'Most popular',
  year: 'Newest',
  title: 'Title A–Z',
  favorites: 'Most favorited',
  name: 'Name A–Z',
  songs: 'Most songs',
  titles: 'Most titles',
  established: 'Newest founded',
}

/** Label of each closed slug that is not just a capitalized word. */
export const OPTION_LABELS: Readonly<Record<string, string>> = {
  op: 'Openings',
  ed: 'Endings',
  spotify: 'Spotify',
  apple: 'Apple Music',
  amazon: 'Amazon Music',
  'voice-actor': 'Voice actors',
  staff: 'Production staff',
  publishing: 'Publishing now',
  'Currently Airing': 'Airing',
  'Finished Airing': 'Finished',
  'Not yet aired': 'Not yet aired',
}
