/**
 * schema.org `Organization` node of a studio, a magazine or the site itself.
 *
 * @module domains/seo/utils/json-ld/organization/util
 */
import {
  absoluteUrl,
  type JsonLdNode,
  pruneJsonLd,
  toIsoDate,
  uniqueNames,
} from '@seo/utils/json-ld/shared'

/** Input of {@link buildOrganizationJsonLd}. */
export interface OrganizationJsonLdInput {
  baseUrl: string
  url: string
  name: string
  alternateNames?: readonly string[]
  description?: string
  logoPath?: string | null
  foundingDate?: string | null
  /** Absolute URLs of profiles of the same organization. */
  sameAs?: readonly string[]
}

/** `Organization` node; empty fields are omitted. */
export const buildOrganizationJsonLd = (
  input: OrganizationJsonLdInput
): JsonLdNode =>
  pruneJsonLd({
    '@type': 'Organization',
    name: input.name,
    alternateName: uniqueNames(input.name, input.alternateNames),
    description: input.description,
    url: absoluteUrl(input.baseUrl, input.url),
    logo: absoluteUrl(input.baseUrl, input.logoPath),
    foundingDate: toIsoDate(input.foundingDate),
    sameAs: input.sameAs,
  })
