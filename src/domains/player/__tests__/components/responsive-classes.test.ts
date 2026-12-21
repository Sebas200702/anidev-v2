import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  MENU_CLASS,
  QUIET_CLASS,
  TICKET_CLASS,
} from '@player/components/TicketMenu/styles'

const read = (path: string) =>
  readFileSync(new URL(`../../components/${path}`, import.meta.url), 'utf8')

describe('responsive class contracts', () => {
  it('expands quiet buttons and tickets to a 44px touch target', () => {
    expect(QUIET_CLASS).toContain('tap-target')
    expect(TICKET_CLASS).toContain('tap-target')
  })

  it('sizes menus against the dynamic viewport', () => {
    expect(MENU_CLASS).toContain('max-h-[60dvh]')
    expect(MENU_CLASS).not.toMatch(/\d+vh\]/)
  })

  it('never uses the static vh unit in manga dock or thumbnail tray', () => {
    expect(read('player-dock/player-dock.astro')).not.toMatch(/\d+vh\]/)
    expect(read('MangaReader/ThumbnailTray.tsx')).not.toMatch(/\d+vh\]/)
  })

  it('keeps the queue drawer close button a touch target', () => {
    expect(read('QueueDrawer/QueueDrawerView.tsx')).toContain('tap-target')
  })
})
