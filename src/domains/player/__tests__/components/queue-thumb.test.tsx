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
    expect(icons('episode')).toEqual(['tabler-icon-movie', 'tabler-icon-movie'])
    expect(icons('manga')).toEqual(['tabler-icon-book-2', 'tabler-icon-book-2'])
    expect(icons('music')).toEqual(['tabler-icon-music', 'tabler-icon-music'])
  })
})
