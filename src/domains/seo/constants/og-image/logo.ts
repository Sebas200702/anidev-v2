/**
 * AniDev mark for the Open Graph cards.
 *
 * @module domains/seo/constants/og-image/logo
 * @remarks Same geometry as `public/favicon.svg`, with the dark-scheme
 * colours baked in (a rasterizer does not evaluate `prefers-color-scheme`).
 */

/** Dark-scheme AniDev mark (viewBox `-6 -12 76 76`). */
export const OG_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -12 76 76"><defs><mask id="cut" maskUnits="userSpaceOnUse" x="-6" y="-2" width="76" height="56"><rect x="-6" y="-2" width="76" height="56" fill="white"/><path d="m27 10 15 15-15 15" stroke="black" stroke-width="13"/></mask></defs><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path mask="url(#cut)" d="M3 45 21 6l18 39M8.5 33h25" stroke="#f6f6f6" stroke-width="10.5"/><path d="m27 10 15 15-15 15" stroke="#4a89ff" stroke-width="7.5"/><path d="M48 45h16" stroke="#4a89ff" stroke-width="7.5"/></g></svg>`

/** The mark as a data URI, ready for an `<img src>`. */
export const OG_LOGO_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(OG_LOGO_SVG).toString('base64')}`
