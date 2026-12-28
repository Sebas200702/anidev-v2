/**
 * The words of an alert, and why a draft only waits.
 *
 * @module domains/news/services/review-pages/alerts/severity
 */
import type { Doubt, DoubtCode } from '@news/utils/news-doubts'
import {
  deceasedNames,
  doubtDetail,
  doubtLabel,
} from '@news/utils/news-doubts/labels'
import type { NewsStoryType } from '@news/types'
import { isReportedDate, type Story } from '@news/utils/review-doubts'

/** Why a draft waits: nothing in it to check. */
export const NOTES = new Set<DoubtCode>(['auto-off', 'daily-limit'])

const REPORTED = 'The date matches a reported fact. A quick look is enough'

const NO_ENTRY =
  'The catalog has no entry for this story. You can publish without one'

const OBITUARY =
  'This is an obituary. Confirm the death on a source before publishing'

const labelFor = (doubt: Doubt, story: Story, type: NewsStoryType) => {
  if (doubt.code === 'no-entry' && !story.hasEntries) return NO_ENTRY
  if (doubt.code === 'type' && type === 'obituary') return OBITUARY
  if (isReportedDate(doubt, story.facts)) return REPORTED
  const names = deceasedNames(doubt)
  if (names.length === 0) return doubtLabel(doubt)
  const has = names.length > 1 ? 'have' : 'has'
  return `The sources say ${names.join(', ')} ${has} died`
}

export const wordsOf = (doubt: Doubt, story: Story, type: NewsStoryType) => ({
  label: labelFor(doubt, story, type),
  detail:
    doubt.code === 'no-entry' && !story.hasEntries
      ? undefined
      : doubtDetail(doubt),
})
