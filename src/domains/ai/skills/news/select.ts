/**
 * @module domains/ai/skills/news/select
 */
import type { Skill } from '@ai/skills/define-skill'
import { newWorkSkill, premiereDateSkill, trailerVisualSkill } from './anime'
import { generalSkill, mangaPublishingSkill, musicSkill } from './other'
import { castStaffSkill, obituarySkill } from './people'

/** Heaviest first, as `NEWS_EVENTS`: the first match is the news. */
export const NEWS_SKILLS: readonly Skill[] = [
  obituarySkill,
  newWorkSkill,
  mangaPublishingSkill,
  premiereDateSkill,
  trailerVisualSkill,
  musicSkill,
  castStaffSkill,
  generalSkill,
]

/** @param events - Of the story, in any order */
export const selectSkill = (events: readonly string[]): Skill =>
  NEWS_SKILLS.find(({ when }) => when.some((one) => events.includes(one))) ??
  generalSkill
