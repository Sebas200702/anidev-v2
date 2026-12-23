// @vitest-environment happy-dom
import { AvatarStack, PartyAvatar } from '@party/components/PartyAvatar'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, unmountAll } from './ui-support'

vi.mock('@config/env')
vi.mock('@components/picture/Picture', () => ({
  Picture: ({ imageUrl, width }: { imageUrl: string; width: number }) => (
    <img data-testid="pic" src={imageUrl} width={width} alt="" />
  ),
}))

afterEach(unmountAll)

describe('PartyAvatar', () => {
  it('shows the first letter on the colour of the tone', async () => {
    const host = await mount(<PartyAvatar name="mika" tone={2} />)
    const face = host.firstElementChild
    expect(face?.textContent).toBe('mika'[0])
    expect(face?.className).toContain('bg-neutral-50')
    expect(face?.getAttribute('aria-hidden')).toBe('true')
  })

  it('guesses the same colour for the same name when no tone', async () => {
    const a = await mount(<PartyAvatar name="Zed" />)
    const first = a.firstElementChild?.className
    await unmountAll()
    const b = await mount(<PartyAvatar name="Zed" />)
    expect(b.firstElementChild?.className).toBe(first)
  })

  it('draws the picture, sized by the size, instead of the initial', async () => {
    const host = await mount(
      <PartyAvatar name="Mika" avatar="/a.png" size="md" />
    )
    const pic = host.querySelector('[data-testid=pic]')
    expect(pic?.getAttribute('src')).toBe('/a.png')
    expect(pic?.getAttribute('width')).toBe('36')
    expect(host.textContent).toBe('')
  })

  it('is an image with a name when it has a label', async () => {
    const host = await mount(
      <PartyAvatar name="Mika" label="Added by Mika" size="xs" />
    )
    const face = host.firstElementChild
    expect(face?.getAttribute('role')).toBe('img')
    expect(face?.getAttribute('aria-label')).toBe('Added by Mika')
    expect(face?.getAttribute('title')).toBe('Added by Mika')
  })
})

describe('AvatarStack', () => {
  const people = ['Ann', 'Bob', 'Cy', 'Di'].map((name) => ({ name }))

  it('shows up to max faces and counts the rest', async () => {
    const host = await mount(<AvatarStack people={people} max={2} />)
    expect(host.textContent).toBe('AB+2')
  })

  it('counts against total when people is only the first few', async () => {
    const host = await mount(<AvatarStack people={people} total={10} />)
    expect(host.textContent).toBe('ABCD+6')
  })

  it('shows no counter when everyone fits and keeps twins apart', async () => {
    const twins = [{ name: 'Ann' }, { name: 'Ann' }]
    const host = await mount(<AvatarStack people={twins} />)
    expect(host.textContent).toBe('AA')
  })
})
