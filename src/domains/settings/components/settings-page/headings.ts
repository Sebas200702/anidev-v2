/**
 * Heading of each preferences page: its Japanese word and,
 * for a few, the pixel scene beside the title.
 *
 * @module domains/settings/components/settings-page/headings
 */
import type { PixelSceneName } from '@components/pixel-scene'

export interface SettingsHeading {
  kanji: string
  scene?: PixelSceneName
  /** Width of the scene, twice its pixel grid. */
  sceneClass?: string
}

export const SETTINGS_HEADINGS: Readonly<
  Record<string, SettingsHeading | undefined>
> = {
  profile: { kanji: '自己' },
  lists: { kanji: '一覧' },
  theme: { kanji: '配色' },
  'text-and-motion': { kanji: '文字' },
  language: { kanji: '言語' },
  home: { kanji: '玄関' },
  'cards-and-search': { kanji: '検索' },
  spoilers: { kanji: '秘密' },
  'hidden-titles': { kanji: '非表示' },
  queue: { kanji: '順番' },
  'mini-player': { kanji: '小窓' },
  controls: { kanji: '操作' },
  sound: { kanji: '音響' },
  shortcuts: {
    kanji: '近道',
    scene: 'keys',
    sceneClass: 'w-38',
  },
  saving: { kanji: '節約' },
  episodes: { kanji: '話数' },
  picture: { kanji: '画質' },
  subtitles: { kanji: '字幕' },
  lyrics: { kanji: '歌詞' },
  pages: { kanji: '頁' },
  light: { kanji: '照明' },
  security: { kanji: '安全' },
  privacy: { kanji: '私的' },
  data: { kanji: '保管', scene: 'disks', sceneClass: 'w-32' },
}
