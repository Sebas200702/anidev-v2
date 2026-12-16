/**
 * Inline markup parser for content text.
 *
 * @module shared/components/prose/inline
 */

/** A parsed inline run. */
export type InlineToken =
  | { kind: 'text'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'strong'; value: string }
  | { kind: 'link'; value: string; href: string }

const PATTERN = /\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g

/**
 * Splits text into runs of plain text, links, code and bold.
 *
 * @param text - Content string using `[label](href)`, `` `code` `` and `**bold**`
 * @returns Tokens in source order; unmatched markup stays plain text
 * @example
 * ```ts
 * parseInline('See [GitHub](https://github.com)')
 * // [{ kind: 'text', value: 'See ' }, { kind: 'link', value: 'GitHub', href: '...' }]
 * ```
 */
export const parseInline = (text: string): InlineToken[] => {
  const tokens: InlineToken[] = []
  let cursor = 0
  for (const match of text.matchAll(PATTERN)) {
    const start = match.index ?? 0
    if (start > cursor) {
      tokens.push({ kind: 'text', value: text.slice(cursor, start) })
    }
    if (match[1] !== undefined) {
      tokens.push({ kind: 'link', value: match[1], href: match[2] })
    } else if (match[3] !== undefined) {
      tokens.push({ kind: 'code', value: match[3] })
    } else {
      tokens.push({ kind: 'strong', value: match[4] })
    }
    cursor = start + match[0].length
  }
  if (cursor < text.length) {
    tokens.push({ kind: 'text', value: text.slice(cursor) })
  }
  return tokens
}

/** Whether a link leaves the site (opens in a new tab). */
export const isExternalHref = (href: string): boolean =>
  /^https?:\/\//.test(href)
