/**
 * @module domains/player/__tests__/services/ask-choice
 */
import {
  answerChoice,
  askChoice,
  getPendingChoice,
} from '@player/services/ask-choice'
import { confirmAction } from '@components/confirm'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))

const request = {
  title: 'Replace your queue?',
  choices: [
    { id: 'replace', label: 'Replace queue' },
    { id: 'keep', label: 'Keep queue' },
    { id: 'later', label: 'Later' },
  ],
}

const two = { ...request, choices: request.choices.slice(0, 2) }

describe('a question with two ways', () => {
  it('runs on the confirmation, the main choice confirming', async () => {
    vi.mocked(confirmAction).mockResolvedValue('confirm')
    const anchor = {} as HTMLElement
    await expect(
      askChoice({ ...two, description: 'Why.', anchor })
    ).resolves.toBe('replace')
    expect(confirmAction).toHaveBeenCalledWith({
      anchor,
      title: 'Replace your queue?',
      body: 'Why.',
      confirmLabel: 'Replace queue',
      alternative: { id: 'keep', label: 'Keep queue' },
      tone: 'default',
    })
  })

  it('answers with the middle id, or null when cancelled', async () => {
    vi.mocked(confirmAction).mockResolvedValueOnce('keep')
    await expect(askChoice(two)).resolves.toBe('keep')
    vi.mocked(confirmAction).mockResolvedValueOnce(null)
    await expect(askChoice(two)).resolves.toBeNull()
  })
})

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
