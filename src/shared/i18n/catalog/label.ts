export type CatalogDictionary = Record<string, string>

/**
 * @param dictionary - From `catalogDictionary` or the one the page embeds
 * @param value - Stored English value, any case
 */
export const catalogLabel = (
  dictionary: CatalogDictionary,
  value: string
): string => dictionary[value.toLowerCase()] ?? value
