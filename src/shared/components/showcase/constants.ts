/**
 * Constants shared by the showcase route, its UI and its client script.
 *
 * @module shared/components/showcase/constants
 */

/** Owner groups, in the order the index renders them. */
export const SHOWCASE_OWNERS = [
  { id: 'shared', label: 'Shared' },
  { id: 'anime', label: 'Anime' },
  { id: 'manga', label: 'Manga' },
  { id: 'people', label: 'People' },
  { id: 'producer', label: 'Producer' },
  { id: 'player', label: 'Player' },
  { id: 'search', label: 'Search' },
  { id: 'user', label: 'User' },
  { id: 'settings', label: 'Settings' },
  { id: 'auth', label: 'Auth' },
] as const

/** Query parameters the route owns; a control may not claim these names. */
export const SHOWCASE_RESERVED_PARAMS = [
  'component',
  'id',
  'preset',
  'width',
] as const

/** The showcase route path. */
export const SHOWCASE_PATH = '/showcase'

/** Stage width presets: the query value, its label and the width cap class. */
export const SHOWCASE_WIDTHS = [
  { id: 'mobile', label: 'Mobile', hint: '24rem', capClass: 'max-w-sm' },
  { id: 'tablet', label: 'Tablet', hint: '48rem', capClass: 'max-w-3xl' },
  { id: 'desktop', label: 'Desktop', hint: 'Full', capClass: 'max-w-full' },
] as const

/** Query parameter carrying the stage width preset. */
export const SHOWCASE_WIDTH_PARAM = 'width'

/** Form id the client script enhances. */
export const SHOWCASE_FORM_ID = 'showcase-controls'

/** How long to wait after the last keystroke before re-rendering. */
export const SHOWCASE_DEBOUNCE_MS = 350

/** Image used by the media playgrounds so a scrim or a crop is visible. */
export const SHOWCASE_SAMPLE_IMAGE = '/placeholder.webp'

/** The button variants declared in `styles/utilities.css`, in presentation order. */
export const BUTTON_VARIANTS = [
  'button-primary',
  'button-secondary',
  'button-tertiary',
  'button-ghost',
  'button-destructive',
  'button-terminal',
  'button-rule',
  'button-manifesto',
] as const

/**
 * Raw statuses the status chip playground offers, as they appear in the
 * database (MAL anime, MAL + AniList manga), plus one unknown value.
 */
export const STATUS_CHIP_RAW_STATUSES = [
  'Currently Airing',
  'Finished Airing',
  'Not yet aired',
  'finished',
  'FINISHED',
  'currently_publishing',
  'RELEASING',
  'on_hiatus',
  'discontinued',
  'CANCELLED',
  'Unknown',
] as const
