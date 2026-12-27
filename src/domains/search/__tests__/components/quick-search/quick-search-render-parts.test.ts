// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search DOM builders (picture, row parts, bar).
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-render-parts
 */
import { describe, expect, it } from 'vitest'
import { makePicture } from '@search/components/quick-search/dom/picture'
import { ICON_PATHS } from '@search/components/quick-search/render/constants'
import { makeStatusBar } from '@search/components/quick-search/preview/status-bar'
import {
  makeIcon,
  makeMusicTrail,
  makeStatusChip,
  makeTag,
  makeThumb,
} from '@search/components/quick-search/render/parts'

describe('makePicture', () => {
  it('adds a blurred placeholder for /media images and sizes the src', () => {
    const frame = makePicture('/media/anime/1/poster', 'size-full', 96)
    const [lqip, image] = frame.querySelectorAll('img')
    expect(frame.className).toContain('relative block overflow-hidden')
    expect(lqip.getAttribute('src')).toBe('/media/anime/1/poster?w=16&q=1')
    expect(lqip.getAttribute('aria-hidden')).toBe('true')
    expect(image.getAttribute('src')).toBe('/media/anime/1/poster?w=96')
    expect(image.getAttribute('loading')).toBe('lazy')
    image.dispatchEvent(new Event('load'))
    expect(lqip.classList.contains('opacity-0')).toBe(true)
  })

  it('renders plain for external urls and keeps absolute slots', () => {
    const frame = makePicture('https://x.test/a.jpg', 'absolute inset-0')
    const images = frame.querySelectorAll('img')
    expect(frame.className.startsWith('block')).toBe(true)
    expect(images).toHaveLength(1)
    expect(images[0].getAttribute('src')).toBe('https://x.test/a.jpg')
    images[0].dispatchEvent(new Event('load'))
  })

  it('skips the placeholder when asked', () => {
    const frame = makePicture('/media/a', 'fixed', undefined, false)
    expect(frame.querySelectorAll('img')).toHaveLength(1)
    expect(frame.querySelector('img')?.getAttribute('src')).toBe('/media/a')
  })
})

describe('render parts', () => {
  it('makes filled and outlined icons', () => {
    const filled = makeIcon(ICON_PATHS.star, 'a', 'filled')
    const outline = makeIcon(ICON_PATHS.chevron, 'b')
    expect(filled.getAttribute('fill')).toBe('currentColor')
    expect(filled.getAttribute('stroke')).toBe('none')
    expect(outline.getAttribute('fill')).toBe('none')
    expect(outline.getAttribute('class')).toBe('b')
  })

  it('makes thumbs with and without an image', () => {
    const empty = makeThumb('round')
    expect(empty.className).toContain('rounded-editorial')
    expect(empty.children).toHaveLength(0)
    const logo = makeThumb('logo', '/media/studio/1/logo')
    expect(logo.className).toContain('object-contain')
    expect(logo.querySelector('img')).not.toBeNull()
  })

  it('puts a studio logo on the plate, and nothing else', () => {
    const studio = makeThumb('logo', '/media/studio/1/logo', true)
    // The plate is on the image frame, so it leaves with a failed image.
    expect(studio.firstElementChild?.className).toContain('bg-neutral-400')
    for (const thumb of [
      makeThumb('logo', '/media/studio/1/logo'),
      makeThumb('logo', undefined, true),
    ]) {
      expect(thumb.innerHTML).not.toContain('bg-neutral-400')
    }
  })

  it('makes status chips, with a cross mark for discontinued', () => {
    expect(makeStatusChip()).toBeNull()
    expect(makeStatusChip('who knows')).toBeNull()
    const airing = makeStatusChip('Currently Airing')
    expect(airing?.dataset.status).toBe('airing')
    expect(airing?.textContent).toContain('Airing')
    const dead = makeStatusChip('cancelled')
    expect(dead?.dataset.status).toBe('discontinued')
    expect(dead?.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
  })

  it('makes an outlined tag', () => {
    expect(makeTag('MAIN').textContent).toBe('MAIN')
  })

  it('makes music trails with known stores and a play button', () => {
    const trail = makeMusicTrail(
      'Gurenge',
      [
        { provider: 'spotify', url: 'https://s.test' },
        { provider: 'unknown', url: 'https://u.test' },
        { provider: 'apple', url: 'https://a.test' },
      ],
      '/audio.mp3'
    )
    const links = trail.querySelectorAll('a')
    expect(links).toHaveLength(2)
    expect(links[0].getAttribute('aria-label')).toBe('Gurenge on Spotify')
    expect(links[1].getAttribute('rel')).toBe('noopener noreferrer')
    const play = trail.querySelector('button')
    expect(play?.dataset.qsPlay).toBe('/audio.mp3')
    expect(play?.getAttribute('aria-label')).toBe('Play Gurenge')
    expect(play?.querySelectorAll('svg')).toHaveLength(2)
  })

  it('makes an empty music trail without streams or audio', () => {
    expect(makeMusicTrail('Silent').children).toHaveLength(0)
  })
})

describe('makeStatusBar', () => {
  it('draws one segment per non-empty status', () => {
    const block = makeStatusBar({
      type: 'magazines',
      works: 10,
      publishing: 3,
      finished: 7,
      hiatus: 0,
      firstYear: null,
      topManga: [],
    })
    const [bar, legend] = block.children
    expect(bar.children).toHaveLength(2)
    expect((bar.children[0] as HTMLElement).style.flexGrow).toBe('3')
    expect(legend.textContent).toBe('3 Publishing7 Finished')
  })
})
