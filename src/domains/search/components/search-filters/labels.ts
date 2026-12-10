/**
 * Display labels of the filter panel's options.
 *
 * @module domains/search/components/search-filters/labels
 */

/** Label of each `sort-<field>`. */
export const SORT_LABELS: Readonly<Record<string, string>> = {
  relevance: 'Best match',
  score: 'Highest score',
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

/** `light_novel` / `voice-actor` → `Light novel` / `Voice actor`. */
export const humanize = (value: string): string => {
  const text = value.replaceAll(/[_-]/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
