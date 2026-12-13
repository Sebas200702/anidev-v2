/**
 * Stacking contract of the app shell.
 *
 * @module shared/layouts/__tests__/stacking
 * @remarks
 * The docked media layer must sit above the dock's own background and below
 * the dock's overlay controls, so `<main>` must NOT be a stacking context
 * (it would trap the dock's background above the layer). The sticky header
 * therefore outranks every page-level z-index (dock overlay `z-20`, sticky
 * toolbars `z-30`) while the queue drawer (`z-40`) stays above it.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8')

const zOf = (source: string, anchor: RegExp) => {
  const match = source.match(anchor)
  return match ? Number(match[1]) : Number.NaN
}

const layout = read('../base-layout.astro')
const header = read('../../components/header/header.astro')
const layer = read(
  '../../../domains/player/components/MediaShell/MediaLayer.tsx'
)
const overlay = read(
  '../../../domains/player/components/EpisodeOverlay/EpisodeOverlay.tsx'
)
const drawer = read(
  '../../../domains/player/components/QueueDrawer/QueueDrawerView.tsx'
)

describe('app shell stacking', () => {
  const headerZ = zOf(header, /<header[^>]*?\bsticky top-0 z-(\d+)\b/s)
  const dockedZ = zOf(layer, /data-\[mode=docked\]:z-(\d+)/)
  const overlayZ = zOf(overlay, /pointer-events-none absolute inset-0 z-(\d+)/)
  const drawerZ = zOf(drawer, /\bz-(\d+)\b/)

  it('does not make <main> a stacking context', () => {
    expect(layout).not.toMatch(/<main[^>]*\bz-\d+\b/s)
  })

  it('keeps the dock overlay above the docked layer', () => {
    expect(overlayZ).toBeGreaterThan(dockedZ)
  })

  it('keeps the sticky header above page controls and sticky toolbars', () => {
    expect(headerZ).toBeGreaterThan(overlayZ)
    expect(headerZ).toBeGreaterThan(30)
  })

  it('keeps the queue drawer above the header', () => {
    expect(drawerZ).toBeGreaterThan(headerZ)
  })
})
