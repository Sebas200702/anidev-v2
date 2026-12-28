/**
 * Content of the Contact page.
 *
 * @module shared/content/contact
 */
import type { ContactCardProps, ContentSection } from '@components/prose'
import { FOOTER_SOCIAL_LINKS } from '@components/footer/constants'
import {
  IconBrandGithub,
  IconBug,
  IconChecklist,
  IconClockHour4,
  IconMail,
  IconSend,
  IconUsers,
} from '@tabler/icons-react'
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from './constants'

const COMMUNITY_DESCRIPTIONS: Record<string, string> = {
  Discord: 'Chat with the community and the team.',
  X: 'News and updates.',
}

const communityCards: ContactCardProps[] = FOOTER_SOCIAL_LINKS.filter(
  ({ name }) => name in COMMUNITY_DESCRIPTIONS
).map(({ name, href, icon }) => ({
  icon,
  title: name,
  description: COMMUNITY_DESCRIPTIONS[name],
  label: href.replace(/^https?:\/\//, ''),
  href,
  external: true,
}))

export const CONTACT_SECTIONS: readonly ContentSection[] = [
  {
    id: 'reach-us',
    icon: IconSend,
    title: 'Reach us',
    isSectionHeading: true,
    kanji: '連絡',
    blocks: [
      {
        type: 'cards',
        items: [
          {
            title: 'Email',
            description:
              'General questions, account or data requests and anything private.',
            icon: IconMail,
            label: CONTACT_EMAIL,
            href: `mailto:${CONTACT_EMAIL}`,
          },
          {
            title: 'Report a bug',
            description:
              'Something broken or missing? Open an issue so it can be tracked in public.',
            icon: IconBug,
            label: 'GitHub issues',
            href: ISSUES_URL,
            external: true,
          },
          {
            title: 'Source code',
            description:
              'Read the code, suggest a change or send a pull request.',
            icon: IconBrandGithub,
            label: 'Sebas200702/anidev-v2',
            href: REPO_URL,
            external: true,
          },
        ],
      },
    ],
  },
  {
    id: 'community',
    icon: IconUsers,
    title: 'Community',
    isSectionHeading: true,
    kanji: '仲間',
    blocks: [{ type: 'cards', items: communityCards }],
  },
  {
    id: 'before-you-write',
    icon: IconChecklist,
    title: 'Before you write',
    isSectionHeading: true,
    kanji: '準備',
    blocks: [
      {
        type: 'checklist',
        items: [
          'Check the [FAQ](/faq): many questions about playback and accounts are answered there.',
          'For a bug, say which page you were on, what you expected and what happened. A screenshot helps.',
          'For an episode that will not play, include the anime and the episode number.',
          'To request your data or its removal, write from the email address of your account.',
          {
            text: 'Never put a password or any other secret in an email or a public issue.',
            alert: true,
          },
        ],
      },
    ],
  },
  {
    id: 'what-to-expect',
    icon: IconClockHour4,
    title: 'What to expect',
    isSectionHeading: true,
    kanji: '応答',
    blocks: [
      {
        type: 'illustrated',
        art: 'expect',
        text:
          'AniDev is made by volunteers, so replies are not instant. Bugs and ideas are best opened as a public [GitHub issue](' +
          ISSUES_URL +
          ') so they can be tracked and answered once; anything private, like an account or data request, goes by email.',
      },
    ],
  },
]
