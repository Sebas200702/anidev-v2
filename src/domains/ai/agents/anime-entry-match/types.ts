/**
 * @module domains/ai/agents/anime-entry-match/types
 */
import type { AiImage } from '@lib/ai'

/** One catalog entry offered to the model, as plain data. */
export interface EntryCandidate {
  /** Letter the prompt uses ("A", "B", ...). */
  label: string
  malId: number
  title: string | null
  titleEnglish: string | null
  type: string | null
  year: number | null
  season: string | null
  episodes: number | null
  characters: string[]
  image: AiImage | null
}
