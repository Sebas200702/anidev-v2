/**
 * @module check-conventions/rules/files
 * File/folder naming and barrel-import rules.
 */
import { DEEP_IMPORT_EXEMPT } from '../config'
import { findSpecifiers } from '../specifiers'
import type { Rule, Violation } from '../types'
import { violation } from './util'

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PASCAL = /^[A-Z][A-Za-z0-9]*$/
const FILE_EXEMPT = new Set(['index.ts', 'env.d.ts', 'Picture.tsx'])

const exemptSegment = (s: string) =>
  s.startsWith('_') || /^\[.+\](\.\w+)*$/.test(s) || s.endsWith(']')

export const kebabCaseFiles: Rule = {
  id: 'kebab-case-files',
  check(file, ctx) {
    const out: Violation[] = []
    const parts = file.path.split('/')
    const name = parts[parts.length - 1]
    // Report each bad folder once, on its first file.
    parts.slice(1, -1).forEach((dir, i) => {
      if (exemptSegment(dir) || KEBAB.test(dir)) return
      const prefix = parts.slice(0, i + 2).join('/')
      // PascalCase folders are for React components (MiniPlayer/MiniPlayerView.tsx).
      if (
        PASCAL.test(dir) &&
        ctx.allPaths.some(
          (p) => p.startsWith(`${prefix}/`) && p.endsWith('.tsx')
        )
      )
        return
      const first = ctx.allPaths.find((p) => p.startsWith(`${prefix}/`))
      if (first === file.path)
        out.push(
          violation(file, 1, this.id, `folder '${prefix}' is not kebab-case`)
        )
    })
    if (FILE_EXEMPT.has(name) || exemptSegment(name)) return out
    const base = name.replace(/\.(ts|tsx|astro)$/, '')
    const inReactFolder = parts
      .slice(1, -1)
      .some((d) => PASCAL.test(d) && !KEBAB.test(d))
    if (
      file.ext === 'ts' &&
      inReactFolder &&
      /^use[A-Z][A-Za-z0-9]*$/.test(base)
    )
      return out
    const segments = base.split('.')
    const ok = segments.every((s) => KEBAB.test(s) || s === 'd')
    if (
      ok ||
      (file.ext === 'tsx' &&
        segments.every((s) => PASCAL.test(s) || KEBAB.test(s)))
    )
      return out
    out.push(
      violation(
        file,
        1,
        this.id,
        `'${name}' is not kebab-case (.tsx may be PascalCase)`
      )
    )
    return out
  },
}

const LOGIC_LAYERS = 'cache|mappers|repositories|services|policies|middleware'

export const barrelImport: Rule = {
  id: 'barrel-import',
  check(file, ctx) {
    if (file.isTest) return []
    const domains = Object.keys(ctx.aliases).filter((a) =>
      ctx.aliases[a].startsWith('src/domains/')
    )
    const re = new RegExp(
      `^(${domains.join('|')})/(${LOGIC_LAYERS})/([^/]+)/(.+)$`
    )
    const out: Violation[] = []
    for (const s of findSpecifiers(file.code)) {
      const m = s.value.match(re)
      if (!m) continue
      const unitDir = `${ctx.aliases[m[1]]}/${m[2]}/${m[3]}/`
      if (file.path.startsWith(unitDir)) continue
      if (
        DEEP_IMPORT_EXEMPT.some(
          (e) => e.importer === file.path && e.specifier === s.value
        )
      )
        continue
      out.push(
        violation(
          file,
          s.line,
          this.id,
          `deep import '${s.value}': import the unit barrel '${m[1]}/${m[2]}/${m[3]}'`
        )
      )
    }
    return out
  },
}
