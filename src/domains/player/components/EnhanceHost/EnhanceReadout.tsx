/**
 * EnhanceReadout — live frame rate, latency, load and sizes over the video.
 *
 * @module domains/player/components/EnhanceHost/EnhanceReadout
 * @remarks
 * Presentational and hidden from assistive technology: it changes twice a
 * second. Load over 100 % means a frame takes longer than the video gives it.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { EnhanceStats } from '@player/services/enhance'

/** Props of {@link EnhanceReadout}. */
export interface EnhanceReadoutProps {
  stats: EnhanceStats
}

/** Label and value pairs, one per line. */
export function EnhanceReadout({ stats }: Readonly<EnhanceReadoutProps>) {
  const rows = [
    ['FPS', `${Math.round(stats.fps)} / ${Math.round(stats.videoFps)} video`],
    [
      clientText('Latency'),
      `${stats.latencyMs.toFixed(1)} ms · max ${stats.worstMs.toFixed(1)}`,
    ],
    [clientText('Load'), `${Math.round(stats.load)} %`],
    [clientText('Size'), `${stats.source} → ${stats.output}`],
  ]
  return (
    <div
      data-enhance-readout
      aria-hidden="true"
      className="bg-surface/90 rounded-editorial pointer-events-none px-2.5 py-2"
    >
      <dl className="font-label grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-11 tracking-[0.08em] tabular-nums">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-neutral-400 uppercase">{label}</dt>
            <dd className="text-neutral-100">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
