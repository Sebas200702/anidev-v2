/**
 * Draws the preview of the language page.
 *
 * @module domains/settings/components/settings-preview/draw-language
 * @remarks
 * The title is the one the cards show: `SettingsBoot` has already put it on
 * `<html>` as `data-title-lang`.
 */
import { clientText } from '@shared/i18n/translate/client'
import { readPrefs } from '@player/services/persistence'
import { LANGUAGES } from '@settings/utils/languages'
import { readSetting } from '@settings/utils/settings-store'
import { type Find, setText } from './helpers'

const TITLES = {
  en: 'Attack on Titan',
  ja: '進撃の巨人',
  romaji: 'Shingeki no Kyojin',
}
const SUBTITLES: Record<string, string> = {
  'es-419': 'La aventura terminó.',
  es: 'La aventura ha terminado.',
  en: 'The adventure is over.',
  ja: '冒険は終わった。',
  'pt-BR': 'A aventura acabou.',
  fr: "L'aventure est terminée.",
  de: 'Das Abenteuer ist vorbei.',
  it: "L'avventura è finita.",
  id: 'Petualangan telah berakhir.',
}

export const drawLanguage = (find: Find) => {
  const choice = (path: string, fallback: string) => {
    const value = readSetting(path)
    return typeof value === 'string' ? value : fallback
  }
  const preferred = choice('player.language.preferred', 'es-419')
  const other = choice('site.language.episodes', 'preferred')
  const spoken = other === 'preferred' ? preferred : other
  const name = LANGUAGES.find(({ tag }) => tag === spoken)?.label ?? spoken
  const isDub = choice('player.language.audio', 'sub') === 'dub'
  const shown = document.documentElement.dataset.titleLang
  setText(
    find('title'),
    TITLES[shown === 'en' || shown === 'ja' ? shown : 'romaji']
  )
  find('sub')?.toggleAttribute('hidden', isDub)
  setText(find('sub-text'), SUBTITLES[spoken] ?? SUBTITLES.en ?? '')
  setText(
    find('audio'),
    isDub
      ? clientText('Audio in {language}', { language: name })
      : clientText('Japanese audio, subtitles in {language}', {
          language: name,
        })
  )
  const { quality } = readPrefs().video
  const names = {
    auto: clientText('Auto'),
    max: clientText('Highest'),
    fixed: `${quality.height}p`,
  }
  setText(find('quality'), names[quality.mode])
}
