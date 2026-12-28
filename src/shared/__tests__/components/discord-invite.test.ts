/**
 * The home's Discord section (S14).
 *
 * @module shared/__tests__/components/discord-invite
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DISCORD_DIALOGUE,
  DISCORD_INVITE,
  DISCORD_PICTURE_LABEL,
} from '@components/discord-invite/constants'
import { FOOTER_SOCIAL_LINKS } from '@components/footer/constants'

const folder = 'src/shared/components/discord-invite'
const read = (file: string) => readFileSync(`${folder}/${file}`, 'utf8')

describe('Discord invite', () => {
  it('uses the invite the footer links to', () => {
    const footer = FOOTER_SOCIAL_LINKS.find(({ name }) => name === 'Discord')

    expect(DISCORD_INVITE).toBe(footer?.href)
  })

  it('reads the dialogue as part of the one picture', () => {
    expect(DISCORD_DIALOGUE).toEqual([
      'Best opening ever?',
      'Easy. Tank!',
      'You skipped Unravel?!',
    ])
    for (const line of DISCORD_DIALOGUE) {
      expect(DISCORD_PICTURE_LABEL).toContain(line)
    }
    expect(read('discord-invite.astro')).toContain('role="img"')
  })

  it('renders nothing without an invite', () => {
    expect(read('discord-invite.astro')).toContain('{href && (')
  })

  it('draws the crew with tokens only and hides it on its own', () => {
    const crew = read('crew.svg')

    expect(crew).toContain('aria-hidden="true"')
    expect(crew).not.toMatch(/(fill|stroke)\s*[:=]\s*"?#[0-9a-f]{3}/i)
    const css = read('discord.css') + read('discord-wide.css')
    expect(css).toContain('--px-b: var(--color-brand-800)')
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })
})
