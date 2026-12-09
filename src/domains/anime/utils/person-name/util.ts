/**
 * Display formatting for MAL person and character names.
 *
 * @module domains/anime/utils/person-name
 */

const NAME_SEPARATOR = ','

/**
 * Turns MAL's catalog order (`Family, Given`) into reading order.
 *
 * @param name - Name as stored, e.g. `Spiegel, Spike`
 * @returns `Given Family`; names without exactly one comma are kept as is
 *
 * @example
 * ```ts
 * formatPersonName('Spiegel, Spike') // 'Spike Spiegel'
 * ```
 */
export const formatPersonName = (name: string): string => {
  const parts = name.split(NAME_SEPARATOR)
  if (parts.length !== 2) return name
  const [family, given] = parts.map((part) => part.trim())
  return given ? `${given} ${family}` : family
}
