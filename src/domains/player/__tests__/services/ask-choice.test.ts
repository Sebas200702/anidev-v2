/**
 * @module domains/player/__tests__/services/ask-choice
 */
import {
  answerChoice,
  askChoice,
  getPendingChoice,
} from '@player/services/ask-choice'
import { afterEach, describe, expect, it } from 'vitest'

const request = {
  title: 'Replace your queue?',
  choices: [
    { id: 'replace', label: 'Replace queue' },
    { id: 'keep', label: 'Keep queue' },
  ],
}

describe('askChoice', () => {
  afterEach(() => answerChoice(null))

  it('waits for the viewer and resolves with the chosen id', async () => {
    const answer = askChoice(request)
    expect(getPendingChoice()?.title).toBe('Replace your queue?')
    answerChoice('keep')
    await expect(answer).resolves.toBe('keep')
    expect(getPendingChoice()).toBeUndefined()
  })

  it('resolves null when it is dismissed', async () => {
    const answer = askChoice(request)
    answerChoice(null)
    await expect(answer).resolves.toBeNull()
  })

  it('dismisses the question it replaces', async () => {
    const first = askChoice(request)
    const second = askChoice({ ...request, title: 'Other' })
    await expect(first).resolves.toBeNull()
    expect(getPendingChoice()?.title).toBe('Other')
    answerChoice('replace')
    await expect(second).resolves.toBe('replace')
  })

  it('ignores an id that is not a choice', async () => {
    const answer = askChoice(request)
    answerChoice('nope')
    expect(getPendingChoice()).toBeDefined()
    answerChoice(null)
    await expect(answer).resolves.toBeNull()
  })
})
