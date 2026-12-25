/**
 * A cast that cannot start says so, with Retry (T36).
 *
 * @module domains/player/__tests__/cast/cast-failure
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBackend, fakeControl, makeController, targetOf } from './helpers'
import {
  lastToast,
  pressAction,
  toasts,
} from '@player/__tests__/helpers/feedback'

vi.mock('@config/env')
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

beforeEach(() => vi.clearAllMocks())

const setup = (start: Parameters<typeof fakeBackend>[1]) => {
  const google = fakeBackend('google', start)
  const controller = makeController(google.backend)
  const target = targetOf()
  controller.bind('episode', () => target)
  controller.refresh()
  google.state.hooks?.onAvailability('yes')
  return { controller, google }
}

describe('cast failure', () => {
  it('shows the error and Retry connects', async () => {
    const { control } = fakeControl()
    const start = vi
      .fn()
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue(control)
    const { controller } = setup(start)
    await controller.toggle()
    expect(lastToast()).toMatchObject({
      kind: 'error',
      title: 'Could not connect to the TV',
      action: { label: 'Retry' },
    })
    await pressAction()
    expect(controller.control).toBe(control)
  })

  it('stays quiet when the picker is dismissed', async () => {
    const { controller } = setup(async () => undefined)
    await controller.toggle()
    expect(toasts()).toEqual([])
  })
})
