/**
 * Types of the "For you" mixes.
 *
 * @module domains/user/services/for-you/types
 */
import type { PlayStat } from '@music/repositories/music-play'
import type { TasteProfile } from '@music/repositories/for-you'
import type { MusicCard } from '@music/types'

export type MixKind =
  | 'taste'
  | 'on-repeat'
  | 'discovery'
  | 'rediscover'
  | 'anime'
  | 'popular'

/** What a mix is built around; the UI localizes the title from it. */
export interface MixSeed {
  type: 'artist' | 'genre' | 'anime'
  id: number
  name: string
}

/** A mix as computed and cached: ids only. */
export interface StoredMix {
  key: string
  kind: MixKind
  seed?: MixSeed
  trackIds: number[]
}

/** The cached, per-user set of mixes. */
export interface StoredMixSet {
  mixes: StoredMix[]
}

/** A mix before the seed name is resolved. */
export type RawMix = Omit<StoredMix, 'seed'> & {
  seed?: Omit<MixSeed, 'name'>
}

/** A mix as listed. */
export interface MixSummary {
  key: string
  kind: MixKind
  seed?: MixSeed
  trackCount: number
}

export interface MixListItem extends MixSummary {
  previewTracks: MusicCard[]
}

export interface MixDetail {
  mix: MixSummary
  tracks: MusicCard[]
}

/** Everything the mix builders read, loaded once per computation. */
export interface MixContext {
  now: Date
  stats: PlayStat[]
  /** Every track the user ever played. */
  playedAll: Set<number>
  profile: TasteProfile
}
