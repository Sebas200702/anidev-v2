/**
 * AniDev mark for the Open Graph cards.
 *
 * @module domains/seo/constants/og-image/logo
 * @remarks The header's `Isotipo` (`shared/components/logos/isotipo.astro`):
 * same paths, mask and viewBox, with the dark-scheme colours baked in
 * (`on-surface` A, `brand-500` prompt). A rasterizer does not evaluate CSS,
 * so the entrance and cursor-blink motion are simply absent.
 */

/** Width-to-height ratio of the mark (viewBox `-6 -2 76 56`). */
export const OG_LOGO_RATIO = 76 / 56

const mark = (a: string, prompt: string, opacity = 1): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -2 76 56" opacity="${opacity}"><defs><mask id="cut" maskUnits="userSpaceOnUse" x="-6" y="-2" width="76" height="56"><rect x="-6" y="-2" width="76" height="56" fill="white"/><path d="m27 10 15 15-15 15" stroke="black" stroke-width="13" fill="none"/></mask></defs><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path mask="url(#cut)" d="M3 45 21 6l18 39M8.5 33h25" stroke="${a}" stroke-width="10.5"/><path d="m27 10 15 15-15 15" stroke="${prompt}" stroke-width="7.5"/><path d="M48 45h16" stroke="${prompt}" stroke-width="7.5"/></g></svg>`

const toDataUri = (svg: string): string =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

/** Dark-scheme AniDev mark, as in the header. */
export const OG_LOGO_SVG = mark('#f6f6f6', '#4a89ff')

/** The mark as a data URI, ready for an `<img src>`. */
export const OG_LOGO_DATA_URI = toDataUri(OG_LOGO_SVG)

/** The muted mark of the media placeholder plates (top-right corner). */
export const OG_PLATE_MARK_DATA_URI = toDataUri(
  mark('#888888', '#4a89ff', 0.55)
)
