import { describe, expect, it } from 'vitest'
import {
  type PageMetrics,
  extractMetrics,
  formatCompare,
  formatLedger,
  median,
  pickMedianRun,
} from '../ledger'

const row = (over: Partial<PageMetrics> = {}): PageMetrics => ({
  name: 'home',
  perf: 80,
  fcp: 1000,
  lcp: 2000,
  tbt: 10,
  cls: 0.01,
  transferKb: 500,
  imageKb: 200,
  scriptKb: 100,
  cssKb: 50,
  documentKb: 40,
  requests: 20,
  dom: 900,
  ttfb: 120,
  heavy: [],
  ...over,
})

describe('median', () => {
  it('handles odd, even and empty', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([1, 2, 3, 4])).toBe(2.5)
    expect(median([])).toBe(0)
  })
})

describe('pickMedianRun', () => {
  it('returns the run with the median perf', () => {
    const runs = [row({ perf: 90 }), row({ perf: 50 }), row({ perf: 70 })]
    expect(pickMedianRun(runs).perf).toBe(70)
  })
})

describe('formatLedger', () => {
  it('has averages and LCP pass count', () => {
    const md = formatLedger('lbl', [
      row({ name: 'a', perf: 100, lcp: 2000 }),
      row({ name: 'b', perf: 50, lcp: 3000 }),
    ])
    expect(md).toContain('# lbl')
    expect(md).toContain('| a |')
    expect(md).toContain('Average')
    expect(md).toContain('75')
    expect(md).toContain('LCP <= 2.5 s: 1/2')
  })
})

describe('budget', () => {
  it('marks pass/fail, counts and lists heaviest requests', () => {
    const md = formatLedger(
      'b',
      [
        row({ name: 'ok', transferKb: 900 }),
        row({
          name: 'big',
          transferKb: 1500,
          heavy: [{ path: '/media/x.avif', kb: 700, type: 'Image' }],
        }),
      ],
      1024
    )
    expect(md).toContain('PASS')
    expect(md).toContain('FAIL')
    expect(md).toContain('Under 1024 KB budget: 1/2')
    expect(md).toContain('/media/x.avif | 700 KB | Image')
  })
})

describe('extractMetrics heavy requests', () => {
  it('keeps the top 5 by transfer size with url path only', () => {
    const items = Array.from({ length: 7 }, (_, i) => ({
      url: `https://h.dev/p${i}?q=1`,
      transferSize: (i + 1) * 1024,
      resourceType: 'Image',
    }))
    const audit = (numericValue: number) => ({ numericValue })
    const m = extractMetrics('n', {
      categories: { performance: { score: 0.5 } },
      audits: {
        'first-contentful-paint': audit(1),
        'largest-contentful-paint': audit(1),
        'total-blocking-time': audit(1),
        'cumulative-layout-shift': audit(0),
        'network-requests': { details: { items } },
      },
    })
    expect(m.heavy).toHaveLength(5)
    expect(m.heavy[0]).toEqual({ path: '/p6?q=1', kb: 7, type: 'Image' })
  })
})

describe('formatCompare', () => {
  it('prints before > after per page', () => {
    const out = formatCompare(
      [row({ perf: 60, lcp: 4000 })],
      [row({ perf: 80, lcp: 2500 })]
    )
    expect(out).toContain('60 > 80')
    expect(out).toContain('4.00 > 2.50')
  })
})
