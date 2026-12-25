/**
 * @module domains/player/__tests__/services/ask-choice
 */
import { askChoice } from '@player/services/ask-choice'
import { confirmAction } from '@components/confirm'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))
beforeEach(() => vi.clearAllMocks())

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
      alternatives: [{ id: 'keep', label: 'Keep queue' }],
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

describe('a question with more ways', () => {
  it('lists every other choice on the confirmation', async () => {
    vi.mocked(confirmAction).mockResolvedValue('later')
    await expect(askChoice(request)).resolves.toBe('later')
    expect(confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        confirmLabel: 'Replace queue',
        alternatives: [
          { id: 'keep', label: 'Keep queue' },
          { id: 'later', label: 'Later' },
        ],
      })
    )
  })

  it('asks nothing without choices', async () => {
    await expect(askChoice({ title: 't', choices: [] })).resolves.toBeNull()
  })
})
