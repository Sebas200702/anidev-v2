import { describe, expect, it } from 'vitest'
import { NEWS_SKILLS, selectSkill } from '@ai/skills'
import { tokensOf } from '@lib/ai/executors/tokens'

const TOOLS = [
  'find_subject',
  'work_dossier',
  'person_dossier',
  'check_facts',
  'search_catalog',
]

describe('news skills', () => {
  it('picks one by the heaviest event of the story', () => {
    const name = (events: string[]) => selectSkill(events).name
    expect(name(['cast', 'death'])).toBe('obituary')
    expect(name(['trailer', 'cast', 'premiere'])).toBe('premiere-date')
    expect(name(['cast', 'new-season'])).toBe('new-work')
    expect(name(['trailer', 'music'])).toBe('trailer-visual')
    expect(name(['staff', 'cast'])).toBe('cast-staff')
    expect(name(['music'])).toBe('music')
    expect(name(['license'])).toBe('manga-publishing')
    expect(name(['business'])).toBe('general')
    expect(name([])).toBe('general')
  })

  it.each(NEWS_SKILLS)('$name is short and names real tools', (skill) => {
    expect(skill.tools.every((tool) => TOOLS.includes(tool))).toBe(true)
    const text = [skill.research, skill.writing, ...skill.checklist].join('\n')
    expect(tokensOf(text)).toBeLessThanOrEqual(230)
    expect(skill.research).not.toBe('')
    expect(skill.checklist.length).toBeGreaterThan(0)
  })
})
