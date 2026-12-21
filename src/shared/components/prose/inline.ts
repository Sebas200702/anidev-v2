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

interface InlineMatch {
  token: InlineToken
  /** Index just past the markup. */
  end: number
}

/** `[label](href)` at `i`; the href has no whitespace or `)`. */
const matchLink = (text: string, i: number): InlineMatch | null => {
  const labelEnd = text.indexOf(']', i + 1)
  if (labelEnd <= i + 1 || text[labelEnd + 1] !== '(') return null
  let hrefEnd = labelEnd + 2
  while (hrefEnd < text.length && !/[)\s]/.test(text[hrefEnd])) hrefEnd += 1
  if (hrefEnd === labelEnd + 2 || text[hrefEnd] !== ')') return null
  return {
    token: {
      kind: 'link',
      value: text.slice(i + 1, labelEnd),
      href: text.slice(labelEnd + 2, hrefEnd),
    },
    end: hrefEnd + 1,
  }
}

/** `` `code` `` at `i`. */
const matchCode = (text: string, i: number): InlineMatch | null => {
  const close = text.indexOf('`', i + 1)
  if (close <= i + 1) return null
  return {
    token: { kind: 'code', value: text.slice(i + 1, close) },
    end: close + 1,
  }
}

/** `**bold**` at `i`; the bold text has no `*`. */
const matchStrong = (text: string, i: number): InlineMatch | null => {
  if (!text.startsWith('**', i)) return null
  const close = text.indexOf('*', i + 2)
  if (close <= i + 2 || !text.startsWith('**', close)) return null
  return {
    token: { kind: 'strong', value: text.slice(i + 2, close) },
    end: close + 2,
  }
}

const MATCHERS: Record<
  string,
  (text: string, i: number) => InlineMatch | null
> = { '[': matchLink, '`': matchCode, '*': matchStrong }

/** First inline markup starting at or after `from`. */
const findInline = (
  text: string,
  from: number
): (InlineMatch & { start: number }) | null => {
  for (let i = from; i < text.length; i += 1) {
    const found = MATCHERS[text[i]]?.(text, i)
    if (found) return { ...found, start: i }
  }
  return null
}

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
  let found = findInline(text, cursor)
  while (found) {
    if (found.start > cursor) {
      tokens.push({ kind: 'text', value: text.slice(cursor, found.start) })
    }
    tokens.push(found.token)
    cursor = found.end
    found = findInline(text, cursor)
  }
  if (cursor < text.length) {
    tokens.push({ kind: 'text', value: text.slice(cursor) })
  }
  return tokens
}

/** Whether a link leaves the site (opens in a new tab). */
export const isExternalHref = (href: string): boolean =>
  /^https?:\/\//.test(href)
