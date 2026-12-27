/**
 * Drops the picture tag from emitted URLs, for specs about their position.
 *
 * @module domains/media/__tests__/support/untag
 */
const strip = (value: unknown): unknown => {
  if (typeof value === 'string') return value.replace(/([?&])v=\w+&/g, '$1')
  if (Array.isArray(value)) return value.map(strip)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [key, strip(entry)])
  )
}

export const untag = <T>(value: T): T => strip(value) as T
