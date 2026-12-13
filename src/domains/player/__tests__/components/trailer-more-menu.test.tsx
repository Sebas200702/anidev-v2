// @vitest-environment happy-dom
/**
 * Trailer bar compact "more" menu: captions, speed and closing gestures.
 *
 * @module domains/player/__tests__/components/trailer-more-menu
 */
import { TrailerMoreMenu } from '@player/components/TrailerDockBar/TrailerMoreMenu'
import { type ComponentProps, act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { click, mount } from '../helpers/mount'

const menuOf = (host: HTMLElement) => host.querySelector('[role="menu"]')
describe('TrailerMoreMenu', () => {
  const renderMore = (captions?: unknown) => {
    const props = {
      captions,
      rate: 1,
      rates: [1, 1.5],
      qualityHeight: 720,
      youtubeUrl: 'https://youtube.test/watch?v=1',
      onSetCaptions: vi.fn(),
      onSetRate: vi.fn(),
    }
    const view = mount(
      <TrailerMoreMenu
        {...(props as unknown as ComponentProps<typeof TrailerMoreMenu>)}
      />
    )
    click(view.host.querySelector('button[aria-label="More"]'))
    return { ...view, props }
  }
  const items_ = (host: HTMLElement) => [
    ...host.querySelectorAll('[role="menuitemradio"]'),
  ]

  it('says when the video has no subtitles', () => {
    const { host } = renderMore(undefined)
    expect(host.textContent).toContain('This video has no subtitles')
    expect(host.querySelector('a')?.getAttribute('href')).toBe(
      'https://youtube.test/watch?v=1'
    )
  })

  it('turns captions off or picks a track, closing the menu', () => {
    const captions = {
      active: 'es',
      tracks: [
        { languageCode: 'es', label: 'Spanish' },
        { languageCode: 'en', label: 'English' },
      ],
    }
    const { host, props } = renderMore(captions)
    expect(items_(host)[0].getAttribute('aria-checked')).toBe('false')
    expect(items_(host)[1].getAttribute('aria-checked')).toBe('true')

    click(items_(host)[0])
    expect(props.onSetCaptions).toHaveBeenCalledWith(null)
    expect(menuOf(host)).toBeNull()

    click(host.querySelector('button[aria-label="More"]'))
    click(items_(host)[2])
    expect(props.onSetCaptions).toHaveBeenLastCalledWith('en')
  })

  it('changes the speed', () => {
    const { host, props } = renderMore(undefined)
    click(items_(host).at(-1) ?? null)
    expect(props.onSetRate).toHaveBeenCalledWith(1.5)
  })

  it('closes on Escape and on an outside press', () => {
    const { host } = renderMore(undefined)
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(menuOf(host)).toBeNull()
    click(host.querySelector('button[aria-label="More"]'))
    act(() => {
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    })
    expect(menuOf(host)).toBeNull()
  })
})
