/**
 * Splits free-text credit roles into individual positions.
 *
 * @module shared/utils/split-roles/util
 */

/**
 * Splits one role text on commas, ignoring commas inside parentheses.
 *
 * @param text - Raw role (`Key Animation (eps 1, 3), Director`)
 * @returns Trimmed non-empty positions in source order
 *
 * @example
 * ```ts
 * splitRoles('Key Animation (eps 1, 3), Director')
 * // ['Key Animation (eps 1, 3)', 'Director']
 * ```
 */
export const splitRoles = (text: string): string[] => {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const char of text) {
    if (char === '(') depth++
    else if (char === ')') depth = Math.max(0, depth - 1)
    if (char === ',' && depth === 0) {
      parts.push(current)
      current = ''
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts.map((part) => part.trim()).filter(Boolean)
}

/**
 * Splits several role texts and dedupes the positions.
 *
 * @param texts - Raw role texts of one person's credits
 * @returns Each position once, in first-seen order
 */
export const splitUniqueRoles = (texts: string[]): string[] => [
  ...new Set(texts.flatMap(splitRoles)),
]
