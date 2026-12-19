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

const STRING = /("(?:\\.|[^"\\])*")(\s*:)?/y

/** Single-kind rules, tried in order after a string. */
const RULES: readonly (readonly [JsonTokenKind, RegExp])[] = [
  ['number', /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y],
  ['boolean', /\b(?:true|false)\b/y],
  ['null', /\bnull\b/y],
  ['punct', /[{}[\],:]/y],
  ['space', /\s+/y],
  ['other', /[^\s{}[\],:"]+|"/y],
]

interface TokenRead {
  tokens: JsonToken[]
  length: number
}

/** A string, or a key when a colon follows (its gap becomes `space`). */
const readString = (text: string, pos: number): TokenRead | null => {
  STRING.lastIndex = pos
  const match = STRING.exec(text)
  if (!match) return null
  const [whole, str, colon] = match
  if (!colon)
    return { tokens: [{ kind: 'string', text: str }], length: whole.length }
  const gap = colon.slice(0, -1)
  const tokens: JsonToken[] = [{ kind: 'key', text: str }]
  if (gap) tokens.push({ kind: 'space', text: gap })
  tokens.push({ kind: 'punct', text: ':' })
  return { tokens, length: whole.length }
}

/** The token(s) starting at `pos`, or `null` when nothing matches. */
const readToken = (text: string, pos: number): TokenRead | null => {
  const str = readString(text, pos)
  if (str) return str
  for (const [kind, rule] of RULES) {
    rule.lastIndex = pos
    const match = rule.exec(text)
    if (match) {
      return { tokens: [{ kind, text: match[0] }], length: match[0].length }
    }
  }
  return null
}

/**
 * Splits JSON text into classified tokens. Lossless and total: text that is
 * not valid JSON still tokenizes (as `other`) and never throws.
 */
export const tokenizeJson = (text: string): JsonToken[] => {
  const tokens: JsonToken[] = []
  let pos = 0
  let read = readToken(text, pos)
  while (read) {
    tokens.push(...read.tokens)
    pos += read.length
    read = readToken(text, pos)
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
