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
import { clientText } from '@shared/i18n/translate/client'
import { languageKey } from '@player/engines/episode/languages'
import { REASON_DUB_NO_SUBTITLES, REASON_OTHER_CUT } from './constants'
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
  const isOff = (option: (typeof languages)[number]) =>
    input.offKeys?.includes(languageKey(option)) ?? false
  const canPick = (option: (typeof languages)[number]) =>
    isOff(option)
      ? { isEnabled: false, reason: clientText(REASON_OTHER_CUT) }
      : { isEnabled: true }
  const original = (from: typeof languages) =>
    pickMode(from, selectedKey, 'sub') ?? pickMode(from, selectedKey, 'hardsub')
  const originalKey = original(languages.filter((option) => !isOff(option)))
  const audios: MatrixEntry[] = [
    {
      id: 'original',
      label: originalLabel,
      isChecked: !isDub,
      isEnabled: originalKey !== undefined,
      reason:
        !originalKey && original(languages)
          ? clientText(REASON_OTHER_CUT)
          : undefined,
      key: isDub ? originalKey : undefined,
    },
    ...ofKind(languages, 'dub').map((option) => ({
      id: languageKey(option),
      label: option.label,
      isChecked: languageKey(option) === selectedKey,
      ...canPick(option),
      key: languageKey(option),
    })),
  ]
  if (isDub)
    return {
      audios,
      subtitles: [
        {
          id: 'off',
          label: clientText(OFF_LABEL),
          isChecked: true,
          isEnabled: false,
          reason: clientText(REASON_DUB_NO_SUBTITLES),
          isOff: true,
        },
      ],
    }
  const soft = ofKind(languages, 'sub')
  const softLanguages = new Set(
    soft.filter((option) => !isOff(option)).map(({ language }) => language)
  )
  const builtIn = ofKind(languages, 'hardsub').filter(
    (option) =>
      !softLanguages.has(option.language) || languageKey(option) === selectedKey
  )
  const entry = (option: (typeof languages)[number], suffix = '') => ({
    id: languageKey(option),
    label: `${option.label}${suffix}`,
    isChecked: languageKey(option) === selectedKey && !isSubtitleOff,
    ...canPick(option),
    key: languageKey(option),
  })
  return {
    audios,
    subtitles: [
      {
        id: 'off',
        label: clientText(OFF_LABEL),
        isChecked: isSubtitleOff,
        isEnabled: selected?.kind === 'sub',
        reason:
          selected?.kind === 'sub'
            ? undefined
            : clientText('These subtitles are built into the video'),
        isOff: true,
      },
      ...soft.map((option) => entry(option)),
      ...builtIn.map((option) => entry(option, clientText(BUILT_IN))),
    ],
  }
}
