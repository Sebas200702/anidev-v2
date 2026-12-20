/**
 * Writes a {@link LabSummary} into the lab markup (`data-stat` / `data-hist`).
 *
 * @module domains/search/components/scene-hash-lab/lab-view
 */
import type { LabSummary } from './lab-summary'

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KiB`
const ms = (v: { p50: number; p95: number }) => `${v.p50} / ${v.p95} ms`

const setText = (root: HTMLElement, name: string, text: string) => {
  const el = root.querySelector(`[data-stat="${name}"]`)
  if (el) el.textContent = text
}

const drawHistogram = (root: HTMLElement, name: string, counts: number[]) => {
  const host = root.querySelector(`[data-hist="${name}"]`)
  if (!host) return
  const peak = Math.max(1, ...counts)
  host.replaceChildren(
    ...counts.map((count, i) => {
      const row = document.createElement('div')
      row.className = 'flex items-center gap-2 text-[11px] text-neutral-300'
      const label = document.createElement('span')
      label.className = 'w-12 shrink-0 tabular-nums'
      label.textContent =
        i === counts.length - 1 ? `${i * 2}+` : `${i * 2}-${i * 2 + 1}`
      const bar = document.createElement('div')
      bar.className = 'bg-brand-600 h-2 rounded-editorial'
      bar.style.width = `${(100 * count) / peak}%`
      const n = document.createElement('span')
      n.className = 'tabular-nums'
      n.textContent = String(count)
      row.append(label, bar, n)
      return row
    })
  )
}

/** Renders `s` into `root`. */
export const renderSummary = (root: HTMLElement, s: LabSummary) => {
  setText(
    root,
    'sampled',
    `${s.sampled} (hashed ${s.hashed}, in index window ${s.withinIndexWindow}, dropped ${s.dropped}, errors ${s.errors})`
  )
  setText(root, 'pct-p', `${s.pctPWithin}% (mean ${s.meanP} bits)`)
  setText(root, 'pct-d', `${s.pctDWithin}% (mean ${s.meanD} bits)`)
  setText(root, 'pct-combined', `${s.pctCombinedWithin}%`)
  setText(root, 'worker-hash', ms(s.workerHashMs))
  setText(root, 'worker-total', ms(s.workerTotalMs))
  setText(root, 'main-ms', ms(s.mainThreadMs))
  setText(
    root,
    'bytes-frame',
    `${s.bytesPerFrameBinary} B binary / ${s.bytesPerFrameJson} B JSON`
  )
  setText(
    root,
    'bytes-episode',
    `${kb(s.episode24minBinaryBytes)} binary / ${kb(s.episode24minJsonBytes)} JSON`
  )
  setText(root, 'tainted', s.tainted ? 'YES — canvas readback blocked' : 'no')
  drawHistogram(root, 'p', s.histP)
  drawHistogram(root, 'd', s.histD)
}

/** Writes the diagnostic lines (`data-stat` keys of `diagnosticLines`). */
export const renderDiagnostics = (
  root: HTMLElement,
  lines: Record<string, string>
) => {
  for (const [name, text] of Object.entries(lines)) setText(root, name, text)
}
