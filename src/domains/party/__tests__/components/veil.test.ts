import { describe, expect, it } from 'vitest'
import { visibleKind } from '@party/components/RoomStage/veil'

describe('visibleKind', () => {
  it('steps aside so the failed player shows its Retry', () => {
    expect(visibleKind('loading', 'error')).toBe('playing')
  })

  it('keeps every other veil', () => {
    expect(visibleKind('loading', 'loading')).toBe('loading')
    expect(visibleKind('held', 'error')).toBe('held')
  })
})
