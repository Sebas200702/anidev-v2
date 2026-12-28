/**
 * Shapes of the music quiz.
 *
 * @module domains/music/components/music-cta/types
 */

export interface QuizChoice {
  animeId: number
  title: string
  posterUrl: string
  href: string
}

export interface QuizRound {
  musicId: number
  audioUrl: string
  duration?: number
  songTitle: string
  artists: string
  coverUrl: string
  songHref: string
  /** `malId` of the anime the song opens. */
  answerId: number
  answerTitle: string
  choices: QuizChoice[]
}
