import { fromItsStart } from '@player/cast/engine/from-start'
import type { ReceiverMedia } from '@player/cast/types'
import { describe, expect, it } from 'vitest'

const media = (startAt: number) =>
  ({ startAt, tv: { durationSeconds: 1420 } }) as ReceiverMedia

describe('a work just opened on the TV', () => {
  it('never starts at its very end', () => {
    expect(fromItsStart(media(1419)).startAt).toBe(0)
  })

  it('keeps the place the viewer was at', () => {
    expect(fromItsStart(media(300)).startAt).toBe(300)
  })
})
