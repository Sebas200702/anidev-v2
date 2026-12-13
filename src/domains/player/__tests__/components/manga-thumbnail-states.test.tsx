// @vitest-environment happy-dom
/**
 * Per-thumbnail loading and error states of the thumbnail tray.
 *
 * @module domains/player/__tests__/components/manga-thumbnail-states
 */
import { ThumbnailTray } from '@player/components/MangaReader/ThumbnailTray'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let root: Root
let host: HTMLElement

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

const pages = [0, 1].map((index) => ({ index, url: `/p/${index}.webp` }))
const onSeek = vi.fn()

const mount = () =>
  act(async () => {
    root.render(
      <ThumbnailTray
        pages={pages}
        position={0}
        direction="ltr"
        onSeek={onSeek}
      />
    )
  })

const thumb = (index: number) =>
  host.querySelector<HTMLElement>(`[aria-label="Go to page ${index + 1}"]`)

describe('thumbnail states', () => {
  it('shows a placeholder until the image loads', async () => {
    await mount()
    expect(thumb(0)?.getAttribute('data-thumb-status')).toBe('loading')
    await act(async () => {
      thumb(0)?.querySelector('img')?.dispatchEvent(new Event('load'))
    })
    expect(thumb(0)?.getAttribute('data-thumb-status')).toBe('ready')
    expect(thumb(1)?.getAttribute('data-thumb-status')).toBe('loading')
  })

  it('marks a failed thumbnail but keeps it usable', async () => {
    await mount()
    await act(async () => {
      thumb(1)?.querySelector('img')?.dispatchEvent(new Event('error'))
    })
    expect(thumb(1)?.getAttribute('data-thumb-status')).toBe('error')
    expect(thumb(1)?.querySelector('[data-thumb-error]')).not.toBeNull()
    await act(async () => thumb(1)?.click())
    expect(onSeek).toHaveBeenCalledWith(1)
  })
})
