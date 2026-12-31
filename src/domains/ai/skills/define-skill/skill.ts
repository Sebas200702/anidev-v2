/**
 * @module domains/ai/skills/define-skill/skill
 */
import type { Skill } from './types'

export const defineSkill = (skill: Skill): Skill => Object.freeze(skill)
