import './gate-mocks'
import { beforeEach, describe, expect, it, type vi } from 'vitest'
import { composeStory, recomposeStory } from '@news/services/composer'
import { draftRow, story } from '@news/__tests__/services/composer-support'
import {
  changed,
  env,
  evidence,
  images,
  readSourcePages,
  reading,
  repo,
  reset,
  state,
  sure,
} from './gate-fakes'

beforeEach(reset)

describe('the gate of a new draft', () => {
  it('spends nothing once the daily limit is used', async () => {
    repo.publishedToday.mockResolvedValue(10)

    expect(await composeStory(7)).toMatchObject({ reason: 'waiting' })
    expect(readSourcePages).not.toHaveBeenCalled()
    expect(reading).not.toHaveBeenCalled()
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it('publishes a clean article of one outlet and clears its public pages', async () => {
    state.isAlone = true
    const result = await composeStory(7)

    expect(result).toMatchObject({ status: 'stored', isPublished: true })
    expect(changed).toHaveBeenCalledWith(expect.objectContaining({ id: 3 }))
    expect(repo.insertDraft.mock.calls[0][1].body).toContainEqual({
      type: 'artwork',
      place: 'opening',
      mediaId: 8,
    })
    expect(images).toHaveBeenCalledWith(sure)
  })

  it.each([undefined, 'TRUE', '1', 'yes'])(
    'waits for a person with the switch at %s',
    async (value) => {
      env.NEWS_AUTO_PUBLISH = value
      await composeStory(7)

      // The page is read either way: one request reads and writes.
      expect(state.decided.map(({ code }) => code)).toEqual([
        'auto-off',
        'checked',
      ])
      expect(changed).not.toHaveBeenCalled()
    }
  )

  it('never publishes a rewrite an editor asked for', async () => {
    env.NEWS_AUTO_PUBLISH = 'true'
    repo.readStory.mockResolvedValue({
      ...story(draftRow()),
      type: 'announcement',
      shown: 'f',
      links: [sure],
    })
    repo.replaceDraft.mockImplementation(async (...args) => {
      state.decided = args[4](evidence)
      return { id: 3, slug: 'a', isPublished: false }
    })

    await recomposeStory(7)

    expect(args(repo.replaceDraft)[5]).toMatchObject({ canPublish: false })
    expect(changed).not.toHaveBeenCalled()
  })
})

const args = (mock: ReturnType<typeof vi.fn>) => mock.mock.calls[0]
