/**
 * Link target vetting for the rich-text parser.
 *
 * @module shared/utils/rich-text/href
 * @remarks
 * Only absolute `http:`/`https:` URLs without credentials and same-site
 * `/paths` pass. The result comes from the URL parser (`URL.href`), which
 * percent-encodes quotes and angle brackets, so it is never the raw input.
 */

const BASE = 'https://internal.invalid'
/** Whitespace, control characters and backslashes never belong in a target. */
const isUnsafe = (value: string): boolean => {
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0
    if (code <= 0x20 || (code >= 0x7f && code <= 0x9f) || char === '\\')
      return true
  }
  return false
}

/** Dot-segments (also percent-encoded) in the path of a `/path` target. */
const hasDotSegment = (raw: string): boolean =>
  raw
    .split(/[?#]/, 1)[0]
    .split('/')
    .some((segment) => /^(?:\.|%2e){1,2}$/i.test(segment))

/** A vetted link target. */
export interface SafeHref {
  href: string
  internal: boolean
}

/**
 * Vets a link target.
 *
 * @param raw - Target as written in the source
 * @returns The normalized target, or `undefined` when it is not allowed
 *
 * @example
 * ```ts
 * sanitizeHref('https://a.test') // { href: 'https://a.test/', internal: false }
 * sanitizeHref('javascript:alert(1)') // undefined
 * ```
 */
export const sanitizeHref = (raw: string): SafeHref | undefined => {
  if (raw === '' || isUnsafe(raw)) return undefined
  try {
    if (raw.startsWith('/')) {
      if (raw.startsWith('//') || hasDotSegment(raw)) return undefined
      const url = new URL(raw, BASE)
      if (url.origin !== BASE) return undefined
      const href = `${url.pathname}${url.search}${url.hash}`
      if (!/^\/(?!\/)/.test(href)) return undefined
      return { href, internal: true }
    }
    const url = new URL(raw)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined
    if (url.username !== '' || url.password !== '') return undefined
    return { href: url.href, internal: false }
  } catch {
    return undefined
  }
}
