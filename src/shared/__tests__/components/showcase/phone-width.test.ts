import { afterEach, describe, expect, it, vi } from 'vitest'
import { markPhoneWidth } from '@components/showcase/phone-width'

const link = (width: string) => ({
  getAttribute: () => width,
  setAttribute: vi.fn(),
  removeAttribute: vi.fn(),
})

const stub = (search: string, isPhone: boolean) => {
  const links = [link('mobile'), link('desktop')]
  vi.stubGlobal('location', { search })
  vi.stubGlobal('matchMedia', () => ({ matches: isPhone }))
  vi.stubGlobal('document', {
    querySelector: () => ({ querySelectorAll: () => links }),
  })
  return links
}

afterEach(() => vi.unstubAllGlobals())

describe('markPhoneWidth', () => {
  it('moves the current width to Mobile on a phone', () => {
    const [mobile, desktop] = stub('?component=anime-card', true)
    markPhoneWidth()
    expect(mobile?.setAttribute).toHaveBeenCalledWith('aria-current', 'true')
    expect(desktop?.removeAttribute).toHaveBeenCalledWith('aria-current')
  })

  it('keeps a width the URL names, and wide screens', () => {
    for (const [search, isPhone] of [
      ['?width=desktop', true],
      ['', false],
    ] as const) {
      const [mobile] = stub(search, isPhone)
      markPhoneWidth()
      expect(mobile?.setAttribute).not.toHaveBeenCalled()
    }
  })
})
