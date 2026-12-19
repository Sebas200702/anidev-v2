/**
 * @module check-conventions/rules/util
 * Helpers shared by the rules.
 */
import { lineOf } from '../specifiers'
import type { Rule, SourceFile, Violation } from '../types'

export const violation = (
  file: SourceFile,
  line: number,
  rule: string,
  message: string
): Violation => ({ path: file.path, line, rule, message })

/** A rule that reports one violation per regex match in `pick(file)`. */
export function regexRule(opts: {
  id: string
  applies: (file: SourceFile) => boolean
  pick?: (file: SourceFile) => string
  pattern: RegExp
  /** Return false to skip a match (e.g. a false positive). */
  accept?: (m: RegExpMatchArray, text: string) => boolean
  message: (m: RegExpMatchArray) => string
}): Rule {
  return {
    id: opts.id,
    check(file) {
      if (!opts.applies(file)) return []
      const text = opts.pick ? opts.pick(file) : file.code
      const out: Violation[] = []
      for (const m of text.matchAll(opts.pattern)) {
        if (opts.accept && !opts.accept(m, text)) continue
        out.push(
          violation(file, lineOf(text, m.index ?? 0), opts.id, opts.message(m))
        )
      }
      return out
    },
  }
}

export const notStyles = (file: SourceFile) =>
  !file.path.startsWith('src/styles/')
