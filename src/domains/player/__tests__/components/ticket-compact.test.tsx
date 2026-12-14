/**
 * Compact tickets: icon + value only, the label lives in the accessible name,
 * and the fullscreen bar strips the border without losing focus or open state.
 *
 * @module domains/player/__tests__/components/ticket-compact
 */
import { TICKET_CLASS, TicketMenu } from '@player/components/TicketMenu'
import { EpisodeFullscreenBarView } from '@player/components/EpisodeFullscreenBar/EpisodeFullscreenBarView'
import { ToggleTicket } from '@player/components/MusicTickets/ToggleTicket'
import { episodeBarFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

describe('TicketMenu', () => {
  const html = renderToStaticMarkup(
    <TicketMenu
      icon={<i data-icon />}
      label="Speed"
      value="1×"
      menuLabel="Speed"
    >
      <span />
    </TicketMenu>
  )

  it('renders the icon and the value, not the label text', () => {
    expect(html).toContain('data-icon')
    expect(html).toContain('<span>1×</span>')
    expect(html).not.toContain('>Speed<')
  })

  it('keeps the full label and value as accessible name and tooltip', () => {
    expect(html).toContain('aria-label="Speed 1×"')
    expect(html).toContain('title="Speed 1×"')
  })
})

describe('ToggleTicket', () => {
  it('shows the state only and names the ticket by its label', () => {
    const html = renderToStaticMarkup(
      <ToggleTicket icon={<i />} label="Lyrics" isOn onToggle={vi.fn()} />
    )
    expect(html).toContain('aria-label="Lyrics"')
    expect(html).toContain('title="Lyrics"')
    expect(html).not.toContain('>Lyrics<')
    expect(html).toContain('ON')
  })
})

describe('fullscreen tickets', () => {
  it('drops the border but keeps hover, focus ring and open state', () => {
    expect(TICKET_CLASS).toContain(
      '[[data-tickets=bare]_&]:border-transparent!'
    )
    expect(TICKET_CLASS).toContain('[[data-tickets=bare]_&]:hover:bg-white/10')
    expect(TICKET_CLASS).toContain('focus-visible:outline-2')
    expect(TICKET_CLASS).toContain('aria-expanded:bg-brand-950')
  })

  it('puts the settings gear on the fullscreen bar instead of tickets', () => {
    const html = renderToStaticMarkup(
      <EpisodeFullscreenBarView
        {...episodeBarFixture}
        isHidden={false}
        onFullscreen={vi.fn()}
      />
    )
    expect(html).not.toContain('data-tickets')
    expect(html.indexOf('aria-label="Settings"')).toBeLessThan(
      html.indexOf('aria-label="Picture in picture"')
    )
  })
})
