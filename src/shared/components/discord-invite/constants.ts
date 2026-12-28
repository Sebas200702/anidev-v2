/**
 * Copy and link of the home's Discord invite.
 *
 * @module shared/components/discord-invite/constants
 */
import { FOOTER_SOCIAL_LINKS } from '@components/footer/constants'

const link = FOOTER_SOCIAL_LINKS.find(({ name }) => name === 'Discord')

/** The invite the footer links to; `undefined` when none is configured. */
export const DISCORD_INVITE: string | undefined = link?.href

/** The footer's Discord glyph. */
export const DiscordIcon = link?.icon

/** What the three friends say, left to right. */
export const DISCORD_DIALOGUE = [
  'Best opening ever?',
  'Easy. Tank!',
  'You skipped Unravel?!',
] as const

const quotedDialogue = DISCORD_DIALOGUE.map((line) => `“${line}”`).join(' ')

/** Accessible name of the picture: the scene and its dialogue. */
export const DISCORD_PICTURE_LABEL = `Three pixel friends on a sofa. ${quotedDialogue}`
