/** Command line parsing of the baseline. */
import { mkdtempSync, readFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Options, SampleItem } from './types'

const value = (args: string[], flag: string): string | undefined => {
  const at = args.indexOf(flag)
  return at >= 0 ? args[at + 1] : undefined
}

/** Parses `process.argv.slice(2)`. */
export const parseOptions = (args: string[]): Options => {
  const limit = value(args, '--limit')
  const kinds = value(args, '--kinds')
  return {
    set: value(args, '--set') ?? join(homedir(), '.cache', 'anidev-gemeval'),
    out: value(args, '--out') ?? mkdtempSync(join(tmpdir(), 'imgbaseline.')),
    limit: limit ? Number(limit) : null,
    kinds: kinds ? kinds.split(',') : null,
    noLlm: args.includes('--no-llm'),
    concurrency: Number(value(args, '--concurrency') ?? 1),
  }
}

/** Loads and filters the sample: kinds first, then an even spread for `--limit`. */
export const loadSample = (opts: Options): SampleItem[] => {
  let items: SampleItem[] = JSON.parse(
    readFileSync(join(opts.set, 'sample.json'), 'utf8')
  )
  if (opts.kinds) items = items.filter((s) => opts.kinds?.includes(s.kind))
  const n = opts.limit
  if (n === null || n >= items.length) return items
  // Round-robin over kinds so a small limit still covers every kind.
  const byKind = new Map<string, SampleItem[]>()
  for (const s of items) byKind.set(s.kind, [...(byKind.get(s.kind) ?? []), s])
  const picked: SampleItem[] = []
  for (let k = 0; picked.length < n; k++) {
    for (const list of byKind.values())
      if (list[k] && picked.length < n) picked.push(list[k])
  }
  return picked
}
