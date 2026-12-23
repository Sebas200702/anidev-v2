// @vitest-environment happy-dom
import { WhatYouCanDo } from '@party/components/RoomQueue/WhatYouCanDo'
import { PARTY_PERMISSIONS } from '@party/constants'
import type { PartyPermissionLevels } from '@party/types'
import { PERMISSION_COPY } from '@party/utils/permission-copy'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, unmountAll } from './ui-support'

vi.mock('@config/env')

afterEach(unmountAll)

const levelsOf = (
  level: 'allow' | 'ask' | 'block',
  change: Partial<PartyPermissionLevels> = {}
) =>
  ({
    ...Object.fromEntries(PARTY_PERMISSIONS.map((name) => [name, level])),
    ...change,
  }) as PartyPermissionLevels

const runner = (name: string) => ({ name })

describe('WhatYouCanDo', () => {
  it('lists what is allowed, what needs a yes and what is off', async () => {
    const host = await mount(
      <WhatYouCanDo levels={levelsOf('block', { add: 'allow', play: 'ask' })} />
    )
    const rows = [...host.querySelectorAll('li')].map((li) => li.textContent)
    expect(rows).toContain(PERMISSION_COPY.add.title)
    expect(rows).toContain(`${PERMISSION_COPY.play.title}, if they say yes`)
    expect(rows.some((row) => row?.startsWith('Not '))).toBe(true)
    expect(host.textContent).toContain('What you can do')
  })

  it('lists the rules even when only following but nobody runs it', async () => {
    const host = await mount(<WhatYouCanDo levels={levelsOf('block')} />)
    expect(host.textContent).toContain('What you can do')
  })

  it('names who has the controls when you only follow along', async () => {
    const host = await mount(
      <WhatYouCanDo
        levels={levelsOf('block', { add: 'block' })}
        runners={[runner('Ann')]}
      />
    )
    expect(host.textContent).toContain('Ann has the controls.')
    expect(host.textContent).not.toContain('add to the queue')
    expect(host.textContent).toContain(
      'Volume, subtitles and quality are yours.'
    )
  })

  it('uses "have" for several runners and says if you can add', async () => {
    const host = await mount(
      <WhatYouCanDo
        levels={levelsOf('block', { add: 'allow' })}
        runners={[runner('Ann'), runner('Bob')]}
      />
    )
    expect(host.textContent).toContain('have the controls.')
    expect(host.textContent).toContain('You can add to the queue.')
  })

  it('says you can ask to add', async () => {
    const host = await mount(
      <WhatYouCanDo
        levels={levelsOf('block', { add: 'ask' })}
        runners={[runner('Ann')]}
      />
    )
    expect(host.textContent).toContain('You can ask to add to the queue.')
  })

  it('is not following when something else is allowed', async () => {
    const host = await mount(
      <WhatYouCanDo
        levels={levelsOf('block', { play: 'allow' })}
        runners={[runner('Ann')]}
      />
    )
    expect(host.textContent).toContain('What you can do')
    expect(host.textContent).not.toContain('has the controls')
  })
})
