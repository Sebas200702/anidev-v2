/**
 * Right side of the episode meta line: what the settings aside has chosen.
 *
 * @module domains/player/utils/episode-bar/summary
 */

export interface EpisodeSummaryInput {
  /** The playing language option (`sub` / `hardsub` audio is the original). */
  option?: { kind: string; language: string }
  isSubtitleOff: boolean
  quality: 'auto' | number
  rate: number
}

const code = (language: string) =>
  (language.split('-')[0] ?? language).toUpperCase()

const subtitleLabel = (
  option: EpisodeSummaryInput['option'],
  isSubtitleOff: boolean
): string =>
  isSubtitleOff || !option ? 'Sub off' : `Sub ${code(option.language)}`

/**
 * `Audio JA / Sub ES / 1080p / 1×`; a dub has no subtitles part.
 *
 * @example
 * buildEpisodeSummary({ option: { kind: 'dub', language: 'es' }, isSubtitleOff: false, quality: 'auto', rate: 1 })
 * // 'Audio ES / Auto / 1×'
 */
export const buildEpisodeSummary = ({
  option,
  isSubtitleOff,
  quality,
  rate,
}: EpisodeSummaryInput): string => {
  const isDub = option?.kind === 'dub'
  const audio = `Audio ${isDub && option ? code(option.language) : 'JA'}`
  const subtitles = isDub ? undefined : subtitleLabel(option, isSubtitleOff)
  return [
    audio,
    subtitles,
    quality === 'auto' ? 'Auto' : `${quality}p`,
    `${rate}×`,
  ]
    .filter(Boolean)
    .join(' / ')
}
