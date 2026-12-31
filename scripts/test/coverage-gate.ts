/**
 * Fails the run when total coverage drops. `coverageThreshold` of `bun test`
 * applies to each file on its own, so the totals are checked here.
 *
 * @module scripts/test/coverage-gate
 */

const MINIMUM = { lines: 95, functions: 91 }

type Totals = typeof MINIMUM

const sum = (lcov: string, key: string): number =>
  [...lcov.matchAll(new RegExp(String.raw`^${key}:(\d+)`, 'gm'))].reduce(
    (total, match) => total + Number(match[1]),
    0
  )

const percent = (hit: number, found: number): number =>
  found === 0 ? 0 : (hit / found) * 100

/** Line and function percentages of a whole lcov report. */
export const coverageTotals = (lcov: string): Totals => ({
  lines: percent(sum(lcov, 'LH'), sum(lcov, 'LF')),
  functions: percent(sum(lcov, 'FNH'), sum(lcov, 'FNF')),
})

/** One message per total under its minimum. */
export const failedThresholds = (totals: Totals, minimum: Totals): string[] =>
  (['lines', 'functions'] as const)
    .filter((key) => totals[key] < minimum[key])
    .map((key) => `${key} ${totals[key].toFixed(2)}% < ${minimum[key]}%`)

if (import.meta.main) {
  const totals = coverageTotals(await Bun.file('coverage/lcov.info').text())
  const failed = failedThresholds(totals, MINIMUM)
  console.log(
    `coverage: lines ${totals.lines.toFixed(2)}%, functions ${totals.functions.toFixed(2)}%`
  )
  for (const message of failed) console.error(`below threshold: ${message}`)
  process.exit(failed.length ? 1 : 0)
}
