/**
 * Safe serializer for JSON-LD embedded in a `<script>` tag.
 *
 * @module domains/seo/utils/json-ld/serialize/util
 */

const ESCAPES: Record<string, string> = {
  '<': String.raw`\u003c`,
  '>': String.raw`\u003e`,
  '&': String.raw`\u0026`,
  '\u2028': String.raw`\u2028`,
  '\u2029': String.raw`\u2029`,
}

/**
 * `JSON.stringify` that is safe inside `<script type="application/ld+json">`.
 *
 * @remarks `<`, `>` and `&` become `\uXXXX` (so `</script>` and `<!--` cannot
 * close or confuse the tag) as do U+2028/U+2029; the result still parses to
 * the same value with `JSON.parse`.
 */
export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, (char) => ESCAPES[char])
