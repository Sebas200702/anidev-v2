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
import { denying } from './reader-fake'
import { castStory, editing, episodeStory, FILL } from './request-stories'
import { rewrittenStory, worstStory } from './request-worst'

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
    ['no editor turns its copy around', false],
    ['one does', true],
  ])('are four for story 179 when %s', async (_, canTurn) => {
    episodeStory()
    editing(canTurn)
    await composeStory(7)
    expect(spent()).toEqual([1, 1, 2])
  })

  it('are six when two authors are poor and a copy stays', async () => {
    worstStory()
    await composeStory(7)
    expect(spent()).toEqual([2, 2, 2])
  })

  it('are five when a second author wrote what the readers reject', async () => {
    rewrittenStory()
    await composeStory(7)
    expect(spent()).toEqual([2, 1, 2])
  })

  it('are seven at the very most: one edit, one repair, all read', async () => {
    // Of so short a note a third may not go: only a repair can save it.
    episodeStory(false)
    editing(true)
    reading.mockImplementation(denying(FILL))
    await composeStory(7)
    expect(spent()).toEqual([1, 2, 4])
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
