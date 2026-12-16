/**
 * Evaluated configurations: one setting varied at a time from the baseline.
 *
 * @module scripts/scene-index/eval-configs
 */
import type { Descriptor } from './eval-distance'
import type { TrimMode } from './eval-query'

/** `fps = null` keeps every stored (already deduplicated) frame. */
export interface EvalConfig {
  id: string
  /** Which setting this row varies from the baseline. */
  axis: 'baseline' | 'fps' | 'descriptor' | 'trim'
  fps: number | null
  desc: Descriptor
  trim: TrimMode
}

export const BASELINE = {
  fps: null,
  desc: 'cl-l2',
  trim: 'cut',
} as const satisfies Pick<EvalConfig, 'fps' | 'desc' | 'trim'>

const make = (
  axis: EvalConfig['axis'],
  o: Partial<Pick<EvalConfig, 'fps' | 'desc' | 'trim'>>
): EvalConfig => {
  const c = { ...BASELINE, ...o } as Pick<EvalConfig, 'fps' | 'desc' | 'trim'>
  return {
    id: `${c.desc}|fps=${c.fps ?? 'pass'}|trim=${c.trim}`,
    axis,
    ...c,
  }
}

const HASHES: Descriptor[] = ['phash', 'dhash', 'phash+dhash']

/** Baseline plus a single changed setting per row (deduplicated by id). */
export const buildConfigs = (): EvalConfig[] => {
  const all = [
    make('baseline', {}),
    make('fps', { fps: 1 }),
    make('fps', { fps: 3 }),
    ...(['cl-mpeg7', ...HASHES] as Descriptor[]).map((desc) =>
      make('descriptor', { desc })
    ),
    make('trim', { trim: 'off' }),
    // trim variants for the hash descriptors (trace.moe cut vs app trim vs none)
    ...HASHES.flatMap((desc) =>
      (['off', 'hashTrim'] as TrimMode[]).map((trim) =>
        make('trim', { desc, trim })
      )
    ),
  ]
  return [...new Map(all.map((c) => [c.id, c])).values()]
}
