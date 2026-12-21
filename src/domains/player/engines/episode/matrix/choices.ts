/**
 * The two language choices of the settings aside: audio and subtitles.
 *
 * @module domains/player/engines/episode/matrix/choices
 * @remarks
 * The viewer picks only the audio (the original or a dub) and the subtitle
 * language; which source plays follows from that. Subtitles are bound to
 * the source: soft tracks come first, built-in ones (hardsub) only for
 * languages without a soft copy, and a dub has none. Every audio is
 * pickable — choosing a dub switches to it, choosing the original goes back
 * keeping the subtitle language when it can.
 */
import { languageKey } from '@player/engines/episode/languages'
import { REASON_DUB_NO_SUBTITLES } from './constants'
import { ofKind } from './of-kind'
import { pickMode } from './pick-mode'
import type { MatrixEntry, MatrixInput } from './types'

export interface LanguageChoices {
  audios: MatrixEntry[]
  subtitles: MatrixEntry[]
}

const OFF_LABEL = 'Off'
const BUILT_IN = ' · built into the video'

export const buildLanguageChoices = (input: MatrixInput): LanguageChoices => {
  const { languages, selectedKey, isSubtitleOff, originalLabel } = input
  const selected = languages.find(
    (option) => languageKey(option) === selectedKey
  )
  const isDub = selected?.kind === 'dub'
  const originalKey =
    pickMode(languages, selectedKey, 'sub') ??
    pickMode(languages, selectedKey, 'hardsub')
  const audios: MatrixEntry[] = [
    {
      id: 'original',
      label: originalLabel,
      isChecked: !isDub,
      isEnabled: originalKey !== undefined,
      key: isDub ? originalKey : undefined,
    },
    ...ofKind(languages, 'dub').map((option) => ({
      id: languageKey(option),
      label: option.label,
      isChecked: languageKey(option) === selectedKey,
      isEnabled: true,
      key: languageKey(option),
    })),
  ]
  if (isDub)
    return {
      audios,
      subtitles: [
        {
          id: 'off',
          label: OFF_LABEL,
          isChecked: true,
          isEnabled: false,
          reason: REASON_DUB_NO_SUBTITLES,
          isOff: true,
        },
      ],
    }
  const soft = ofKind(languages, 'sub')
  const softLanguages = new Set(soft.map(({ language }) => language))
  const builtIn = ofKind(languages, 'hardsub').filter(
    (option) =>
      !softLanguages.has(option.language) || languageKey(option) === selectedKey
  )
  const entry = (option: (typeof languages)[number], suffix = '') => ({
    id: languageKey(option),
    label: `${option.label}${suffix}`,
    isChecked: languageKey(option) === selectedKey && !isSubtitleOff,
    isEnabled: true,
    key: languageKey(option),
  })
  return {
    audios,
    subtitles: [
      {
        id: 'off',
        label: OFF_LABEL,
        isChecked: isSubtitleOff,
        isEnabled: selected?.kind === 'sub',
        reason:
          selected?.kind === 'sub'
            ? undefined
            : 'These subtitles are built into the video',
        isOff: true,
      },
      ...soft.map((option) => entry(option)),
      ...builtIn.map((option) => entry(option, BUILT_IN)),
    ],
  }
}
