/**
 * Pure helpers of the song title block.
 *
 * @module domains/music/components/song-title-block/helpers
 */

const TYPE_LABELS = { OP: 'Opening', ED: 'Ending' } as const

/** `Opening · Sousou no Frieren`, `Ending`, or `Song` for unknown types. */
export const buildSongEyebrow = (
  typeCode: string,
  animeTitle?: string
): string => {
  const label = TYPE_LABELS[typeCode as keyof typeof TYPE_LABELS] ?? 'Song'
  return animeTitle ? `${label} · ${animeTitle}` : label
}
