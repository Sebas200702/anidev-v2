import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

import { createMembershipGate } from '@party/events/membership-gate'

const left = (userId: string) => ({
  type: 'members' as const,
  data: { action: 'left', userId },
})
const command = { type: 'command' as const, revision: 2, data: {} }

describe('createMembershipGate', () => {
  it('closes on the stream user own left event without a lookup', async () => {
    const isMember = vi.fn().mockResolvedValue(true)
    const gate = createMembershipGate({ userId: 'm', isMember })

    expect(await gate(left('m'))).toBe('close')
    expect(isMember).not.toHaveBeenCalled()
  })

  it('keeps delivering while the user is a member, other leaves included', async () => {
    const gate = createMembershipGate({
      userId: 'm',
      isMember: vi.fn().mockResolvedValue(true),
    })

    expect(await gate(command)).toBe('deliver')
    expect(await gate(left('someone-else'))).toBe('deliver')
  })

  it('closes instead of delivering once the user is no longer a member', async () => {
    const gate = createMembershipGate({
      userId: 'm',
      isMember: vi.fn().mockResolvedValue(false),
    })

    expect(await gate(command)).toBe('close')
  })

  it('fails closed when the lookup throws, but still delivers closed', async () => {
    const gate = createMembershipGate({
      userId: 'm',
      isMember: vi.fn().mockRejectedValue(new Error('db down')),
    })

    expect(await gate(command)).toBe('close')
    expect(await gate({ type: 'closed', data: null })).toBe('deliver')
  })

  it('delivers everything when no membership check is configured', async () => {
    expect(await createMembershipGate({})(command)).toBe('deliver')
  })
})
