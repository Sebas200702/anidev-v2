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
  axis: 'baseline' | 'fps' | 'descriptor' | 'trim' | 'combo'
  fps: number | null
  desc: Descriptor
  trim: TrimMode
  /** Also searched with every degraded query variant (costly: only key rows). */
  degraded: boolean
}

export const BASELINE = {
  fps: null,
  desc: 'cl-l2',
  trim: 'cut',
} as const satisfies Pick<EvalConfig, 'fps' | 'desc' | 'trim'>

/** Descriptors crossed with the sampling rates (the fps x descriptor grid). */
export const COMBO_DESCRIPTORS: Descriptor[] = ['phash+dhash', 'phash', 'cl-l2']
export const COMBO_FPS = [1, 3]

const isDegraded = (c: Pick<EvalConfig, 'fps' | 'desc' | 'trim'>): boolean =>
  c.trim === 'cut' &&
  (c.fps === null
    ? c.desc === 'cl-l2' || c.desc === 'phash+dhash'
    : COMBO_DESCRIPTORS.includes(c.desc))

const make = (
  axis: EvalConfig['axis'],
  o: Partial<Pick<EvalConfig, 'fps' | 'desc' | 'trim'>>
): EvalConfig => {
  const c = { ...BASELINE, ...o } as Pick<EvalConfig, 'fps' | 'desc' | 'trim'>
  return {
    id: `${c.desc}|fps=${c.fps ?? 'pass'}|trim=${c.trim}`,
    axis,
    ...c,
    degraded: isDegraded(c),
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
    ...COMBO_DESCRIPTORS.flatMap((desc) =>
      COMBO_FPS.map((fps) => make('combo', { desc, fps }))
    ),
  ]
  return [...new Map(all.map((c) => [c.id, c])).values()]
}
