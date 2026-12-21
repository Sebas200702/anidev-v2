/**
 * Findings and storage recommendation of the report, derived from results.
 *
 * @module scripts/scene-index/eval-recommend
 */
import type { DatasetSummary } from './eval-dataset'
import type { ConfigResult } from './eval-run'
import { num, pct } from './eval-report-tables'

/** 500 anime x 24 episodes x 24 min (assumption). */
export const FULL_SECONDS = 500 * 24 * 24 * 60

/** Accuracy used to rank configs: secondary-provider positives when present. */
const score = (r: ConfigResult): number =>
  r.secondary.n ? r.secondary.anime : r.positives.anime

const find = (rs: ConfigResult[], id: string) =>
  rs.find((r) => r.config.id === id)
const delta = (a: number, b: number): string =>
  `${a >= b ? '+' : ''}${((a - b) * 100).toFixed(1)} pts`

const findings = (rs: ConfigResult[]): string => {
  const base = rs.find((r) => r.config.axis === 'baseline') as ConfigResult
  const out: string[] = []
  for (const fps of [1, 3]) {
    const r = find(rs, `cl-l2|fps=${fps}|trim=cut`)
    if (r)
      out.push(
        `- Sampling ${fps} fps vs passthrough: top-1 anime ${delta(score(r), score(base))}, rows x${(r.rows / base.rows).toFixed(2)}.`
      )
  }
  const off = find(rs, 'cl-l2|fps=pass|trim=off')
  if (off)
    out.push(
      `- Query trim, Color Layout: \`cutBorders\` vs off ${delta(score(base), score(off))}.`
    )
  for (const d of ['phash+dhash', 'phash']) {
    const o = find(rs, `${d}|fps=pass|trim=off`)
    const c = find(rs, `${d}|fps=pass|trim=cut`)
    const h = find(rs, `${d}|fps=pass|trim=hashTrim`)
    if (o && c && h)
      out.push(
        `- Query trim, ${d}: off ${pct(score(o))}, cutBorders ${pct(score(c))}, computeQueryHashes ${pct(score(h))}.`
      )
  }
  out.push(
    ...rs
      .filter((r) => r.config.axis !== 'fps' && r.config.trim === 'cut')
      .map(
        (r) =>
          `- ${r.config.desc}: top-1 anime ${pct(score(r))}, 0-FP coverage ${r.zeroFp ? pct(r.zeroFp.coverage) : 'n/a'}.`
      )
  )
  return out.join('\n')
}

/** Findings plus the storage choice, with measured numbers and marked estimates. */
export const recommendation = (
  rs: ConfigResult[],
  d: DatasetSummary
): string => {
  const pool = rs.filter(
    (r) => r.config.fps === null && r.config.trim === 'cut'
  )
  const cl = pool.filter((r) => r.config.desc.startsWith('cl'))
  const hash = pool.filter((r) => !r.config.desc.startsWith('cl'))
  const bestCl = [...cl].sort((a, b) => score(b) - score(a))[0]
  const bestHash = [...hash].sort((a, b) => score(b) - score(a))[0]
  const gap = score(bestCl) - score(bestHash)
  const scanMs = (r: ConfigResult) =>
    (r.rowsPerSec * FULL_SECONDS * r.latencyMs.nsPerRow) / 1e6
  const verdictFor = (): string => {
    if (gap <= 0.03)
      return `**pHash/dHash Hamming via \`bit_count\`** (${bestHash.config.desc}): it is within ${num(gap * 100)} pts of the best Color Layout (${bestCl.config.desc}) on this sample, needs no extension and stores 8-16 B per row, the same mechanism as the S13 poster layer.`
    if (scanMs(bestCl) < 1000)
      return `**plain \`bytea\`/\`smallint[]\` scan of Color Layout** (${bestCl.config.desc}): it beats the best hash (${bestHash.config.desc}) by ${num(gap * 100)} pts and the extrapolated scan stays under 1 s.`
    return `**\`pgvector\` (\`vector(33)\` or \`halfvec(33)\`, HNSW L2)** for Color Layout (${bestCl.config.desc}): it beats the best hash (${bestHash.config.desc}) by ${num(gap * 100)} pts and the extrapolated brute-force scan (${num(scanMs(bestCl), 0)} ms) is too slow without an index.`
  }
  const verdict = verdictFor()
  return `## Findings

${findings(rs)}
- Sample: ${d.positivesInPass + d.positivesSecondary} positives, ${d.negatives} negatives. ${d.negatives === 0 ? '**No negatives: false-positive rates are not measured.**' : ''}

## Recommendation for the Postgres storage choice

Options: (1) plain \`bytea\`/\`smallint[]\` scan: Postgres has no native L2 on them, so
it needs a SQL/C function; (2) \`pgvector\` extension: native L2 and HNSW, a new
extension on the VPS (S13 forbade new infrastructure, S18 decides it after the pilot);
(3) pHash Hamming through \`bit_count(a # b)\` on 8-byte hashes: native, no extension.

Measured: best Color Layout ${bestCl.config.desc} ${pct(score(bestCl))} vs best hash
${bestHash.config.desc} ${pct(score(bestHash))} top-1 anime
(${rs.some((r) => r.secondary.n) ? 'secondary-provider positives' : 'all positives'}); extrapolated full
scan (ESTIMATE, JS single thread): ${num(scanMs(bestCl), 0)} ms for Color Layout,
${num(scanMs(bestHash), 0)} ms for ${bestHash.config.desc}.

Recommendation on these numbers: ${verdict}

This is an estimate from a ${d.indexedMinutes.toFixed(0)}-minute sample, not a Postgres benchmark: before
committing to a schema, measure the chosen option on a table of the extrapolated size.
`
}
