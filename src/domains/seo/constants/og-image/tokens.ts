/**
 * Literal design tokens of the Open Graph cards.
 *
 * @module domains/seo/constants/og-image/tokens
 * @remarks Satori cannot read CSS variables, so every value is the literal
 * of its token in `src/styles/tokens.css` (dark scheme). Keep them in sync
 * with the site: `surface` = `--color-surface`, `accent` = `--brand-700`
 * (the hard-shadow colour), `ink` = `--color-editorial-ink`.
 */

/** Output size of every card (the Open Graph recommendation). */
export const OG_SIZE = { width: 1200, height: 630 } as const

/** Colour tokens, as literals. */
export const OG_COLORS = {
  surface: '#121212',
  surfaceRaised: '#1c1c1c',
  glow: '#05132d',
  border: '#454545',
  text: '#f6f6f6',
  textMuted: '#b0b0b0',
  textSubtle: '#888888',
  accent: '#1858cf',
  accentBright: '#4a89ff',
  ink: '#a1c2ff',
  onAccent: '#ffffff',
  accentDeep: '#103c8d',
  highlight: '#f4d35e',
} as const

/** Offset of the hard shadow (`--shadow-hard`, scaled up for 1200 px). */
export const OG_SHADOW_OFFSET = 14

/** Font family names registered with satori. */
export const OG_FONT_FAMILY = {
  body: 'Nunito Sans',
  label: 'Kode Mono',
} as const

/** Public host printed in the footer. */
export const OG_HOST_LABEL = 'anidev.app'

/** `Cache-Control` of a successful card (edge 7 d, stale 1 d). */
export const OG_CACHE_CONTROL =
  'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'

/**
 * Template version. It is part of the disk-cache key: bump it whenever the
 * design changes so old cards are not served from `MEDIA_CACHE_DIR`.
 */
export const OG_TEMPLATE_VERSION = 'v2'

/** Geometry of the dynamic layout (px, on the 1200x630 canvas). */
export const OG_LAYOUT = {
  /** Left of the text column and the lockup. */
  padLeft: 64,
  /** Width of the text column (the title may graze the slab edge). */
  textWidth: 600,
  /** Centre of the tilted art; speed lines radiate from here. */
  artCenter: { x: 912, y: 292 },
  /** Tilt of the art panel, in degrees. */
  artTilt: 4,
  /** Diagonal slab: x at the top edge and at the bottom edge. */
  slab: { top: 730, bottom: 560 },
} as const
