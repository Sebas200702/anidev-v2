import { RULES } from '../rules'
import { makeSourceFile } from '../scan'
import type { RuleContext } from '../types'

export const ctx: RuleContext = {
  aliases: {
    '@anime': 'src/domains/anime',
    '@lib': 'src/lib',
    '@shared': 'src/shared',
  },
  allPaths: [],
}

/** Run one rule over an inline fixture; returns `line` of each hit. */
export function run(
  id: string,
  path: string,
  content: string,
  context: RuleContext = ctx
) {
  const rule = RULES.find((r) => r.id === id)
  if (!rule) throw new Error(`unknown rule ${id}`)
  return rule.check(makeSourceFile(path, content), context).map((v) => v.line)
}
