/**
 * What may stand as the role of a claim: free text of a model, which a page
 * could fill with anything.
 *
 * @module domains/news/utils/source-claims/job-words
 */
import { wordsOf } from './words'

const JOB_WORDS = new Set(
  wordsOf(`
  director directors direction episode unit series chief assistant animation
  art sound color colour key design designer designs character characters
  music composer composition script scripts screenplay screenwriter
  scriptwriter writer writers story original creator author illustrator
  illustration producer production planning photography cinematography
  cinematographer editor editing storyboard storyboards supervisor supervision
  background backgrounds 3d 2d cg cgi prop mecha monster creature effects
  layout main sub co general executive artist artwork animator performer
  coordinator setting concept visual world costume title logo action technical
  stage audio recording theme songs lyrics lyricist arrangement manga novel of
  the and
`)
)
/** A job, never a sentence somebody passes as one. */
export const isJob = (role: string) =>
  wordsOf(role).every((word) => JOB_WORDS.has(word))
/** Whoever is played has a name, or tells the story. */
export const isPart = (role: string) =>
  /^\W*[\p{Lu}\p{Lo}\p{N}]|^narrat/u.test(role)
