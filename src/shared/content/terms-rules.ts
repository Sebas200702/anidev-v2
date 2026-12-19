/**
 * Terms page sections about rules, content and liability.
 *
 * @module shared/content/terms-rules
 */
import type { ContentSection } from '@components/prose'
import {
  IconAlertTriangle,
  IconBrandOpenSource,
  IconLink,
  IconRefresh,
  IconShieldCheck,
  IconTrash,
  IconUser,
  IconUserCheck,
} from '@tabler/icons-react'
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from './constants'

export const TERMS_RULE_SECTIONS: readonly ContentSection[] = [
  {
    id: 'accounts',
    icon: IconUser,
    title: 'Accounts',
    kanji: '口座',
    blocks: [
      {
        type: 'list',
        icons: [IconUserCheck, IconShieldCheck, IconTrash],
        items: [
          'An account is optional and personal. Give accurate details and keep your password safe; you are responsible for what happens under your account.',
          'Keep your profile images and names lawful and respectful. We may remove content or close an account that abuses the service or other people.',
          'You can ask to delete your account at any time by writing to the address on the [contact page](/contact). See the [privacy policy](/privacy) for what is removed.',
        ],
      },
    ],
  },
  {
    id: 'third-party-content',
    icon: IconLink,
    title: 'Third-party content',
    kanji: '外部',
    blocks: [
      {
        type: 'p',
        text: 'AniDev does not host video files. Episodes and theme media come from third-party providers and are not stored by AniDev. Catalog data and artwork come from MyAnimeList, AniList, TheTVDB, fanart.tv and AnimeThemes, and belong to their respective owners.',
      },
      {
        type: 'p',
        text: 'We do not control those providers, so we cannot promise that any episode, source, subtitle or dub is available, accurate or lawful in your country. Check what you are allowed to watch where you live.',
      },
      {
        type: 'p',
        text: `If you own rights to something linked from AniDev and want it removed, write to [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}) with the page and what you want removed.`,
      },
    ],
  },
  {
    id: 'availability-and-liability',
    icon: IconAlertTriangle,
    title: 'Availability and liability',
    kanji: '責任',
    blocks: [
      {
        type: 'p',
        text: 'AniDev is made by volunteers and provided without warranties of any kind. It can be slow, change or go offline without notice. To the extent the law allows, the authors are not liable for losses that come from using the site or relying on its data.',
      },
    ],
  },
  {
    id: 'open-source',
    icon: IconBrandOpenSource,
    title: 'Open source',
    kanji: '公開',
    blocks: [
      {
        type: 'p',
        text: `The source code is public on [GitHub](${REPO_URL}) and is governed by the license in that repository, not by these terms. Report problems in the [issue tracker](${ISSUES_URL}).`,
      },
    ],
  },
  {
    id: 'changes',
    icon: IconRefresh,
    title: 'Changes',
    kanji: '更新',
    blocks: [
      {
        type: 'p',
        text: 'We may update these terms. The date at the top shows the latest version; using the site after a change means you accept it. Questions go to the [contact page](/contact).',
      },
    ],
  },
]
