/**
 * Test helper: builds expected token lists from a compact table row so long
 * tokenizer fixtures stay one short row per case.
 *
 * @module test-utils/token-table
 */

/**
 * Zips space-separated token kinds with their texts into token objects.
 *
 * @param kinds - Space-separated token kinds, one per token (empty for none).
 * @param texts - Token texts in the same order.
 * @param field - Property that holds the text (`text` or `value`).
 * @param hrefs - Hrefs consumed in order by every `link` token.
 * @returns Token objects with exactly `kind`, the text field and, for links, `href`.
 */
export const zipTokens = <Field extends string>(
  kinds: string,
  texts: readonly string[],
  field: Field,
  hrefs: readonly string[] = []
): Array<Record<string, string>> => {
  const queue = [...hrefs]
  return kinds
    .split(' ')
    .filter(Boolean)
    .map((kind, index) => ({
      kind,
      [field]: texts[index],
      ...(kind === 'link' ? { href: queue.shift() as string } : {}),
    }))
}
