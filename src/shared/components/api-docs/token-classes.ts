/**
 * Color utilities of the JSON token kinds and a coalescer that keeps markup small.
 *
 * @module shared/components/api-docs/token-classes
 * @remarks
 * Shared by the server-rendered example and the Try-it island. Punctuation and
 * whitespace carry no class (the block's base color covers them) and merge into
 * their neighbours, so a payload renders as a few spans per value, not per character.
 */
import type {
  JsonToken,
  JsonTokenKind,
} from '@shared/content/api-docs/json-tokens'

export const JSON_TOKEN_CLASS: Record<JsonTokenKind, string> = {
  key: 'text-editorial-ink',
  string: 'text-success',
  number: 'text-warning',
  boolean: 'text-brand-200',
  null: 'italic',
  punct: '',
  space: '',
  other: 'text-danger',
}

/** A run of text with one class (possibly empty). */
export interface JsonSegment {
  /** Character offset in the source text: a stable key. */
  offset: number
  className: string
  text: string
}

/** Merges neighbouring tokens that share a class into one segment. */
export const coalesceTokens = (tokens: readonly JsonToken[]): JsonSegment[] => {
  const segments: JsonSegment[] = []
  let offset = 0
  for (const token of tokens) {
    const className = JSON_TOKEN_CLASS[token.kind]
    const last = segments.at(-1)
    if (last && last.className === className && className === '') {
      last.text += token.text
    } else segments.push({ offset, className, text: token.text })
    offset += token.text.length
  }
  return segments
}
