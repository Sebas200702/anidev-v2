/**
 * Aggregates the per-mode throughput runs into a markdown table.
 * Reads `<root>/<mode>/index/**.json` (sidecars) and `<root>/modes.out`
 * (bash `time` of each `run.ts`: `real R user U sys S`).
 *
 * Usage: `bun scripts/scene-index/throughput-report.ts <root> <mode>...`
 *
 * @module scripts/scene-index/throughput-report
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { EpisodeSidecar } from './types'

const [root, ...modes] = process.argv.slice(2)
if (!root || modes.length === 0)
  throw new Error('usage: throughput-report.ts <root> <mode>...')

const times = new Map<string, { real: number; cpu: number }>()
const outFile = join(root, 'modes.out')
let current = ''
for (const line of existsSync(outFile)
  ? readFileSync(outFile, 'utf8').split('\n')
  : []) {
  const head = /^=== (\S+) /.exec(line)
  if (head) current = head[1]
  const t = /^real ([\d.]+) user ([\d.]+) sys ([\d.]+)/.exec(line)
  if (t && current)
    times.set(current, { real: Number(t[1]), cpu: Number(t[2]) + Number(t[3]) })
}

const sidecars = (dir: string): EpisodeSidecar[] => {
  const base = join(dir, 'index')
  const out: EpisodeSidecar[] = []
  for (const mal of existsSync(base) ? readdirSync(base) : [])
    for (const f of readdirSync(join(base, mal)))
      if (f.endsWith('.json'))
        out.push(JSON.parse(readFileSync(join(base, mal, f), 'utf8')))
  return out
}
const fmt = (x: number, d = 1) => x.toFixed(d)

console.log(
  '| mode | episodes | video min | wall s/window | video min per min | CPU s per video min | CPU % of one core | MB | MB/s | decoded | kept | rows per video s |'
)
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|')
for (const m of modes) {
  const s = sidecars(join(root, m))
  if (s.length === 0) continue
  const win = s.reduce((a, x) => a + x.windowSec, 0)
  const wall = s.reduce((a, x) => a + x.wallMs, 0) / 1000
  const mb = s.reduce((a, x) => a + x.networkBytes, 0) / 1048576
  const dec = s.reduce((a, x) => a + x.framesDecoded, 0)
  const kept = s.reduce((a, x) => a + x.framesKept, 0)
  const t = times.get(m)
  console.log(
    `| ${m} | ${s.length} | ${fmt(win / 60)} | ${fmt(wall / s.length)} | ${fmt(win / wall)} | ${t ? fmt(t.cpu / (win / 60)) : 'n/a'} | ${t ? fmt((t.cpu / t.real) * 100, 0) : 'n/a'} | ${fmt(mb)} | ${fmt(mb / wall, 2)} | ${dec} | ${kept} | ${fmt(kept / win, 2)} |`
  )
}
