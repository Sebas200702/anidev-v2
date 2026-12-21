/**
 * @module check-conventions/rules/max-lines
 * Non-test source files stay within 150 lines.
 */
import { MAX_LINES_EXEMPT } from '../config'
import type { Rule } from '../types'
import { violation } from './util'

export const MAX = 150

export const maxLines: Rule = {
  id: 'max-lines',
  check(file) {
    if (file.isTest) return []
    if (MAX_LINES_EXEMPT.some((e) => e.path === file.path)) return []
    const n = file.content.replace(/\n$/, '').split('\n').length
    if (n <= MAX) return []
    return [
      violation(
        file,
        MAX + 1,
        this.id,
        `${n} lines (max ${MAX}): split by responsibility`
      ),
    ]
  },
}
