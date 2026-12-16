/**
 * Shared JSON-LD types.
 *
 * @module domains/seo/utils/json-ld/shared/types
 */

/** One schema.org node: a typed object with free-form properties. */
export type JsonLdNode = { '@type': string } & Record<string, unknown>

/** The document a page serializes into one `ld+json` script. */
export interface JsonLdGraph {
  '@context': 'https://schema.org'
  '@graph': JsonLdNode[]
}

/** A named link, resolved against the site base by the builders. */
export interface JsonLdLink {
  name: string
  /** Site path (`/staff/1/x`). */
  path: string
}
