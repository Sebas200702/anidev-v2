/**
 * Lighthouse benchmark behind a Brotli proxy (matches Cloudflare delivery).
 *
 *   bun run perf:bench --origin http://127.0.0.1:4332 --out /tmp/bench/a
 *   bun run perf:bench --base https://anidev.app --out /tmp/bench/prod
 *   bun run perf:bench --out /tmp/bench/b --compare /tmp/bench/a
 *
 * Flags: --origin (default http://127.0.0.1:4332), --base (remote https URL
 * skips the proxy), --port (4340), --out, --label, --runs (1), --pages
 * (/a,/b), --compare <dir>,
 * --budget-kb (1024, max compressed initial-load transfer per page).
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import {
  type PageMetrics,
  extractMetrics,
  formatCompare,
  formatLedger,
  pickMedianRun,
} from './ledger'
import { resolvePages } from './pages'
import { startProxy } from './proxy'

const { values: f } = parseArgs({
  options: {
    origin: { type: 'string', default: 'http://127.0.0.1:4332' },
    base: { type: 'string' },
    port: { type: 'string', default: '4340' },
    out: { type: 'string', default: './perf-out' },
    label: { type: 'string', default: 'lighthouse' },
    runs: { type: 'string', default: '1' },
    pages: { type: 'string' },
    compare: { type: 'string' },
    'budget-kb': { type: 'string', default: '1024' },
  },
})

const remote = f.base?.startsWith('https://') ?? false
const port = Number(f.port)
const target = remote
  ? (f.base as string).replace(/\/$/, '')
  : (f.base ?? `http://127.0.0.1:${port}`).replace(/\/$/, '')
const out = f.out as string
mkdirSync(out, { recursive: true })

const budget = Number(f['budget-kb'])
const proxy = remote ? null : startProxy(f.origin as string, port)

async function warm(url: string) {
  for (let i = 0; i < 2; i++) {
    await fetch(url, { headers: { 'accept-encoding': 'br' } }).catch(() => {})
  }
}

function lighthouse(url: string, file: string): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn(
      'bunx',
      [
        'lighthouse@13',
        url,
        '--output=json',
        `--output-path=${file}`,
        '--chrome-flags=--headless=new --no-sandbox',
        '--quiet',
      ],
      { stdio: 'ignore' }
    )
    proc.on('exit', (code) => resolve(code === 0))
    proc.on('error', () => resolve(false))
  })
}

const rows: PageMetrics[] = []
try {
  for (const [name, path] of resolvePages(f.pages)) {
    const url = target + path
    await warm(url)
    const runs: PageMetrics[] = []
    for (let i = 1; i <= Number(f.runs); i++) {
      const file = join(
        out,
        Number(f.runs) > 1 ? `${name}.run${i}.json` : `${name}.json`
      )
      if (!(await lighthouse(url, file))) {
        console.error(`${name} run ${i}: lighthouse failed`)
        continue
      }
      runs.push(extractMetrics(name, JSON.parse(readFileSync(file, 'utf8'))))
    }
    if (runs.length === 0) continue
    const row = pickMedianRun(runs)
    rows.push(row)
    console.log(`${name} perf ${row.perf} lcp ${(row.lcp / 1000).toFixed(2)}s`)
  }
} finally {
  proxy?.stop()
}

writeFileSync(
  join(out, 'ledger.md'),
  formatLedger(f.label as string, rows, budget)
)
writeFileSync(join(out, 'metrics.json'), JSON.stringify(rows, null, 2))
console.log(formatLedger(f.label as string, rows, budget))

if (f.compare) {
  const before: PageMetrics[] = JSON.parse(
    readFileSync(join(f.compare, 'metrics.json'), 'utf8')
  )
  console.log(`\nCompare ${f.compare} > ${out}\n${formatCompare(before, rows)}`)
}
