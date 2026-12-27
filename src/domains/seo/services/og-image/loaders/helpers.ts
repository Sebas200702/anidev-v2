/**
 * Helpers shared by the entity loaders.
 *
 * @module domains/seo/services/og-image/loaders/helpers
 */
import { InfraError } from '@shared/errors/app-error'

/** The entity does not exist (or its page would 404). */
export class OgNotFoundError extends Error {
  constructor() {
    super('Open Graph entity not found')
    this.name = 'OgNotFoundError'
  }
}

/**
 * Runs a service call the way the page resolvers do: infrastructure failures
 * propagate (503), anything else means the entity is missing (404).
 */
export const orNotFound = async <T>(load: () => Promise<T>): Promise<T> => {
  try {
    return await load()
  } catch (error) {
    if (error instanceof InfraError) throw error
    throw new OgNotFoundError()
  }
}

const NUMBER = new Intl.NumberFormat('en-US')

/** `1234` -> `1,234 things`; `undefined` when the count is empty. */
export const countFact = (
  count: number | null | undefined,
  singular: string,
  plural = `${singular}s`
): string | undefined => {
  if (!count) return undefined
  const label = count === 1 ? singular : plural
  return `${NUMBER.format(count)} ${label}`
}

/** Drops empty facts and caps the list so the line never wraps twice. */
export const cleanFacts = (
  facts: ReadonlyArray<string | number | null | undefined | false>,
  max = 4
): string[] =>
  facts
    .filter(
      (fact): fact is string | number =>
        fact !== undefined &&
        fact !== null &&
        fact !== false &&
        fact !== '' &&
        fact !== 0
    )
    .map(String)
    .slice(0, max)

/** `May 1979` -> `Est. 1979` (a year keeps the facts line on one row). */
export const establishedFact = (
  established: string | null | undefined
): string | undefined => {
  const year = established?.match(/\d{4}/)?.[0]
  return year ? `Est. ${year}` : undefined
}

/**
 * Text the card fonts can draw, else `undefined`: they carry no CJK font
 * (kana, ideographs, hangul, full-width forms).
 */
export const latin = (text: string | null | undefined): string | undefined =>
  text &&
  !/[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(
    text
  )
    ? text
    : undefined
