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
export const OG_TEMPLATE_VERSION = 'v1'
