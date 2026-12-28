import { describe, expect, it } from 'vitest'
import { planSteps, type StoryState } from '@news/utils/newsroom'

const state: StoryState = {
  isThin: false,
  hasDossier: true,
  isInCatalog: true,
  marked: 0,
  isSpent: false,
  open: 0,
}
const ran = (over: Partial<StoryState>) =>
  Object.entries(planSteps({ ...state, ...over }))
    .filter(([, step]) => step.isRun)
    .map(([agent]) => agent)

/** Whoever measures it turns it on. */
const on = { isResearcherOn: true }

describe('planSteps', () => {
  it('needs the author alone for a draft a person reviews anyway', () => {
    expect(ran({})).toEqual(['author'])
  })

  it('runs nothing for a story too thin for an article', () => {
    expect(ran({ isThin: true })).toEqual([])
  })

  it.each([
    [{ hasDossier: false }, 'researcher', false, 'off'],
    [{ ...on, hasDossier: false }, 'researcher', true, 'background-missing'],
    [{ ...on, hasDossier: true }, 'researcher', false, 'dossier-enough'],
    [{ isSpent: true }, 'author', false, 'budget'],
    [
      { ...on, hasDossier: false, isInCatalog: false },
      'researcher',
      false,
      'not-in-catalog',
    ],
    [{ marked: 2 }, 'editor', true, 'marked'],
    [{ marked: 0 }, 'editor', false, 'nothing-marked'],
    [{ marked: 2, isSpent: true }, 'editor', false, 'budget'],
    [{}, 'checker', false, 'nothing-open'],
    [{ open: 2 }, 'checker', true, 'open-sentences'],
    [{ open: 2, isSpent: true }, 'checker', false, 'budget'],
  ] as const)('%o: %s', (over, agent, isRun, why) => {
    expect(planSteps({ ...state, ...over })[agent]).toEqual({ isRun, why })
  })
})
