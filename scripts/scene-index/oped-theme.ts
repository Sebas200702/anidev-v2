/**
 * Pure theme matching of the op/ed probe (S22): is the probed part of an
 * opening/ending a theme this anime already has indexed?
 *
 * @module scripts/scene-index/oped-theme
 *
 * @remarks
 * A series can have several openings and endings. A probe (the hashes of a
 * few seconds from the middle of an AniSkip interval) matches a theme when at
 * least {@link MATCH_RATIO} of its frames lie within combined pHash+dHash
 * Hamming distance {@link THEME_RADIUS} of some frame
 * of that theme. No match is a new theme (also when the probe is empty or the
 * registry has no theme of that type yet).
 */
import type { SegmentType } from './segment-skip'

/**
 * Combined pHash+dHash Hamming radius of a probe match. The T22 radius (4) is
 * for frames of one encode, but a probe is sampled at another phase of the
 * 3 fps grid than the indexed theme, so the same fast-cut theme drifts apart
 * (AoT eps 2/5, OP probe vs the registered OP1: 22 % of the frames within 4,
 * 47 % within 12, 61 % within 20) while different content stays far away
 * (other themes of the series: 0 % within 20; OP1 vs OP2 0 % within 16).
 */
export const THEME_RADIUS = 20

/**
 * Share of probe frames that must lie within {@link THEME_RADIUS}. Measured
 * unrelated content scores 0, a same-theme probe 0.5-0.9, so 0.4 separates
 * them with margin (a strict majority would miss fast-cut openings).
 */
export const MATCH_RATIO = 0.4

export interface FrameHash {
  phash: bigint
  dhash: bigint
}

export interface Theme {
  /** `op1`, `op2`, `ed1`... in order of discovery. */
  id: string
  type: SegmentType
  frames: FrameHash[]
  /** Episode that first indexed the theme. */
  firstEpisode: number
}

const popcount = (v: bigint): number => {
  let n = 0
  for (let x = v; x > 0n; x >>= 32n) {
    let w = Number(x & 0xffffffffn)
    while (w) {
      w &= w - 1
      n++
    }
  }
  return n
}

export const hashDistance = (a: FrameHash, b: FrameHash): number =>
  popcount(a.phash ^ b.phash) + popcount(a.dhash ^ b.dhash)

/** Fraction of `probe` within `radius` of some frame of `theme`. */
export const matchRatio = (
  probe: readonly FrameHash[],
  theme: Theme,
  radius = THEME_RADIUS
): number =>
  probe.length === 0
    ? 0
    : probe.filter((p) =>
        theme.frames.some((f) => hashDistance(p, f) <= radius)
      ).length / probe.length

export type ThemeDecision =
  | { kind: 'known'; theme: string; ratio: number }
  | { kind: 'new' }

/** Best theme of `type` matching at least {@link MATCH_RATIO} of the probe, else `new`. */
export const decideTheme = (
  probe: readonly FrameHash[],
  themes: readonly Theme[],
  type: SegmentType,
  radius = THEME_RADIUS
): ThemeDecision => {
  let best: ThemeDecision = { kind: 'new' }
  let bestRatio = 0
  for (const t of themes) {
    if (t.type !== type) continue
    const ratio = matchRatio(probe, t, radius)
    if (ratio >= MATCH_RATIO && ratio > bestRatio) {
      best = { kind: 'known', theme: t.id, ratio }
      bestRatio = ratio
    }
  }
  return best
}

/** `op3`: next id of `type` in discovery order. */
export const nextThemeId = (
  themes: readonly Theme[],
  type: SegmentType
): string => `${type}${themes.filter((t) => t.type === type).length + 1}`
