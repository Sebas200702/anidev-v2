// @vitest-environment happy-dom
import { ShareRoom } from '@party/components/RoomHeader/ShareRoom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, unmountAll } from './ui-support'

vi.mock('@config/env')

afterEach(async () => {
  await unmountAll()
})

describe('ShareRoom', () => {
  it('opens the invite sheet of the room', async () => {
    const host = await mount(<ShareRoom className="x" />)
    const button = host.querySelector('button')
    expect(button?.getAttribute('aria-label')).toBe('Invite friends')
    expect(button?.getAttribute('data-modal-open')).toBe('party-invite')
  })
})
