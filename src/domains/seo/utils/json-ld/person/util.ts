/**
 * schema.org `Person` node of a character, staff member or artist.
 *
 * @module domains/seo/utils/json-ld/person/util
 * @remarks
 * schema.org defines `Person` as "alive, dead, undead, or fictional" and has
 * no character type, so fictional characters use `Person` too (Google offers
 * no rich result for any of them; the markup disambiguates the entity).
 */
import {
  absoluteUrl,
  type JsonLdNode,
  pruneJsonLd,
  toIsoDate,
  uniqueNames,
} from '@seo/utils/json-ld/shared'

/** Input of {@link buildPersonJsonLd}. */
export interface PersonJsonLdInput {
  baseUrl: string
  url: string
  name: string
  alternateNames?: readonly string[]
  description?: string
  imagePath?: string | null
  /** ISO date only; free-form dates are dropped. */
  birthDate?: string | null
  gender?: string | null
  sameAs?: readonly string[]
}

/** `Person` node; empty fields are omitted. */
export const buildPersonJsonLd = (input: PersonJsonLdInput): JsonLdNode =>
  pruneJsonLd({
    '@type': 'Person',
    name: input.name,
    alternateName: uniqueNames(input.name, input.alternateNames),
    description: input.description,
    image: absoluteUrl(input.baseUrl, input.imagePath),
    url: absoluteUrl(input.baseUrl, input.url),
    birthDate: toIsoDate(input.birthDate),
    gender: input.gender,
    sameAs: [...(input.sameAs ?? [])],
  })
