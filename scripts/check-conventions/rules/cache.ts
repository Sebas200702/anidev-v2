/**
 * @module check-conventions/rules/cache
 * Cache key versions and the public edge cache wrapper.
 */
import { CACHE_VERSION_LITERAL_EXEMPT } from '../config'
import type { Rule, Violation } from '../types'
import { lineOf } from '../specifiers'
import { regexRule, violation } from './util'

const VERSION_HOMES = new Set([
  'src/lib/cache/versions.ts',
  'src/lib/cache/key-prefixes.ts',
])

export const noLiteralCacheVersion = regexRule({
  id: 'no-literal-cache-version',
  applies: (f) =>
    !f.isTest &&
    !VERSION_HOMES.has(f.path) &&
    !CACHE_VERSION_LITERAL_EXEMPT.some((e) => e.path === f.path),
  pattern: /(?<![\w-])[\w-]+:v\d+[:'"`$]/g,
  message: (m) =>
    `literal cache version '${m[0]}': read it from CACHE_VERSIONS`,
})

const FORBIDDEN = [
  /^src\/pages\/api\/(stream|auth|user|party-rooms|search-history|health)\//,
  /^src\/pages\/api\/manga\/.*\/(chapters|pages)\b/,
  /^src\/pages\/api\/manga\/image\b/,
  /^src\/pages\/api\/music\/.*\/(sources|preview|lyrics)\b/,
]

export const publicCacheForbiddenRoute: Rule = {
  id: 'public-cache-forbidden-route',
  check(file) {
    if (file.isTest || !file.code.includes('withPublicCache')) return []
    if (!file.path.startsWith('src/pages/api/')) return []
    const out: Violation[] = []
    if (FORBIDDEN.some((re) => re.test(file.path))) {
      const at = file.code.indexOf('withPublicCache')
      out.push(
        violation(
          file,
          lineOf(file.code, at),
          this.id,
          'withPublicCache on a user/signed/side-effect route'
        )
      )
    }
    const parts = file.code.split(
      /(?=\bexport\s+(?:const|async function|function)\s+\w+)/
    )
    let offset = 0
    for (const part of parts) {
      const name = /^export\s+(?:const|async function|function)\s+(\w+)/.exec(
        part
      )?.[1]
      if (name && name !== 'GET' && part.includes('withPublicCache')) {
        const at = offset + part.indexOf('withPublicCache')
        out.push(
          violation(
            file,
            lineOf(file.code, at),
            this.id,
            `withPublicCache on non-GET export '${name}'`
          )
        )
      }
      offset += part.length
    }
    return out
  },
}
