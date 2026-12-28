/**
 * Showcase entry of the home's Discord invite.
 *
 * @module shared/components/showcase/entries-discord
 */
import { DISCORD_INVITE, DiscordInvite } from '@components/discord-invite'
import type { ShowcaseEntry } from './types'

/** The "Come talk anime" section of the home. */
export const discordShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'discord-invite',
    title: 'DiscordInvite',
    owner: 'shared',
    summary:
      'Home section: join link and three pixel friends talking on a sofa, in the accent colour.',
    component: DiscordInvite,
    fixture: { href: DISCORD_INVITE ?? '' },
    controls: [{ name: 'href', label: 'Invite link', kind: 'text' }],
    presets: [{ label: 'no invite', values: { href: '' } }],
  },
]
