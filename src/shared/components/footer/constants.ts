/**
 * Links of the site footer.
 *
 * @module shared/components/footer/constants
 */
import {
  IconBrandDiscord,
  IconBrandGithub,
  IconBrandX,
  IconBrandYoutube,
  IconMail,
} from '@tabler/icons-react'

/** Social and contact actions under the brand. */
export const FOOTER_SOCIAL_LINKS = [
  {
    name: 'GitHub',
    href: 'https://github.com/Sebas200702/anidev-v2',
    icon: IconBrandGithub,
  },
  { name: 'X', href: 'https://x.com/anidev', icon: IconBrandX },
  {
    name: 'Discord',
    href: 'https://discord.gg/anidev',
    icon: IconBrandDiscord,
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com/@anidev',
    icon: IconBrandYoutube,
  },
  { name: 'Email', href: 'mailto:contact@anidev.app', icon: IconMail },
] as const

/** Link columns, each under a mono label. */
export const FOOTER_COLUMNS = [
  {
    title: 'Browse',
    links: [
      { label: 'Anime', href: '/search/anime' },
      { label: 'Manga', href: '/search/manga' },
      { label: 'Music', href: '/search/music' },
      { label: 'Characters', href: '/search/characters' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'Preferences', href: '/preferences' },
      { label: 'About', href: '/about' },
      { label: 'FAQ', href: '/faq' },
      { label: 'Docs', href: '/docs' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
] as const

/** Catalogs the data comes from, credited in the bottom bar. */
export const FOOTER_DATA_SOURCES = 'MyAnimeList, AniList, TheTVDB and fanart.tv'
