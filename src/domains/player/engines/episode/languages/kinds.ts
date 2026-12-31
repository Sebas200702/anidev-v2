/**
 * Kind helpers of the language options: identity, labels, next-kind order.
 *
 * @module domains/player/engines/episode/languages/kinds
 */
import { clientText } from '@shared/i18n/translate/client'
import type { PlaybackLanguageOption } from '@anime/types/anime-episode.d-types'

/** Stable identity of an option (`sub:es`, `hardsub:es`, `dub:es-419`). */
export const languageKey = ({
  kind,
  language,
}: Pick<PlaybackLanguageOption, 'kind' | 'language'>): string =>
  `${kind}:${language}`

/** Kinds in the order the player offers them once one runs out. */
const KIND_ORDER: readonly PlaybackLanguageOption['kind'][] = [
  'sub',
  'hardsub',
  'dub',
]

/**
 * Display label of an option; hardsub ones say the subtitles are burned in.
 */
export const optionLabel = ({
  kind,
  label,
}: Pick<PlaybackLanguageOption, 'kind' | 'label'>): string =>
  kind === 'hardsub' ? clientText('{label} · built-in', { label }) : label

/**
 * Options to offer once every source of `exhausted` failed. Fallback never
 * crosses kind by itself: the viewer is shown the next kind (sub → hardsub →
 * dub), same language first, then the remaining options in kind order.
 *
 * @param languages - Options sent by the server
 * @param exhausted - The option whose candidates all failed
 * @returns Every other option, the next available kind first
 */
export const nextKindOptions = (
  languages: readonly PlaybackLanguageOption[],
  exhausted: PlaybackLanguageOption | undefined
): PlaybackLanguageOption[] => {
  const others = languages.filter(
    (option) => !exhausted || languageKey(option) !== languageKey(exhausted)
  )
  if (!exhausted) return others
  const rank = (option: PlaybackLanguageOption): number => {
    const distance =
      (KIND_ORDER.indexOf(option.kind) -
        KIND_ORDER.indexOf(exhausted.kind) +
        KIND_ORDER.length) %
      KIND_ORDER.length
    return distance === 0 ? KIND_ORDER.length : distance
  }
  return others
    .map((option, index) => ({ option, index }))
    .toSorted(
      (a, b) =>
        rank(a.option) - rank(b.option) ||
        Number(b.option.language === exhausted.language) -
          Number(a.option.language === exhausted.language) ||
        a.index - b.index
    )
    .map(({ option }) => option)
}
