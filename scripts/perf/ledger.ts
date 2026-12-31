/** Pure metric extraction, aggregation and markdown formatting. */

export interface PageMetrics {
  name: string
  perf: number
  fcp: number
  lcp: number
  tbt: number
  cls: number
  transferKb: number
  imageKb: number
  scriptKb: number
  cssKb: number
  documentKb: number
  requests: number
  dom: number
  ttfb: number
  /** Top requests by transfer size (path + query, KB, type). */
  heavy: HeavyRequest[]
}

export interface HeavyRequest {
  path: string
  kb: number
  type: string
}

const LCP_BUDGET_MS = 2500

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** The run whose Perf score is the median (lower middle on even counts). */
export function pickMedianRun(runs: PageMetrics[]): PageMetrics {
  const sorted = [...runs].sort((a, b) => a.perf - b.perf)
  return sorted[Math.floor((sorted.length - 1) / 2)]
}

/** Maps a Lighthouse result (LHR) to the ledger row. */
export function extractMetrics(
  name: string,
  // eslint-disable-next-line typescript/no-explicit-any -- Lighthouse JSON is untyped here
  lhr: any
): PageMetrics {
  const a = lhr.audits
  const items: Array<{ resourceType: string; transferSize: number }> =
    a['resource-summary']?.details?.items ?? []
  const kb = (type: string) =>
    (items.find((i) => i.resourceType === type)?.transferSize ?? 0) / 1024
  const requests =
    (a['resource-summary']?.details?.items ?? []).find(
      (i: { resourceType: string; requestCount: number }) =>
        i.resourceType === 'total'
    )?.requestCount ?? 0
  const net: Array<{
    url: string
    transferSize?: number
    resourceType?: string
  }> = a['network-requests']?.details?.items ?? []
  const heavy = [...net]
    .toSorted((x, y) => (y.transferSize ?? 0) - (x.transferSize ?? 0))
    .slice(0, 5)
    .map((r) => {
      const u = new URL(r.url)
      return {
        path:
          u.protocol === 'data:' ? r.url.slice(0, 40) : u.pathname + u.search,
        kb: Math.round((r.transferSize ?? 0) / 1024),
        type: r.resourceType ?? 'Other',
      }
    })
  return {
    name,
    perf: Math.round((lhr.categories.performance.score ?? 0) * 100),
    fcp: a['first-contentful-paint'].numericValue,
    lcp: a['largest-contentful-paint'].numericValue,
    tbt: a['total-blocking-time'].numericValue,
    cls: a['cumulative-layout-shift'].numericValue,
    transferKb: kb('total'),
    imageKb: kb('image'),
    scriptKb: kb('script'),
    cssKb: kb('stylesheet'),
    documentKb: kb('document'),
    requests,
    dom: (a['dom-size'] ?? a['dom-size-insight'])?.numericValue ?? 0,
    ttfb: a['server-response-time']?.numericValue ?? 0,
    heavy,
  }
}

const avg = (rows: PageMetrics[], pick: (r: PageMetrics) => number) =>
  rows.length ? rows.reduce((s, r) => s + pick(r), 0) / rows.length : 0
const s = (ms: number) => (ms / 1000).toFixed(2)
const lcpPass = (rows: PageMetrics[]) =>
  rows.filter((r) => r.lcp <= LCP_BUDGET_MS).length

const HEAD =
  '| Page | Perf | FCP s | LCP s | TBT ms | CLS | Transfer KB | Img KB | JS KB | CSS KB | Doc KB | Req | DOM | TTFB ms | Budget |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'

export function formatLedger(
  label: string,
  rows: PageMetrics[],
  budgetKb = 1024
): string {
  const verdict = (r: PageMetrics) => {
    if (r.name === 'Average') return ''
    return r.transferKb < budgetKb ? 'PASS' : 'FAIL'
  }
  const line = (r: PageMetrics) =>
    `| ${r.name} | ${r.perf} | ${s(r.fcp)} | ${s(r.lcp)} | ${Math.round(r.tbt)} | ${r.cls.toFixed(3)} | ${Math.round(r.transferKb)} | ${Math.round(r.imageKb)} | ${Math.round(r.scriptKb)} | ${Math.round(r.cssKb)} | ${Math.round(r.documentKb)} | ${r.requests} | ${r.dom} | ${Math.round(r.ttfb)} | ${verdict(r)} |`
  const mean: PageMetrics = {
    name: 'Average',
    perf: avg(rows, (r) => r.perf),
    fcp: avg(rows, (r) => r.fcp),
    lcp: avg(rows, (r) => r.lcp),
    tbt: avg(rows, (r) => r.tbt),
    cls: avg(rows, (r) => r.cls),
    transferKb: avg(rows, (r) => r.transferKb),
    imageKb: avg(rows, (r) => r.imageKb),
    scriptKb: avg(rows, (r) => r.scriptKb),
    cssKb: avg(rows, (r) => r.cssKb),
    documentKb: avg(rows, (r) => r.documentKb),
    requests: Math.round(avg(rows, (r) => r.requests)),
    dom: Math.round(avg(rows, (r) => r.dom)),
    ttfb: avg(rows, (r) => r.ttfb),
    heavy: [],
  }
  mean.perf = Math.round(mean.perf * 10) / 10
  return [
    `# ${label}`,
    '',
    HEAD,
    ...rows.map(line),
    line(mean),
    '',
    `Pages with LCP <= 2.5 s: ${lcpPass(rows)}/${rows.length}`,
    `Under ${budgetKb} KB budget: ${rows.filter((r) => r.transferKb < budgetKb).length}/${rows.length}`,
    '',
    ...overBudget(rows, budgetKb),
  ].join('\n')
}

/** `before > after` per page for Perf, LCP, transfer and TBT. */
export function formatCompare(
  before: PageMetrics[],
  after: PageMetrics[]
): string {
  const byName = new Map(before.map((r) => [r.name, r]))
  const lines = [
    '| Page | Perf | LCP s | Transfer KB | TBT ms |',
    '|---|---|---|---|---|',
  ]
  for (const a of after) {
    const b = byName.get(a.name)
    if (!b) continue
    lines.push(
      `| ${a.name} | ${b.perf} > ${a.perf} | ${s(b.lcp)} > ${s(a.lcp)} | ${Math.round(b.transferKb)} > ${Math.round(a.transferKb)} | ${Math.round(b.tbt)} > ${Math.round(a.tbt)} |`
    )
  }
  lines.push(
    `| Average | ${avg(before, (r) => r.perf).toFixed(1)} > ${avg(after, (r) => r.perf).toFixed(1)} | ${s(avg(before, (r) => r.lcp))} > ${s(avg(after, (r) => r.lcp))} | ${Math.round(avg(before, (r) => r.transferKb))} > ${Math.round(avg(after, (r) => r.transferKb))} | ${Math.round(avg(before, (r) => r.tbt))} > ${Math.round(avg(after, (r) => r.tbt))} |`,
    `LCP <= 2.5 s: ${lcpPass(before)}/${before.length} > ${lcpPass(after)}/${after.length}`
  )
  return lines.join('\n')
}

function overBudget(rows: PageMetrics[], budgetKb: number): string[] {
  const out: string[] = []
  for (const r of rows.filter((x) => x.transferKb >= budgetKb)) {
    out.push(
      `## ${r.name} over budget (${Math.round(r.transferKb)} KB)`,
      '',
      '| Request | Size | Type |',
      '|---|---|---|'
    )
    for (const h of r.heavy) out.push(`| ${h.path} | ${h.kb} KB | ${h.type} |`)
    out.push('')
  }
  return out
}
