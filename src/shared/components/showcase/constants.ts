/**
 * Constants shared by the showcase route, its UI and its client script.
 *
 * @module shared/components/showcase/constants
 */

/**
 * Owner groups, in the order the index renders them, each with the Japanese
 * word and emblem of its section heading.
 */
export const SHOWCASE_OWNERS = [
  { id: 'shared', label: 'Shared', kanji: '共通', emblem: 'bookmark' },
  { id: 'anime', label: 'Anime', kanji: 'アニメ', emblem: 'tv' },
  { id: 'manga', label: 'Manga', kanji: '漫画', emblem: 'book' },
  { id: 'music', label: 'Music', kanji: '音楽', emblem: 'cassette' },
  { id: 'news', label: 'News', kanji: '速報', emblem: 'magazine' },
  { id: 'people', label: 'People', kanji: '人物', emblem: 'person' },
  { id: 'producer', label: 'Producer', kanji: '制作', emblem: 'image' },
  { id: 'player', label: 'Player', kanji: '再生', emblem: 'cassette' },
  { id: 'search', label: 'Search', kanji: '検索', emblem: 'magnifier' },
  { id: 'user', label: 'User', kanji: '利用者', emblem: 'heart' },
  { id: 'settings', label: 'Settings', kanji: '設定', emblem: 'list' },
  { id: 'auth', label: 'Auth', kanji: '認証', emblem: 'team' },
  { id: 'party', label: 'Party', kanji: '同時', emblem: 'link' },
] as const

/** Query parameters the route owns; a control may not claim these names. */
export const SHOWCASE_RESERVED_PARAMS = [
  'component',
  'id',
  'preset',
  'width',
  'owner',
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
