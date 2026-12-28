/**
 * The placeholder of a queue row matches the kind of the item.
 *
 * @module domains/player/__tests__/components/queue-thumb
 */
import { QueueThumb } from '@player/components/QueueColumn/QueueThumb'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const icons = (kind: 'episode' | 'manga' | 'music') =>
  renderToStaticMarkup(<QueueThumb kind={kind} />).match(
    /tabler-icon-[a-z0-9-]+/g
  )

describe('QueueThumb placeholder', () => {
  it('uses the kind icon, not a music note, for episodes and manga', () => {
    expect(icons('episode')).toEqual(['tabler-icon-movie'])
    expect(icons('manga')).toEqual(['tabler-icon-book-2'])
    expect(icons('music')).toEqual(['tabler-icon-music'])
  })
})

describe('QueueThumb artwork size', () => {
  const src = (kind: 'episode' | 'music', artworkUrl: string) =>
    renderToStaticMarkup(
      <QueueThumb kind={kind} artworkUrl={artworkUrl} />
    ).match(/src="([^"]+)"/)?.[1]

  it('requests a width sized to the 96px episode box, not the original', () => {
    expect(src('episode', '/media/episode/1/thumbnail')).toBe(
      '/media/episode/1/thumbnail?w=160'
    )
  })

  it('requests a small width for square songs and keeps other hosts intact', () => {
    expect(src('music', '/media/music/1/cover')).toBe(
      '/media/music/1/cover?w=96'
    )
    expect(src('music', 'https://cdn.example/a.jpg')).toBe(
      'https://cdn.example/a.jpg'
    )
  })
})

describe('QueueThumb shape', () => {
  it.each([
    ['episode', 'card-thumb card-thumb-wide'],
    ['music', 'card-thumb card-thumb-square'],
    ['manga', 'card-thumb '],
  ] as const)('%s uses the row pattern shape', (kind, classes) => {
    expect(renderToStaticMarkup(<QueueThumb kind={kind} />)).toContain(
      `class="${classes}"`
    )
  })
})
