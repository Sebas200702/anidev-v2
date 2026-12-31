/**
 * What somebody who died was, as the headlines of the story tell it. Pure.
 *
 * @module domains/news/utils/story-input/dead-role
 */
import type { ReportedFacts, StoryMaterial } from './types'

/** Lower case words only: a headline capitalizes names and jobs alike. */
const JOB = new RegExp(
  [
    String.raw`\b((?:(?:horror|manga|anime|voice|film|music|character|sound|`,
    String.raw`art|game) )*(?:creator|artist|director|author|actor|actress|`,
    String.raw`composer|producer|animator|writer|designer|illustrator|`,
    String.raw`singer)) (.+?) (?:dies|has died|passes away|passed away)\b`,
  ].join(''),
  'i'
)

/** `Horror Manga Creator X Dies`: what X was. */
export const deadRoleOf = (
  signals: StoryMaterial['signals'],
  { events, work }: ReportedFacts
): string | null => {
  if (events[0] !== 'death' || !work) return null
  const found = signals
    .map(({ title }) => JOB.exec(title))
    .find((match) => match?.[2] === work)
  return found?.[1].toLowerCase() ?? null
}
