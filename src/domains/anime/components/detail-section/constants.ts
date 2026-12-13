/**
 * Constants of the detail-page section wrapper.
 *
 * @module domains/anime/components/detail-section/constants
 */
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'

/** Japanese name drawn as a faint backdrop behind each section heading. */
export const DETAIL_SECTION_JAPANESE: Readonly<
  Record<AnimeDetailTab | 'trailer', string>
> = {
  overview: 'あらすじ',
  characters: 'キャラクター',
  staff: 'スタッフ',
  music: '音楽',
  media: 'メディア',
  related: '関連作品',
  trailer: '予告編',
}
