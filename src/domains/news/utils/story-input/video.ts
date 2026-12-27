/**
 * What the headlines call the video of the news.
 *
 * @module domains/news/utils/story-input/video
 */
import type { StorySignal } from './types'

const KINDS = [
  [/\btrailers?\b|tráiler/i, 'trailer'],
  [/\bpromo(?:tional|cional)?\b|\bpvs?\b/i, 'promotional video'],
  [/\bteasers?\b/i, 'teaser'],
] as const

/** Only the word is taken: no headline goes on. */
export const videoOf = (signals: Pick<StorySignal, 'title'>[]): string =>
  signals.flatMap(
    ({ title }) => KINDS.find(([word]) => word.test(title))?.[1] ?? []
  )[0] ?? 'video'
