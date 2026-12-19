/**
 * @module check-conventions/specifiers
 * Finds every module specifier in a file: static/dynamic imports, re-exports,
 * `require`, and vitest module helpers.
 */

const SPECIFIER =
  /(?:\bfrom\s*|\bimport\s*\(?\s*|\b(?:mock|doMock|unmock|doUnmock)\s*\(\s*|\bimportActual(?:<[^>]*>)?\s*\(\s*|\brequire\s*\(\s*)(['"])([^'"\n]+)\1/g

export interface Specifier {
  value: string
  line: number
}

/** Every module specifier in `code` with its 1-based line. */
export function findSpecifiers(code: string): Specifier[] {
  const out: Specifier[] = []
  for (const m of code.matchAll(SPECIFIER)) {
    const start = (m.index ?? 0) + m[0].indexOf(m[1])
    out.push({
      value: m[2],
      line: code.slice(0, start).split('\n').length,
    })
  }
  return out
}

/** 1-based line of a character offset. */
export function lineOf(code: string, index: number): number {
  return code.slice(0, index).split('\n').length
}
