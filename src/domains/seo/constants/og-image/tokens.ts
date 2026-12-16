/**
 * Literal design tokens of the Open Graph cards.
 *
 * @module domains/seo/constants/og-image/tokens
 * @remarks Satori cannot read CSS variables, so every value is the literal
 * of its token in `src/styles/tokens.css` (dark scheme), named after it:
 * `surface` = `--color-surface`, `accent` = `--color-editorial-accent`
 * (`--brand-700`, the hard-shadow colour), `ink` = `--color-editorial-ink`
 * (`--brand-300`), `star` = `--color-warning`.
 */

/** Output size of every card (the Open Graph recommendation). */
export const OG_SIZE = { width: 1200, height: 630 } as const

/** Colour tokens, as literals. */
export const OG_COLORS = {
  surface: '#121212',
  surfaceRaised: '#1c1c1c',
  border: '#454545',
  borderStrong: '#4f4f4f',
  text: '#f6f6f6',
  textMuted: '#b0b0b0',
  textSubtle: '#888888',
  accent: '#1858cf',
  accentBright: '#4a89ff',
  ink: '#a1c2ff',
  onAccent: '#ffffff',
  brand900: '#0b2960',
  brand950: '#05132d',
  star: '#f4d35e',
} as const

/**
 * Hard shadows (`--shadow-hard`, `--shadow-hard-sm`), scaled with the card:
 * the hero is drawn at ~1.25x the page's `md` size so it reads as a
 * thumbnail.
 */
export const OG_SHADOW = {
  hard: `5px 5px 0 0 ${OG_COLORS.accent}`,
  hardSm: `3px 3px 0 0 ${OG_COLORS.accent}`,
} as const

/** Radii: `rounded-editorial` (2px) and `rounded-lg` (8px). */
export const OG_RADIUS = { editorial: 2, lg: 8 } as const

/** Font family names registered with satori. */
export const OG_FONT_FAMILY = {
  body: 'Nunito Sans',
  label: 'Kode Mono',
} as const

/** Public host of the site. */
export const OG_HOST_LABEL = 'anidev.app'

/** `Cache-Control` of a successful card (edge 7 d, stale 1 d). */
export const OG_CACHE_CONTROL =
  'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'

/**
 * Template version. It is part of the disk-cache key: bump it whenever the
 * design changes so old cards are not served from `MEDIA_CACHE_DIR`.
 */
export const OG_TEMPLATE_VERSION = 'v3'

/**
 * Geometry of the hero (px, on the 1200x630 canvas): the page's header,
 * banner, overlapping content row and tab strip, top to bottom.
 */
export const OG_LAYOUT = {
  /** Page gutter (left and right). */
  gutter: 56,
  /** Height of the header bar (logo lockup and catalog nav). */
  headerHeight: 92,
  /** Bottom of the banner. */
  bannerBottom: 384,
  /** Bottom edge of the content row (image, title block, stat box). */
  rowBottom: 522,
  /** Top of the tab strip. */
  tabsTop: 544,
  /** Height of the tab strip (its hairline sits at the bottom). */
  tabsHeight: 50,
  /** Width of the hero image frame. */
  imageWidth: 196,
  /** Gap between the frame and the title block. */
  rowGap: 30,
} as const
