/**
 * Constants of the detail-page section wrapper.
 *
 * @module domains/anime/components/detail-section/constants
 */
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'

/** Section ids: every tab, plus the Overview-only `trailer` section. */
export type DetailSectionKey =
  | AnimeDetailTab
  | 'trailer'
  | 'adaptation'
  | 'information'
  | 'genres'
  | 'themes'
  | 'demographics'

/** Japanese name drawn as a faint backdrop behind each section heading. */
export const DETAIL_SECTION_JAPANESE: Readonly<
  Record<DetailSectionKey, string>
> = {
  adaptation: 'アニメ化',
  overview: 'あらすじ',
  timeline: '視聴順',
  trailer: '予告編',
  information: '情報',
  genres: 'ジャンル',
  themes: 'テーマ',
  demographics: '対象層',
  episodes: 'エピソード',
  characters: 'キャラクター',
  staff: 'スタッフ',
  music: '音楽',
  media: 'メディア',
  related: '関連作品',
}
