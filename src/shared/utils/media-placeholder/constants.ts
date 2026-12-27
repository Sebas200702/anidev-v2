/**
 * Constants of the media placeholder family (variant B, hatch).
 *
 * @module shared/utils/media-placeholder/constants
 * @remarks
 * One static SVG per entity and media type lives in `public/placeholders`,
 * each with a `-small` twin (flat tone, bigger glyph) for slots under 80px.
 * `/media` rasterizes them when no real image exists, and `Picture` shows
 * them while an image loads or after it fails.
 */

/** Public folder of the placeholder files. */
export const MEDIA_PLACEHOLDER_DIR = '/placeholders'

/**
 * Placeholder files, named `{kind}.svg` and `{kind}-small.svg`.
 *
 * @remarks They are translucent greys without a background, so one file fits
 * the surface of any theme, also when `/media` serves it as an image.
 */
export const MEDIA_PLACEHOLDER_KINDS = [
  'anime-poster',
  'anime-banner',
  'anime-logo',
  'episode-thumbnail',
  'character-portrait',
  'staff-photo',
  'manga-cover',
  'music-cover',
  'studio-logo',
] as const

/**
 * Tiers of each placeholder: `card` is the hatch plate, `small` its flat
 * twin with a bigger glyph for slots under 80px.
 */
export const MEDIA_PLACEHOLDER_TIERS = ['card', 'small'] as const

/** File name suffix of each tier. */
export const MEDIA_PLACEHOLDER_TIER_SUFFIX = {
  card: '',
  small: '-small',
} as const

/** Requested width (px) under which the small tier is served. */
export const MEDIA_PLACEHOLDER_SMALL_WIDTH = 160

/** Rendered slot size (px, short side) under which the small tier is drawn. */
export const MEDIA_PLACEHOLDER_SMALL_SLOT = 80

/**
 * Placeholder kind per `/media` entity: `byType` overrides the entity's
 * default for one media type.
 */
export const MEDIA_PLACEHOLDER_BY_ENTITY: Readonly<
  Record<
    string,
    {
      fallback: (typeof MEDIA_PLACEHOLDER_KINDS)[number]
      byType?: Readonly<
        Record<string, (typeof MEDIA_PLACEHOLDER_KINDS)[number]>
      >
    }
  >
> = {
  anime: {
    fallback: 'anime-poster',
    byType: {
      banner: 'anime-banner',
      background: 'anime-banner',
      clearart: 'anime-banner',
      clearlogo: 'anime-logo',
    },
  },
  manga: { fallback: 'manga-cover' },
  character: { fallback: 'character-portrait' },
  staff: { fallback: 'staff-photo' },
  studio: { fallback: 'studio-logo' },
  magazine: { fallback: 'studio-logo' },
  episode: { fallback: 'episode-thumbnail' },
  music: { fallback: 'music-cover' },
  artist: { fallback: 'staff-photo' },
}

/** `/placeholders/{name}.svg`: no other folder, no `..`. */
export const MEDIA_PLACEHOLDER_PATH = /^\/placeholders\/[a-z-]+\.svg$/
