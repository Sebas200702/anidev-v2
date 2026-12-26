/**
 * Heading of each preferences page: its pixel emblem, its Japanese word and,
 * for a few, the pixel scene beside the title.
 *
 * @module domains/settings/components/settings-page/headings
 */
import type { PixelEmblemName } from '@components/pixel-emblem'
import type { PixelSceneName } from '@components/pixel-scene'

export interface SettingsHeading {
  kanji: string
  emblem: PixelEmblemName
  scene?: PixelSceneName
  /** Width of the scene, twice its pixel grid. */
  sceneClass?: string
}

export const SETTINGS_HEADINGS: Readonly<
  Record<string, SettingsHeading | undefined>
> = {
  profile: { kanji: '自己', emblem: 'person' },
  lists: { kanji: '一覧', emblem: 'list' },
  theme: { kanji: '配色', emblem: 'star' },
  'text-and-motion': { kanji: '文字', emblem: 'document' },
  language: { kanji: '言語', emblem: 'bookmark' },
  home: { kanji: '玄関', emblem: 'tv' },
  'cards-and-search': { kanji: '検索', emblem: 'magnifier' },
  spoilers: { kanji: '秘密', emblem: 'lock' },
  'hidden-titles': { kanji: '非表示', emblem: 'image' },
  queue: { kanji: '順番', emblem: 'list' },
  'mini-player': { kanji: '小窓', emblem: 'tv' },
  controls: { kanji: '操作', emblem: 'gear' },
  sound: { kanji: '音響', emblem: 'cassette' },
  shortcuts: {
    kanji: '近道',
    emblem: 'link',
    scene: 'keys',
    sceneClass: 'w-38',
  },
  saving: { kanji: '節約', emblem: 'bars' },
  episodes: { kanji: '話数', emblem: 'list' },
  picture: { kanji: '画質', emblem: 'image' },
  subtitles: { kanji: '字幕', emblem: 'document' },
  lyrics: { kanji: '歌詞', emblem: 'lyrics' },
  pages: { kanji: '頁', emblem: 'book' },
  light: { kanji: '照明', emblem: 'screen' },
  security: { kanji: '安全', emblem: 'shield' },
  privacy: { kanji: '私的', emblem: 'key' },
  data: { kanji: '保管', emblem: 'clock', scene: 'disks', sceneClass: 'w-32' },
}
