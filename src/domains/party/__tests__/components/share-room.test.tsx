// @vitest-environment happy-dom
import { ShareRoom } from '@party/components/RoomHeader/ShareRoom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { advance, mount, press, unmountAll } from './ui-support'

vi.mock('@config/env')

const share = vi.fn()
const writeText = vi.fn()

const stub = (nav: Record<string, unknown>) => {
  for (const key of ['share', 'canShare', 'clipboard']) {
    Object.defineProperty(navigator, key, {
      value: nav[key],
      configurable: true,
    })
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
})
afterEach(async () => {
  vi.useRealTimers()
  await unmountAll()
})

const render = () => mount(<ShareRoom code="ABC" name="Club" className="x" />)

describe('ShareRoom', () => {
  it('shares the room link through the native sheet', async () => {
    share.mockResolvedValue(undefined)
    stub({ share, canShare: () => true, clipboard: { writeText } })
    const host = await render()
    const button = host.querySelector('button')
    expect(button?.getAttribute('aria-label')).toBe('Share the room')
    await press(button)
    expect(share).toHaveBeenCalledWith({
      title: 'Club - AniParty',
      url: `${location.origin}/party/ABC`,
    })
    expect(button?.getAttribute('aria-label')).toBe('Share the room')
  })

  it('copies the link when there is no sheet, then goes back', async () => {
    writeText.mockResolvedValue(undefined)
    stub({ clipboard: { writeText } })
    const host = await render()
    const button = host.querySelector('button')
    await press(button)
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/party/ABC`)
    expect(button?.getAttribute('aria-label')).toBe('Link copied')
    await advance(2100)
    expect(button?.getAttribute('aria-label')).toBe('Share the room')
  })

  it('does not claim a copy when nothing worked', async () => {
    stub({})
    const host = await render()
    await press(host.querySelector('button'))
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe(
      'Share the room'
    )
  })
})
