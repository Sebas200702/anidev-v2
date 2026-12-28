/**
 * What the author is told of this kind of news, and only of this kind.
 *
 * @module domains/news/services/composer/rule
 */
import { selectSkill } from '@ai/skills/news'

export const authorRule = (events: readonly string[]): string => {
  const { writing, checklist } = selectSkill(events)
  return `${writing}\nCheck before answering: ${checklist.join(' ')}`
}
