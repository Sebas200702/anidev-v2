/**
 * Japanese word of each catalog section.
 *
 * @module domains/search/components/search-all-sections/constants
 */
import type { CatalogSearchAllGroup } from '@search/schemas'

export const GROUP_KANJI: Readonly<
  Record<CatalogSearchAllGroup['type'], string>
> = {
  anime: 'アニメ',
  manga: '漫画',
  music: '音楽',
  characters: 'キャラクター',
  artists: '歌手',
  staff: 'スタッフ',
  studios: '制作',
  magazines: '雑誌',
}
