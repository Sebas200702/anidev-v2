/**
 * JSON helpers for the API docs: tokenizer, truncation and pretty printing.
 *
 * @module shared/content/api-docs/json-tokens
 * @remarks
 * Pure and dependency-free so the server-rendered example and the Try-it
 * island color JSON the same way.
 */

/** Token classes; each maps to one color utility in the renderer. */
export type JsonTokenKind =
  | 'key'
  | 'string'
  | 'number'
  | 'boolean'
  | 'null'
  | 'punct'
  | 'space'
  | 'other'

/** One slice of the source text. Joining every `text` restores the input. */
export interface JsonToken {
  kind: JsonTokenKind
  text: string
}

const TOKEN =
  /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false)\b|\b(null)\b|([{}[\],:])|(\s+)|([^\s{}[\],:"]+|")/gy

/**
 * Splits JSON text into classified tokens. Lossless and total: text that is
 * not valid JSON still tokenizes (as `other`) and never throws.
 */
export const tokenizeJson = (text: string): JsonToken[] => {
  const tokens: JsonToken[] = []
  TOKEN.lastIndex = 0
  let match = TOKEN.exec(text)
  while (match) {
    const [, str, colon, num, bool, nul, punct, space, other] = match
    if (str !== undefined) {
      tokens.push({ kind: colon ? 'key' : 'string', text: str })
      if (colon) {
        tokens.push({ kind: 'punct', text: ':' })
        const gap = colon.slice(0, -1)
        if (gap)
          tokens.splice(tokens.length - 1, 0, { kind: 'space', text: gap })
      }
    } else if (num !== undefined) tokens.push({ kind: 'number', text: num })
    else if (bool !== undefined) tokens.push({ kind: 'boolean', text: bool })
    else if (nul !== undefined) tokens.push({ kind: 'null', text: nul })
    else if (punct !== undefined) tokens.push({ kind: 'punct', text: punct })
    else if (space !== undefined) tokens.push({ kind: 'space', text: space })
    else tokens.push({ kind: 'other', text: other ?? match[0] })
    match = TOKEN.exec(text)
  }
  return tokens
}

/**
 * Shortens a parsed JSON value for display: arrays keep their first
 * `maxItems` entries plus a `… N more` marker; long strings are cut.
 *
 * @param value - Parsed JSON
 * @param maxItems - Array entries to keep
 * @param maxString - Longest string kept whole
 */
export const truncateJson = (
  value: unknown,
  maxItems: number,
  maxString = 160
): unknown => {
  if (typeof value === 'string') {
    return value.length > maxString
      ? `${value.slice(0, maxString - 1)}…`
      : value
  }
  if (Array.isArray(value)) {
    const kept = value
      .slice(0, maxItems)
      .map((item) => truncateJson(item, maxItems, maxString))
    return value.length > maxItems
      ? [...kept, `… ${value.length - maxItems} more`]
      : kept
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        truncateJson(item, maxItems, maxString),
      ])
    )
  }
  return value
}

/** `JSON.stringify` with two-space indentation. */
export const prettyJson = (value: unknown): string =>
  JSON.stringify(value, null, 2)
