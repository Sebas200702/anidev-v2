/**
 * The mode × audio × subtitle matrix (E3, E4).
 *
 * @module domains/player/engines/episode/matrix/util
 * @remarks
 * The server sends one option per reachable combination: `sub` (original
 * audio, soft track), `hardsub` (original audio, burned-in) and `dub` (dub
 * audio, no subtitles). This turns them into three axes where the entries
 * that cannot combine with the current selection are disabled with a reason.
 */
import { clientText } from '@shared/i18n/translate/client'
import { languageKey } from '@player/engines/episode/languages'
import {
  LABEL_SUBTITLES_OFF,
  MODE_ORDER,
  MODE_REASONS,
  REASON_DUB_NO_SUBTITLES,
  REASON_HARDSUB_ON,
  REASON_NEEDS_DUB,
  REASON_NEEDS_ORIGINAL,
} from './constants'
import { ofKind } from './of-kind'
import type {
  EpisodeMode,
  LanguageMatrix,
  MatrixEntry,
  MatrixInput,
} from './types'

const buildAudios = (
  { languages, selectedKey, originalLabel }: MatrixInput,
  mode: EpisodeMode
): MatrixEntry[] => {
  const isDub = mode === 'dub'
  const original: MatrixEntry = {
    id: 'original',
    label: clientText('{language} (original)', { language: originalLabel }),
    isChecked: !isDub,
    isEnabled: !isDub,
    reason: isDub ? clientText(REASON_NEEDS_ORIGINAL) : undefined,
  }
  const dubs = ofKind(languages, 'dub').map((option) => ({
    id: languageKey(option),
    label: option.label,
    isChecked: languageKey(option) === selectedKey,
    isEnabled: isDub,
    reason: isDub ? undefined : clientText(REASON_NEEDS_DUB),
    key: languageKey(option),
  }))
  return [original, ...dubs]
}

const buildSubtitles = (
  { languages, selectedKey, isSubtitleOff }: MatrixInput,
  mode: EpisodeMode
): MatrixEntry[] => {
  if (mode === 'dub')
    return [
      {
        id: 'off',
        label: clientText(LABEL_SUBTITLES_OFF),
        isChecked: true,
        isEnabled: false,
        reason: clientText(REASON_DUB_NO_SUBTITLES),
        isOff: true,
      },
    ]
  const choices = ofKind(languages, mode).map((option) => ({
    id: languageKey(option),
    label: option.label,
    isChecked: languageKey(option) === selectedKey && !isSubtitleOff,
    isEnabled: true,
    key: languageKey(option),
  }))
  if (mode === 'hardsub')
    return [
      {
        id: 'off',
        label: clientText(LABEL_SUBTITLES_OFF),
        isChecked: false,
        isEnabled: false,
        reason: clientText(REASON_HARDSUB_ON),
        isOff: true,
      },
      ...choices,
    ]
  return [
    {
      id: 'off',
      label: clientText(LABEL_SUBTITLES_OFF),
      isChecked: isSubtitleOff,
      isEnabled: true,
      isOff: true,
      key: selectedKey ?? undefined,
    },
    ...choices,
  ]
}

/**
 * Builds the three axes for the current selection.
 *
 * @param input - Server options, the selected key and the subtitle toggle
 * @returns Mode tabs, audio list and subtitle list; impossible entries carry
 * `isEnabled: false` and a plain-language `reason`
 */
export const buildLanguageMatrix = (input: MatrixInput): LanguageMatrix => {
  const { languages, selectedKey } = input
  const mode =
    languages.find((option) => languageKey(option) === selectedKey)?.kind ??
    'sub'
  const modes = MODE_ORDER.map((kind) => {
    const isEnabled = ofKind(languages, kind).length > 0
    return {
      mode: kind,
      isChecked: kind === mode,
      isEnabled,
      reason: isEnabled ? undefined : clientText(MODE_REASONS[kind]),
    }
  })
  return {
    modes,
    note: modes.find(({ isEnabled }) => !isEnabled)?.reason,
    audios: buildAudios(input, mode),
    subtitles: buildSubtitles(input, mode),
  }
}
