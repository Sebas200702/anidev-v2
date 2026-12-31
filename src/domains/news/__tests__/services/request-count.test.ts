/** How many requests one story costs, each agent answering at its first try. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { composeStory } from '@news/services/composer'
import { story } from './composer-support'
import {
  authorNewsArticle,
  edit,
  env,
  reading,
  repo,
  reset,
  state,
  sure,
} from './gate-fakes'
import { castStory, episodeStory, editing, worstStory } from './request-stories'

const spent = () => [
  authorNewsArticle.mock.calls.length,
  edit.mock.calls.length,
  reading.mock.calls.length,
]
const stored = () => repo.insertDraft.mock.calls[0]?.[1]
const texts = () =>
  (stored()?.body ?? []).flatMap((block: { type: string; text: string }) =>
    block.type === 'paragraph' ? [block.text] : []
  )

beforeEach(() => {
  reset()
  editing(false)
})

describe.each(['true', 'false'])('requests with the switch at %s', (isOn) => {
  beforeEach(() => {
    env.NEWS_AUTO_PUBLISH = isOn
  })

  it('are three for an ordinary story, stored as written', async () => {
    const { headline, standfirst, body } = castStory()
    await composeStory(7)
    expect(spent()).toEqual([1, 0, 2])
    expect(stored()).toMatchObject({ title: headline, standfirst })
    expect(texts()).toEqual(body.map(({ text }) => text))
  })

  it.each([
    [7, 'no editor turns its copy around', false, [1, 3, 3]],
    [8, 'one does', true, [1, 3, 4]],
  ])('are %i for story 179 when %s', async (_, _how, canTurn, asked) => {
    episodeStory()
    editing(canTurn)
    await composeStory(7)
    expect(spent()).toEqual(asked)
  })

  it('are nine at the very most, two of them authors', async () => {
    worstStory()
    await composeStory(7)
    expect(spent()).toEqual([2, 3, 4])
  })

  it('are none for the readers when a person decides anyway', async () => {
    repo.readStory.mockResolvedValue({
      ...story(),
      type: 'obituary',
      links: [sure],
    })
    await composeStory(7)
    expect(spent()[2]).toBe(0)
    expect(state.decided).toContainEqual({ code: 'no-reading' })
  })
})
