/** A text nobody could read is read later as it is, whatever else it waits for. */
import '@news/__tests__/services/gate-mocks'
import {
  prepareRecheck,
  row,
  dueDrafts,
  settleDue,
  spent,
} from '@news/__tests__/services/recheck-support'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  answers,
  authorNewsArticle,
  edit,
  env,
  reading,
  state,
} from '@news/__tests__/services/gate-fakes'
import { recheckDue } from '@news/services/composer'

beforeEach(prepareRecheck)
const codes = () => state.decided.map(({ code }) => code)
const held = (...doubts: object[]) =>
  dueDrafts.mockResolvedValue([{ ...row, doubts }])

describe('with the switch off', () => {
  beforeEach(() => {
    env.NEWS_AUTO_PUBLISH = 'false'
    held({ code: 'no-reading' }, { code: 'auto-off' })
  })

  it('reads the stored text, writes none, and publishes nothing', async () => {
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(reading).toHaveBeenCalledTimes(2)
    expect(authorNewsArticle).not.toHaveBeenCalled()
    expect(edit).not.toHaveBeenCalled()
    expect(codes()).toEqual(['auto-off', 'checked'])
    expect(settleDue.mock.calls[0][3].canPublish).toBe(false)
  })

  it('marks what fails and keeps what the row already said', async () => {
    held(
      { code: 'no-reading' },
      { code: 'unconfirmed', detail: 'w' },
      { code: 'cut', detail: 'c' }
    )
    reading.mockImplementation(answers(2))
    await recheckDue(5)
    expect(codes()).toEqual(
      expect.arrayContaining(['unconfirmed', 'cut', 'auto-off', 'reading'])
    )
    expect(codes()).not.toContain('no-reading')
  })

  it('leaves the row as it is while there is no quota', async () => {
    reading.mockResolvedValue(spent)
    await recheckDue(5)
    expect(settleDue).not.toHaveBeenCalled()
  })
})

it('never publishes with the switch on what waited with it off', async () => {
  held({ code: 'no-reading' }, { code: 'auto-off' })
  expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
  expect(codes()).toContain('auto-off')
})

describe('a draft a person decides on whatever two readers say', () => {
  const writer = 'model' as const
  const waiting = (over: object, ...doubts: object[]) =>
    dueDrafts.mockResolvedValue([
      { ...row, writer, doubts: [{ code: 'no-reading' }, ...doubts], ...over },
    ])

  it.each([
    ['its type', 'false', { code: 'type' }],
    ['a page that gives orders', 'false', { code: 'orders' }],
    ['no confirmed claim', 'true', { code: 'unconfirmed' }],
  ])('is left unread: %s', async (_, isOn, doubt) => {
    env.NEWS_AUTO_PUBLISH = isOn
    waiting({}, doubt)
    await recheckDue(5)
    expect(reading).not.toHaveBeenCalled()
    expect(settleDue).not.toHaveBeenCalled()
  })

  it('is read once a person touched it', async () => {
    waiting({ isUntouched: false }, { code: 'type' })
    await recheckDue(5)
    expect(reading).toHaveBeenCalled()
  })
})
