/**
 * @module domains/party/__tests__/policies/chat-policy.test
 */
import { canWrite } from '@party/policies/chat'
import { describe, expect, it } from 'vitest'

const listener = (canChat: boolean | null) =>
  ({ role: 'listener', canChat }) as const

describe('canWrite', () => {
  it('lets everyone write except who was muted', () => {
    expect(canWrite(listener(null), 'everyone')).toBe(true)
    expect(canWrite(listener(false), 'everyone')).toBe(false)
  })

  it('lets only the host and who they picked write', () => {
    expect(canWrite(listener(null), 'picked')).toBe(false)
    expect(canWrite(listener(true), 'picked')).toBe(true)
    expect(canWrite({ role: 'dj', canChat: null }, 'picked')).toBe(false)
    expect(canWrite({ role: 'host', canChat: null }, 'picked')).toBe(true)
  })

  it('lets nobody write when it is off, not even the host', () => {
    expect(canWrite({ role: 'host', canChat: null }, 'off')).toBe(false)
    expect(canWrite(listener(true), 'off')).toBe(false)
  })
})
