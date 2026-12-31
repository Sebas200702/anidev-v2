import { shownSubtitle } from '@player/utils/shown-subtitle'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@shared/i18n/translate/client', () => ({
  clientText: (_: string, { number }: { number: string }) => `Cap. ${number}`,
}))

describe('shownSubtitle', () => {
  it('translates the stored chapter label of manga only', () => {
    const item = { kind: 'manga', subtitle: 'Ch. 12.5' }
    expect(shownSubtitle(item as never)).toBe('Cap. 12.5')
    expect(shownSubtitle({ ...item, kind: 'music' } as never)).toBe('Ch. 12.5')
  })
})
