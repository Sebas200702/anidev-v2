/**
 * The glyph of each linked site: its brand where the app already draws it.
 *
 * @module domains/people/components/entity-links/icons
 */
import {
  IconBrandAmazon,
  IconBrandApple,
  IconBrandDiscord,
  IconBrandGithub,
  IconBrandSpotify,
  IconBrandTwitch,
  IconBrandX,
  IconBrandYoutube,
  IconExternalLink,
  type TablerIcon,
} from '@tabler/icons-react'

const HOST_ICONS: ReadonlyArray<readonly [string, TablerIcon]> = [
  ['x.com', IconBrandX],
  ['twitter.com', IconBrandX],
  ['youtube.com', IconBrandYoutube],
  ['spotify.com', IconBrandSpotify],
  ['music.apple.com', IconBrandApple],
  ['music.amazon.com', IconBrandAmazon],
  ['github.com', IconBrandGithub],
  ['discord.com', IconBrandDiscord],
  ['discord.gg', IconBrandDiscord],
  ['twitch.tv', IconBrandTwitch],
]

export const getLinkIcon = (href: string): TablerIcon => {
  const host = URL.canParse(href) ? new URL(href).hostname : ''
  const found = HOST_ICONS.find(
    ([site]) => host === site || host.endsWith(`.${site}`)
  )
  return found?.[1] ?? IconExternalLink
}
