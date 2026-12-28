// @vitest-environment happy-dom
import { PersonRow } from '@party/components/PeopleTab/PersonRow'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeMember, mount, press, unmountAll } from './ui-support'

vi.mock('@config/env')
vi.mock('@party/session', async () =>
  (await import('./ui-support')).sessionMock()
)
vi.mock('@party/utils/format-hour', () => ({ formatHour: () => '10:00' }))
vi.mock('@party/components/PeopleTab/PersonControls', () => ({
  PersonControls: ({ onOpen }: { onOpen: (id: string) => void }) => (
    <button type="button" data-controls onClick={() => onOpen('u1')}>
      controls
    </button>
  ),
}))

afterEach(unmountAll)

describe('PersonRow', () => {
  it('shows a listener chip and when they joined', async () => {
    const host = await mount(<PersonRow member={makeMember()} isMe={false} />)
    expect(host.textContent).toContain('Mika')
    expect(host.textContent).toContain('Listener')
    expect(host.textContent).toContain('Joined 10:00')
  })

  it('marks only your own row as the current one', async () => {
    const mine = await mount(<PersonRow member={makeMember()} isMe />)
    expect(mine.querySelector('li')?.dataset.state).toBe('current')
    await unmountAll()
    const other = await mount(<PersonRow member={makeMember()} isMe={false} />)
    expect(other.querySelector('li')?.dataset.state).toBeUndefined()
  })

  it('says who you are and the host opened the room', async () => {
    const host = await mount(
      <PersonRow member={makeMember({ role: 'host' })} isMe />
    )
    expect(host.textContent).toContain('You, opened the room')
    expect(host.textContent).toContain('Host')
  })

  it('shows a DJ chip and "You, joined" for yourself', async () => {
    const host = await mount(
      <PersonRow member={makeMember({ role: 'dj' })} isMe />
    )
    expect(host.textContent).toContain('DJ')
    expect(host.textContent).toContain('You, joined 10:00')
  })

  it('gives the host controls for others, and the host row a chip', async () => {
    const onOpen = vi.fn()
    const host = await mount(
      <PersonRow member={makeMember()} isMe={false} onOpen={onOpen} />
    )
    await press(host.querySelector('[data-controls]'))
    expect(onOpen).toHaveBeenCalledWith('u1')
    await unmountAll()
    const hostRow = await mount(
      <PersonRow member={makeMember({ role: 'host' })} isMe onOpen={onOpen} />
    )
    expect(hostRow.querySelector('[data-controls]')).toBeNull()
  })

  it.each([
    [{ add: 'block' }, '1 change'],
    [{ add: 'block', play: 'allow' }, '2 changes'],
  ])('counts the changes from the role: %j', async (overrides, text) => {
    const host = await mount(
      <PersonRow
        member={makeMember({ overrides: overrides as never })}
        isMe={false}
        onOpen={vi.fn()}
      />
    )
    expect(host.textContent).toContain(text)
  })
})
