/**
 * Markup test for the fullscreen karaoke header and queue ticket
 * (music.html FIG. 06).
 *
 * @module domains/player/__tests__/components/karaoke-header
 */
import { FullscreenQueueTicket } from '@player/components/MusicFullscreenBar/FullscreenQueueTicket'
import {
  KaraokeHeader,
  getKaraokeSubline,
} from '@player/components/LyricsStage/KaraokeHeader'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

describe('getKaraokeSubline', () => {
  it('joins artist and series, skipping the missing one', () => {
    expect(getKaraokeSubline('milet', 'Frieren')).toBe('milet · Frieren')
    expect(getKaraokeSubline('milet')).toBe('milet')
    expect(getKaraokeSubline()).toBe('')
  })
})

describe('KaraokeHeader', () => {
  const render = (props: object = {}) =>
    renderToStaticMarkup(
      <KaraokeHeader title="Anytime Anywhere" onClose={vi.fn()} {...props}>
        <i data-slot />
      </KaraokeHeader>
    )

  it('is a banner with a labelled close chevron and the slot', () => {
    const html = render({ artist: 'milet', themeLabel: 'ED 1' })
    expect(html).toContain('<header')
    expect(html).toContain('aria-label="Exit fullscreen"')
    expect(html).toContain('Anytime Anywhere')
    expect(html).toContain('ED 1')
    expect(html).toContain('data-slot')
  })

  it('falls back to an icon without artwork', () => {
    expect(render()).not.toContain('<img')
    expect(render({ artworkUrl: '/a.webp' })).toContain('src="/a.webp"')
  })
})

describe('FullscreenQueueTicket', () => {
  it('shows icon and count only, named by aria-label and title', () => {
    const html = renderToStaticMarkup(
      <FullscreenQueueTicket count={7} isOpen={false} onClick={vi.fn()} />
    )
    expect(html).toContain('aria-label="Queue"')
    expect(html).toContain('title="Queue"')
    expect(html).toContain('<b class="font-bold">7</b>')
    expect(html).not.toContain('>Queue<')
  })
})
