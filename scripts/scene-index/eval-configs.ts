/**
 * Evaluated configurations: one setting varied at a time from the baseline.
 *
 * @module scripts/scene-index/eval-configs
 */
import type { Descriptor } from './eval-distance'
import type { FilterMode } from './eval-filter'
import type { TrimMode } from './eval-query'

/** `fps = null` keeps every stored (already deduplicated) frame. */
export interface EvalConfig {
  id: string
  /** Which setting this row varies from the baseline. */
  axis: 'baseline' | 'fps' | 'descriptor' | 'trim' | 'combo' | 'filter'
  fps: number | null
  desc: Descriptor
  trim: TrimMode
  /**
   * `index`: drop flat and cross-anime shared frames before searching;
   * `full`: also reject low-information queries (S20a).
   */
  filter: FilterMode
  /** Also searched with every degraded query variant (costly: only key rows). */
  degraded: boolean
}

/**
 * Query trim of the recommended hash pipeline (S20b): `computeQueryHashes`
 * (original + trimmed variant). Plain `off` collapses on letterboxed queries
 * (measured 75 % vs 95 %); trace.moe's `cut` stays as the parity option.
 */
export const DEFAULT_TRIM = 'hashTrim' as const satisfies TrimMode

/** The trace.moe-parity baseline of the grid (trim `cut` on purpose). */
export const BASELINE = {
  fps: null,
  desc: 'cl-l2',
  trim: 'cut',
  filter: 'off',
} as const satisfies Pick<EvalConfig, 'fps' | 'desc' | 'trim' | 'filter'>

type Setting = Pick<EvalConfig, 'fps' | 'desc' | 'trim' | 'filter'>

/** Descriptors crossed with the sampling rates (the fps x descriptor grid). */
export const COMBO_DESCRIPTORS: Descriptor[] = ['phash+dhash', 'phash', 'cl-l2']
export const COMBO_FPS = [1, 3]

const isDegraded = (c: Setting): boolean =>
  c.filter !== 'off' ||
  (c.trim === 'off' &&
    c.fps === null &&
    (c.desc === 'cl-l2' || c.desc === 'phash+dhash')) ||
  (c.trim === DEFAULT_TRIM && c.fps === null && c.desc === 'phash+dhash') ||
  (c.trim === 'cut' &&
    (c.fps === null
      ? c.desc === 'cl-l2' || c.desc === 'phash+dhash'
      : COMBO_DESCRIPTORS.includes(c.desc)))

const make = (axis: EvalConfig['axis'], o: Partial<Setting>): EvalConfig => {
  const c = { ...BASELINE, ...o } as Setting
  return {
    id: `${c.desc}|fps=${c.fps ?? 'pass'}|trim=${c.trim}${c.filter === 'off' ? '' : `|filter=${c.filter}`}`,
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
    // S20a: frame filter before/after (default hash pipeline; Color Layout with cut)
    ...(['index', 'full'] as FilterMode[]).flatMap((filter) => [
      make('filter', { desc: 'phash+dhash', trim: DEFAULT_TRIM, filter }),
      make('filter', { desc: 'cl-l2', filter }),
    ]),
    ...COMBO_FPS.flatMap((fps) =>
      (['off', 'index', 'full'] as FilterMode[]).map((filter) =>
        make('filter', {
          desc: 'phash+dhash',
          fps,
          trim: DEFAULT_TRIM,
          filter,
        })
      )
    ),
  ]
  return [...new Map(all.map((c) => [c.id, c])).values()]
}
