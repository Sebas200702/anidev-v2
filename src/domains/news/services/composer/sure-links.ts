/**
 * A story nobody reviews goes without the entries that are only likely: with
 * their facts, pictures and lists, as if the catalog had none.
 *
 * @module domains/news/services/composer/sure-links
 */
import type { StoryRecord } from '@news/repositories/news-draft'
import type { Doubt } from '@news/utils/news-doubts'
import { isSureLink } from '@news/utils/news-links'
import type { LinkedStory } from './link'

const hasMain = ({ links }: StoryRecord) => links.some(({ isMain }) => isMain)

/** No main entry is left: a page alone tells what it is about. */
export const hasNoEntry = (story: StoryRecord): boolean => !hasMain(story)

/** @returns The story without them, and a note of why it has no entry */
export const withSureLinks = ({
  story,
  unclear,
}: LinkedStory): { story: StoryRecord; notes: Doubt[] } => {
  const sure = { ...story, links: story.links.filter(isSureLink) }
  const main = story.links.find(({ isMain }) => isMain)
  const likely =
    main && !hasMain(sure)
      ? `${main.type} ${main.id} is only likely (${main.confidence.toFixed(2)})`
      : undefined
  const detail = unclear ?? likely
  return { story: sure, notes: detail ? [{ code: 'no-entry', detail }] : [] }
}
