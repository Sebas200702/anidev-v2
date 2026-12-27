/**
 * @module domains/ai/tools/define-tool/prepare
 */
import type { Replace } from '@lib/ai/sanitize'

/** Text pages show where a fact is unknown; a model would read it as one. */
const PLACEHOLDERS = new Set(['Unknown', 'No synopsis available.'])

export const dropPlaceholders: Replace = (value, key) => {
  if (typeof value === 'string' && PLACEHOLDERS.has(value)) return null
  return key === 'year' && value === 0 ? null : value
}
