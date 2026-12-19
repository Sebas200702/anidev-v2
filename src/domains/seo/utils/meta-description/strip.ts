/**
 * Linear-time text strippers for the meta description.
 *
 * @module domains/seo/utils/meta-description/strip
 * @remarks Hand-written scanners for what `/<[^>]*>/g`, `/\[([^\]]+)\]\([^)]*\)/g`
 * and `/[\s,;:.\-–—]+$/u` match, without their quadratic backtracking on
 * unclosed brackets or long separator runs.
 */

/** Replaces every `<…>` (up to the first `>`) with `replacement`. */
export const stripTags = (text: string, replacement: string): string => {
  let out = ''
  let pos = 0
  let open = text.indexOf('<')
  while (open !== -1) {
    const close = text.indexOf('>', open + 1)
    if (close === -1) break
    out += text.slice(pos, open) + replacement
    pos = close + 1
    open = text.indexOf('<', pos)
  }
  return out + text.slice(pos)
}

/** End (exclusive) of the `](…)` that follows a link label, or -1. */
const linkEnd = (text: string, labelEnd: number): number =>
  text[labelEnd + 1] === '(' ? text.indexOf(')', labelEnd + 2) : -1

/** `[label](url)` -> `label`. */
export const unwrapMarkdownLinks = (text: string): string => {
  let out = ''
  let pos = 0
  let open = text.indexOf('[')
  while (open !== -1) {
    const labelEnd = text.indexOf(']', open + 1)
    if (labelEnd === -1) break
    const end = labelEnd > open + 1 ? linkEnd(text, labelEnd) : -1
    if (end === -1) {
      open = text.indexOf('[', open + 1)
      continue
    }
    out += text.slice(pos, open) + text.slice(open + 1, labelEnd)
    pos = end + 1
    open = text.indexOf('[', pos)
  }
  return out + text.slice(pos)
}

const TRAILING_SEPARATOR = /^[\s,;:.\-–—]$/u

/** Drops trailing whitespace and `, ; : . - – —`. */
export const trimTrailingSeparators = (text: string): string => {
  let end = text.length
  while (end > 0 && TRAILING_SEPARATOR.test(text[end - 1])) end -= 1
  return text.slice(0, end)
}
