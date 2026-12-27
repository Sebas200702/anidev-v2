/**
 * @module domains/ai/tools/define-tool/prepare
 */
import type { Replace } from '@lib/ai/sanitize'

/** Text pages show where a fact is unknown; a model would read it as one. */
const PLACEHOLDERS = new Set(['Unknown', 'No synopsis available.'])

/** @param zeroes - Fields where a tool's service writes 0 for unknown */
export const dropPlaceholders =
  (zeroes: readonly string[] = []): Replace =>
  (value, key) => {
    if (typeof value === 'string' && PLACEHOLDERS.has(value)) return null
    return value === 0 && zeroes.includes(key) ? null : value
  }
