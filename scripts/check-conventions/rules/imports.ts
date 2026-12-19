/**
 * @module check-conventions/rules/imports
 * Module-specifier rules: parent-relative, bare root alias, package.json.
 */
import { findSpecifiers, lineOf } from '../specifiers'
import type { Rule, Violation } from '../types'
import { violation } from './util'

export const noRelativeParentImport: Rule = {
  id: 'no-relative-parent-import',
  check(file) {
    return findSpecifiers(file.code)
      .filter((s) => s.value === '..' || s.value.startsWith('../'))
      .map((s) =>
        violation(
          file,
          s.line,
          this.id,
          `parent-relative import '${s.value}': use a path alias or './'`
        )
      )
  },
}

export const noBareRootAlias: Rule = {
  id: 'no-bare-root-alias',
  check(file, ctx) {
    const out: Violation[] = []
    for (const s of findSpecifiers(file.code)) {
      if (!s.value.startsWith('@/')) continue
      const target = `src/${s.value.slice(2)}`
      const hit = Object.entries(ctx.aliases)
        .filter(([, dir]) => target === dir || target.startsWith(`${dir}/`))
        .toSorted((a, b) => b[1].length - a[1].length)[0]
      if (!hit) continue
      const rest = target.slice(hit[1].length)
      out.push(
        violation(
          file,
          s.line,
          this.id,
          `'${s.value}' has a specific alias: use '${hit[0]}${rest}'`
        )
      )
    }
    return out
  },
}

export const noPackageJsonImport: Rule = {
  id: 'no-package-json-import',
  check(file) {
    return findSpecifiers(file.code)
      .filter((s) => /(^|\/)package\.json$/.test(s.value))
      .map((s) =>
        violation(
          file,
          s.line,
          this.id,
          `'${s.value}': inject the version at build time instead`
        )
      )
  },
}

const IMPORT_DECL = /^import\s[^'"]*?\bfrom\s*(['"])([^'"\n]+)\1/gm

export const noDuplicateImport: Rule = {
  id: 'no-duplicate-import',
  check(file) {
    const seen = new Set<string>()
    const out: Violation[] = []
    for (const m of file.code.matchAll(IMPORT_DECL)) {
      const spec = m[2]
      if (seen.has(spec)) {
        const line = lineOf(file.code, (m.index ?? 0) + m[0].indexOf(m[1]))
        out.push(
          violation(
            file,
            line,
            this.id,
            `'${spec}' is imported more than once: merge into one import`
          )
        )
      }
      seen.add(spec)
    }
    return out
  },
}
