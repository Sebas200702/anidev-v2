/**
 * The site's information pages, as offered by {@link RelatedPages}.
 *
 * @module shared/components/content-blocks/related-pages/pages
 */
import {
  IconApi,
  IconFileText,
  IconInfoCircle,
  IconLifebuoy,
  IconMessageCircle,
  IconShieldLock,
} from '@tabler/icons-react'
import type { IconComponent } from '@components/icon'

/** One information page. */
export interface RelatedPage {
  href: string
  title: string
  text: string
  icon: IconComponent
}

/** Every page linked from the related-pages strip, in display order. */
export const RELATED_PAGES: readonly RelatedPage[] = [
  {
    href: '/about',
    title: 'About',
    text: 'What AniDev is and who makes it.',
    icon: IconInfoCircle,
  },
  {
    href: '/faq',
    title: 'FAQ',
    text: 'Quick answers about accounts and playback.',
    icon: IconLifebuoy,
  },
  {
    href: '/contact',
    title: 'Contact',
    text: 'Email, GitHub and community.',
    icon: IconMessageCircle,
  },
  {
    href: '/privacy',
    title: 'Privacy',
    text: 'What we store and why.',
    icon: IconShieldLock,
  },
  {
    href: '/terms',
    title: 'Terms',
    text: 'The ground rules for using AniDev.',
    icon: IconFileText,
  },
  {
    href: '/docs',
    title: 'API docs',
    text: 'The public read-only JSON API.',
    icon: IconApi,
  },
]

/**
 * Pages to suggest from a given page.
 *
 * @param current - Path of the page being viewed (e.g. `/faq`)
 * @returns Every other page, in display order
 */
export const relatedPagesFor = (current: string): RelatedPage[] =>
  RELATED_PAGES.filter(({ href }) => href !== current)
