/**
 * Tidies one changelog entry for Discord.
 *
 * @module release/discord/entry
 */

/** Longest entry kept, in characters. */
const MAX_LENGTH = 300

const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1)

/**
 * Removes commit and issue links, capitalizes the first letter (after the
 * bold scope) and cuts very long entries.
 */
export const cleanEntry = (entry: string): string => {
  const plain = entry
    .replace(/,\s*closes\s.*$/i, '')
    .replace(/\s*\(\[[^\]]*\]\([^)]*\)\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .trim()
  const [, scope = '', text = ''] = /^(\*\*.+?:\*\*\s+)?(.*)$/.exec(plain) ?? []
  const result = `${scope}${capitalize(text)}`
  return result.length > MAX_LENGTH
    ? `${result.slice(0, MAX_LENGTH - 1)}…`
    : result
}
