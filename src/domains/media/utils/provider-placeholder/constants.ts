/**
 * Provider "no image" art stored as if it were a real image.
 *
 * @module domains/media/utils/provider-placeholder/constants
 * @remarks
 * Confirmed by content hash over the catalog: MAL's site logo on people
 * without a photo, MAL's "?" gif on characters and staff, and AniList's
 * default cover. The rest are live at the providers and blocked in advance.
 * Matched on the file name of hosts of that provider (`?s=` does not change
 * the bytes).
 */

/** Hosts per provider, matched as a suffix of the URL host. */
export const PROVIDER_PLACEHOLDER_RULES: ReadonlyArray<{
  host: string
  files: ReadonlySet<string>
}> = [
  {
    host: 'myanimelist.net',
    files: new Set([
      'questionmark_23.gif',
      'qm_50.gif',
      'na.gif',
      'na_series.gif',
      'apple-touch-icon-256.png',
    ]),
  },
  { host: 'anilist.co', files: new Set(['default.jpg']) },
]
