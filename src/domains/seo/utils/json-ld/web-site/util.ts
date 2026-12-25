/**
 * schema.org `WebSite` node with the sitelinks search box.
 *
 * @module domains/seo/utils/json-ld/web-site/util
 */
import { buildSearchPath } from '@search/utils/search-url'
import {
  absoluteUrl,
  type JsonLdNode,
  pruneJsonLd,
  uniqueNames,
} from '@seo/utils/json-ld/shared'

/** Input of {@link buildWebSiteJsonLd}. */
export interface WebSiteJsonLdInput {
  baseUrl: string
  name: string
  alternateNames?: readonly string[]
}

const PLACEHOLDER = 'searchtermstring'

/** `WebSite` + `SearchAction` pointing at the composed search URL. */
export const buildWebSiteJsonLd = ({
  baseUrl,
  name,
  alternateNames,
}: WebSiteJsonLdInput): JsonLdNode => {
  const path = buildSearchPath({
    type: 'all',
    q: PLACEHOLDER,
    genre: [],
    status: [],
    format: [],
    page: 1,
  }).replace(PLACEHOLDER, '{search_term_string}')
  return pruneJsonLd({
    '@type': 'WebSite',
    name,
    alternateName: uniqueNames(name, alternateNames),
    url: absoluteUrl(baseUrl, '/'),
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${absoluteUrl(baseUrl, '/')?.replace(/\/$/, '')}${path}`,
      },
      'query-input': 'required name=search_term_string',
    },
  })
}
