/**
 * The language chosen for one kind of thing, or the preferred one.
 *
 * @module domains/player/services/language-setting/service
 * @remarks
 * "Another language only for" (`site.language.manga|lyrics`) wins over
 * "Preferred language" (`player.language.preferred`). Settings live in the
 * browser, so only client code reads them.
 */
import {
  DEFAULT_PREFERRED_LANGUAGE,
  LANGUAGE_TAGS,
} from '@settings/utils/languages'
import { readSetting } from '@settings/utils/settings-store'

const known = (value: unknown): string | undefined =>
  typeof value === 'string' && LANGUAGE_TAGS.includes(value) ? value : undefined

/** Own language of a kind, else the preferred one, else the default. */
const languageFor = (path: string): string =>
  known(readSetting(path)) ??
  known(readSetting('player.language.preferred')) ??
  DEFAULT_PREFERRED_LANGUAGE

/** Language manga chapters open in when the title has no choice of its own. */
export const mangaLanguageSetting = (): string =>
  languageFor('site.language.manga')

/** Lyric layers shown until the viewer toggles any: original + translation. */
export const lyricsLayerTags = (): string[] => {
  const base = languageFor('site.language.lyrics').split('-')[0] ?? ''
  return base === 'ja' ? ['original'] : ['original', base]
}
