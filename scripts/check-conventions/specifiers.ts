/**
 * @module check-conventions/specifiers
 * Finds every module specifier in a file: static/dynamic imports, re-exports,
 * `require`, and vitest module helpers.
 */

const QUOTED = String.raw`(['"])([^'"\n]+)\1`

/** One small pattern per way of naming a module (keeps each regex simple). */
const PATTERNS = [
  String.raw`\bfrom\s*`,
  String.raw`\bimport\s*(?:\(\s*)?`,
  String.raw`\b(?:mock|doMock|unmock|doUnmock)\s*\(\s*`,
  String.raw`\bimportActual(?:<[^>]*>)?\s*\(\s*`,
  String.raw`\brequire\s*\(\s*`,
].map((head) => new RegExp(head + QUOTED, 'g'))

export interface Specifier {
  value: string
  line: number
}

/** Every module specifier in `code` with its 1-based line. */
export function findSpecifiers(code: string): Specifier[] {
  const found: { index: number; value: string }[] = []
  for (const pattern of PATTERNS) {
    for (const m of code.matchAll(pattern)) {
      const start = (m.index ?? 0) + m[0].indexOf(m[1])
      found.push({ index: start, value: m[2] })
    }
  }
  return found
    .toSorted((a, b) => a.index - b.index)
    .map((f) => ({ value: f.value, line: lineOf(code, f.index) }))
}

/** 1-based line of a character offset. */
export function lineOf(code: string, index: number): number {
  return code.slice(0, index).split('\n').length
}
