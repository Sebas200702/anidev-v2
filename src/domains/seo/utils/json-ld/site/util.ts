/**
 * schema.org nodes that identify the site itself (home page).
 *
 * @module domains/seo/utils/json-ld/site/util
 * @remarks
 * The aliases tell search engines apart from similarly named brands.
 * `sameAs` lists only profiles the project owns.
 */
import { REPO_URL } from '@shared/content/constants'
import { buildOrganizationJsonLd } from '@seo/utils/json-ld/organization'
import type { JsonLdNode } from '@seo/utils/json-ld/shared'
import { buildWebSiteJsonLd } from '@seo/utils/json-ld/web-site'

const SITE_NAME = 'AniDev'
const SITE_ALTERNATE_NAMES = ['AniDev App', 'anidev.app']

/**
 * Square mark served from `public/`. The SVG scales to any size; the PNG
 * favicon is 32x32, below the 112x112 minimum for a logo.
 */
const SITE_LOGO_PATH = '/favicon.svg'

/** `WebSite` and `Organization` nodes of the site. */
export const buildSiteJsonLd = (baseUrl: string): JsonLdNode[] => [
  buildWebSiteJsonLd({
    baseUrl,
    name: SITE_NAME,
    alternateNames: SITE_ALTERNATE_NAMES,
  }),
  buildOrganizationJsonLd({
    baseUrl,
    url: '/',
    name: SITE_NAME,
    alternateNames: SITE_ALTERNATE_NAMES,
    logoPath: SITE_LOGO_PATH,
    sameAs: [REPO_URL],
  }),
]
