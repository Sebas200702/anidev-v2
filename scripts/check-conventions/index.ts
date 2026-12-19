/**
 * @module check-conventions
 * CLI: `bun scripts/check-conventions/index.ts [--rule <id>] [--quiet]`.
 * Prints `path:line rule-id message`, a per-rule summary, exits 1 on any hit.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SCAN_IGNORE } from './config'
import { RULES } from './rules'
import { loadFiles } from './scan'
import type { Violation } from './types'

const root = process.cwd()
const args = process.argv.slice(2)
const only = args.includes('--rule') ? args[args.indexOf('--rule') + 1] : null
const quiet = args.includes('--quiet')

const tsconfig = JSON.parse(readFileSync(join(root, 'tsconfig.json'), 'utf8'))
const aliases: Record<string, string> = {}
for (const [key, [target]] of Object.entries<string[]>(
  tsconfig.compilerOptions.paths
)) {
  if (key === '@/*') continue
  aliases[key.replace(/\/\*$/, '')] = target
    .replace(/^\.\//, '')
    .replace(/\/\*$/, '')
}

const files = loadFiles(root, SCAN_IGNORE)
const ctx = { aliases, allPaths: files.map((f) => f.path) }
const rules = only ? RULES.filter((r) => r.id === only) : RULES

const found: Violation[] = []
for (const rule of rules)
  for (const file of files) found.push(...rule.check(file, ctx))

if (!quiet)
  for (const v of found)
    console.log(`${v.path}:${v.line} ${v.rule} ${v.message}`)

console.log('\ncheck-conventions summary')
for (const rule of rules) {
  const n = found.filter((v) => v.rule === rule.id).length
  console.log(`  ${n === 0 ? 'ok  ' : 'FAIL'} ${rule.id}: ${n}`)
}
console.log(`${found.length} violation(s) in ${files.length} files`)
process.exit(found.length > 0 ? 1 : 0)
