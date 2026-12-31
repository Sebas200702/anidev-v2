/**
 * The names a draft may repeat from its sources as long as they are.
 *
 * @module domains/news/services/composer/names
 */
import type { StoryInput } from '@news/utils/story-input'

export const namesOf = ({ work, subject, eventName, claims }: StoryInput) =>
  [
    work,
    subject,
    eventName,
    ...claims.flatMap((claim) => {
      if (claim.kind === 'song') return [claim.song.song, claim.song.artist]
      return 'text' in claim ? claim.text.split(': ') : []
    }),
  ].filter((name): name is string => !!name)
